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

create function public.post_board_message(p_alias text, p_message text, p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 s board_private.settings%rowtype;
 uid uuid := auth.uid();
 now_at timestamptz;
 last_at timestamptz;
begin
 if uid is null then return jsonb_build_object('error','Se necesita una sesión anónima autenticada.'); end if;
 if p_alias is null or p_message is null or p_code is null
    or char_length(btrim(p_alias)) not between 1 and 40
    or char_length(btrim(p_message)) not between 1 and 500
    or p_alias ~ '^[[:space:]]*$' or p_message ~ '^[[:space:]]*$'
    or p_alias ~ '[[:cntrl:]]' or translate(p_message, E'\n\r\t', '') ~ '[[:cntrl:]]'
    or char_length(p_code) not between 16 and 100 then
   return jsonb_build_object('error','Revisa el alias, mensaje y código de aula.');
 end if;
 -- Serialización global: incluye autorización, límite de abuso e inserción/poda.
 select * into s from board_private.settings where id = true for update;
 now_at := clock_timestamp();
 if s.expires_at < now_at or s.code_hash is null then return jsonb_build_object('error','La sesión de aula está cerrada. Consúltame.'); end if;
 if s.window_start < now_at - interval '1 hour' then
   update board_private.settings set window_start=now_at, attempts=0 where id=true;
 elsif s.attempts >= 300 then return jsonb_build_object('error','Límite del aula alcanzado. Consúltame.'); end if;
 select last_attempt into last_at from board_private.throttle where user_id=uid;
 if last_at > now_at - interval '15 seconds' then return jsonb_build_object('error','Espera quince segundos entre intentos.'); end if;
 insert into board_private.throttle values(uid,now_at) on conflict(user_id) do update set last_attempt=excluded.last_attempt;
 update board_private.settings set attempts=attempts+1 where id=true;
 -- Devolver error en JSON mantiene el contador incluso para códigos incorrectos.
 if extensions.crypt(p_code,s.code_hash) <> s.code_hash then return jsonb_build_object('error','Código de aula incorrecto.'); end if;
 if s.last_write > now_at - interval '1 second' then return jsonb_build_object('error','Hay otro envío en curso. Espera un segundo.'); end if;
 insert into public.board_messages(alias,message) values(btrim(p_alias),btrim(p_message));
 delete from public.board_messages where id not in (select id from public.board_messages order by id desc limit 10);
 update board_private.settings set last_write=now_at where id=true;
 return jsonb_build_object('ok',true);
end;
$$;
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
