-- Verificación de permisos en SQL Editor tras instalar. No modifica datos.
-- Las pruebas de CAPTCHA, peticiones HTTP, código y concurrencia se hacen aparte.
select relname, relrowsecurity from pg_class
where oid in ('public.board_messages'::regclass,'board_private.settings'::regclass,'board_private.throttle'::regclass);
select role_name,
 has_table_privilege(role_name,'public.board_messages','SELECT') as can_read,
 has_table_privilege(role_name,'public.board_messages','INSERT') as can_insert,
 has_table_privilege(role_name,'public.board_messages','UPDATE') as can_update,
 has_table_privilege(role_name,'public.board_messages','DELETE') as can_delete,
 has_function_privilege(role_name,'public.post_board_message(text,text,text)','EXECUTE') as can_call
from (values ('anon'),('authenticated')) as roles(role_name);
-- Esperado: read=true en ambos; insert/update/delete=false; call=false/true.
select proname,prosecdef,proconfig from pg_proc
where oid='public.post_board_message(text,text,text)'::regprocedure;
-- Esperado: security definer y search_path vacío.
select count(*)<=10 as retained_at_most_ten from public.board_messages;
select id,created_at from public.board_messages order by id desc;
select has_schema_privilege('anon','board_private','USAGE') as anon_private,
       has_schema_privilege('authenticated','board_private','USAGE') as authenticated_private;
-- Esperado: false en ambos.
