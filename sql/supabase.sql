-- Proyecto nuevo de Supabase. Ejecutar una vez en SQL Editor como propietario.
-- Cerrado por defecto: el docente configura código y vencimiento en sesión privada.
begin;
create schema if not exists board_private;
revoke all on schema board_private from public, anon, authenticated;
create extension if not exists pgcrypto with schema extensions;
create table public.board_messages (
 id bigint generated always as identity primary key,
 alias text not null check (char_length(alias) between 1 and 40),
 message text not null check (char_length(message) between 1 and 500),
 created_at timestamptz not null default clock_timestamp()
);
create table board_private.settings (
 id boolean primary key default true check(id),
 code_hash text,
 expires_at timestamptz not null default '-infinity',
 window_start timestamptz not null default clock_timestamp(),
 attempts integer not null default 0,
 last_write timestamptz not null default '-infinity'
);
insert into board_private.settings(id) values(true);
-- Se limpia al abrir cada sesión: no guarda IP, correo ni mensajes.
create table board_private.throttle (
 user_id uuid primary key,
 last_attempt timestamptz not null
);
alter table public.board_messages enable row level security;
alter table board_private.settings enable row level security;
alter table board_private.throttle enable row level security;
revoke all on public.board_messages from public, anon, authenticated;
grant select on public.board_messages to anon, authenticated;
create policy board_read on public.board_messages for select to anon, authenticated using (true);
revoke all on all tables in schema board_private from public, anon, authenticated;
revoke all on sequence public.board_messages_id_seq from public, anon, authenticated;

-- Solo en una instalación nueva. No exponer los esquemas privados en la API.
create role board_writer nologin noinherit;
grant board_writer to postgres;
create schema board_rpc_private;
revoke all on schema board_rpc_private from public, anon, authenticated;
grant usage on schema board_rpc_private to authenticated, board_writer;
grant usage on schema board_private, public, extensions to board_writer;
grant execute on function extensions.crypt(text,text) to board_writer;
grant select,insert,delete on public.board_messages to board_writer;
grant usage on sequence public.board_messages_id_seq to board_writer;
grant select,update(attempts,last_write,window_start) on board_private.settings to board_writer;
grant select,insert,update on board_private.throttle to board_writer;

create policy board_writer_messages_read on public.board_messages for select to board_writer using (true);
create policy board_writer_messages_insert on public.board_messages for insert to board_writer with check (true);
create policy board_writer_messages_delete on public.board_messages for delete to board_writer using (true);
create policy board_writer_settings_read on board_private.settings for select to board_writer using (true);
create policy board_writer_settings_update on board_private.settings for update to board_writer using (id) with check (id);
create policy board_writer_throttle_read on board_private.throttle for select to board_writer using (true);
create policy board_writer_throttle_insert on board_private.throttle for insert to board_writer with check (true);
create policy board_writer_throttle_update on board_private.throttle for update to board_writer using (true) with check (true);

CREATE OR REPLACE FUNCTION board_private.live_anonymous_session(p_uid uuid, p_session uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 SELECT EXISTS (SELECT 1 FROM auth.sessions s JOIN auth.users u ON u.id=s.user_id WHERE s.id=p_session AND s.user_id=p_uid AND u.is_anonymous IS TRUE AND (s.not_after IS NULL OR s.not_after>statement_timestamp()));
$function$;
revoke all on function board_private.live_anonymous_session(uuid,uuid) from public, anon, authenticated;
grant execute on function board_private.live_anonymous_session(uuid,uuid) to board_writer;

CREATE OR REPLACE FUNCTION board_rpc_private.post_board_message(p_alias text, p_message text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 s board_private.settings%rowtype;
 claims jsonb := coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb;
 uid uuid;
 sid uuid;
 now_at timestamptz;
 last_at timestamptz;
begin
 if claims->>'role' is distinct from 'authenticated' or claims->>'is_anonymous' is distinct from 'true' then return jsonb_build_object('error','Se necesita una sesión anónima autenticada.'); end if;
 begin uid := nullif(claims->>'sub','')::uuid; sid := nullif(claims->>'session_id','')::uuid; exception when invalid_text_representation then return jsonb_build_object('error','Sesión no válida.'); end;
 if uid is null or sid is null or not board_private.live_anonymous_session(uid,sid) then return jsonb_build_object('error','Sesión no válida o caducada.'); end if;
 if p_alias is null or p_message is null or p_code is null
    or char_length(btrim(p_alias)) not between 1 and 40
    or char_length(btrim(p_message)) not between 1 and 500
    or p_alias ~ '^[[:space:]]*$' or p_message ~ '^[[:space:]]*$'
    or p_alias ~ '[[:cntrl:]]' or translate(p_message, chr(10)||chr(13)||chr(9), '') ~ '[[:cntrl:]]'
    or char_length(p_code) < 16 or octet_length(p_code) > 72 then
   return jsonb_build_object('error','Revisa el alias, mensaje y código de aula.');
 end if;
 select * into s from board_private.settings where id = true for update;
 now_at := clock_timestamp();
 if not found or s.expires_at is null or s.expires_at <= now_at or s.code_hash is null then
   return jsonb_build_object('error','La sesión de aula está cerrada. Consúltame.');
 end if;
 if s.window_start < now_at - interval '1 hour' then
   update board_private.settings set window_start=now_at, attempts=0 where id=true;
 elsif s.attempts >= 300 then return jsonb_build_object('error','Límite del aula alcanzado. Consúltame.'); end if;
 select last_attempt into last_at from board_private.throttle where user_id=uid;
 if last_at > now_at - interval '15 seconds' then return jsonb_build_object('error','Espera quince segundos entre intentos.'); end if;
 insert into board_private.throttle values(uid,now_at) on conflict(user_id) do update set last_attempt=excluded.last_attempt;
 update board_private.settings set attempts=attempts+1 where id=true;
 if extensions.crypt(p_code,s.code_hash) is distinct from s.code_hash then return jsonb_build_object('error','Código de aula incorrecto.'); end if;
 if s.last_write > now_at - interval '1 second' then return jsonb_build_object('error','Hay otro envío en curso. Espera un segundo.'); end if;
 insert into public.board_messages(alias,message) values(btrim(p_alias),btrim(p_message));
 delete from public.board_messages where id not in (select id from public.board_messages order by id desc limit 10);
 update board_private.settings set last_write=now_at where id=true;
 return jsonb_build_object('ok',true);
end;
$function$;
revoke all on function board_rpc_private.post_board_message(text,text,text) from public, anon, authenticated;
grant execute on function board_rpc_private.post_board_message(text,text,text) to authenticated;
grant create on schema board_rpc_private to board_writer;
alter function board_rpc_private.post_board_message(text,text,text) owner to board_writer;
revoke create on schema board_rpc_private from board_writer;

-- La API pública actúa con el rol del llamante.
CREATE OR REPLACE FUNCTION public.post_board_message(p_alias text, p_message text, p_code text)
 RETURNS jsonb
 LANGUAGE sql
 SET search_path TO ''
AS $function$ SELECT board_rpc_private.post_board_message(p_alias,p_message,p_code); $function$;
revoke all on function public.post_board_message(text,text,text) from public, anon, authenticated;
grant execute on function public.post_board_message(text,text,text) to authenticated;
commit;

-- Abrir una sesión SOLO en SQL Editor, en una consulta privada NO guardada en Git:
-- update board_private.settings set
-- code_hash=extensions.crypt('CODIGO_ALEATORIO_DE_AL_MENOS_16_CARACTERES',extensions.gen_salt('bf')),
-- expires_at=clock_timestamp()+interval '3 hours', attempts=0,
-- window_start=clock_timestamp(),last_write='-infinity' where id=true;
-- delete from board_private.throttle;
-- Cerrar: update board_private.settings set expires_at=clock_timestamp() where id=true;
