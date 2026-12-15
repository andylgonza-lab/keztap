-- =====================================================================
-- Dar acceso al panel de administración (/admin).
--
-- Cómo usarlo:
--   1. Entra primero al sitio con tu cuenta de Google (así tu cuenta existe).
--   2. Cambia TU-CORREO@gmail.com por el correo de esa cuenta.
--   3. Pega esto en Supabase → SQL Editor → Run.
-- Debe mostrar una fila con tu correo. Si no muestra nada, revisa el correo.
--
-- Para quitarle el acceso a alguien:
--   delete from public.admins where user_id = (select id from auth.users where email = 'CORREO');
-- =====================================================================

insert into public.admins (user_id, nota)
select id, 'Dueño'
  from auth.users
 where email = lower(trim('TU-CORREO@gmail.com'))
on conflict (user_id) do nothing;

select u.email, a.created_at as administrador_desde
  from public.admins a
  join auth.users u on u.id = a.user_id;
