-- =====================================================================
-- 0001 · Base: extensiones, tipos y funciones auxiliares
-- =====================================================================
-- Convenciones de todo el esquema:
--   * Nombres de tablas en inglés (como en el plan), columnas en español.
--   * Montos en CLP como integer (el peso chileno no usa decimales).
--   * Fechas siempre timestamptz (con zona horaria).
--   * Toda tabla tiene RLS activado y una columna owner_id/user_id que
--     dice de quién es cada fila.
--   * Las funciones SECURITY DEFINER usan search_path = '' y nombres
--     completos (schema.tabla) para que nadie pueda secuestrarlas.
-- =====================================================================

-- pgcrypto: hashes bcrypt para PIN y códigos de activación.
create extension if not exists pgcrypto with schema extensions;

-- Schema privado: NO se expone por la API de Supabase. Aquí van ayudas
-- internas que los clientes no deben poder llamar.
create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------
-- Tipos enumerados
-- ---------------------------------------------------------------------
create type public.tag_tipo as enum ('presentacion', 'sos', 'conductor', 'recuerdo');
comment on type public.tag_tipo is 'Producto al que está asociado un chip.';

create type public.tag_estado as enum ('inventario', 'vendido', 'activa', 'suspendida', 'perdida');
comment on type public.tag_estado is
  'inventario: fabricado, sin vender · vendido: entregado, sin activar · activa: con dueño y funcionando · suspendida: bloqueada por administración · perdida: el dueño la reportó perdida.';

create type public.memoria_visibilidad as enum ('privada', 'pin', 'publica');
create type public.memory_item_tipo as enum ('audio', 'imagen', 'chat', 'video', 'texto');

create type public.documento_vehiculo_tipo as enum (
  'padron', 'permiso_circulacion', 'revision_tecnica', 'seguro_soap',
  'licencia_conducir', 'cedula_identidad', 'otro'
);

create type public.scan_origen as enum ('nfc', 'qr', 'enlace', 'desconocido');

create type public.order_estado as enum (
  'pendiente', 'pagada', 'preparando', 'enviada', 'entregada', 'cancelada', 'reembolsada'
);

create type public.payment_estado as enum ('pendiente', 'aprobado', 'rechazado', 'anulado', 'reembolsado');

-- ---------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
comment on function public.set_updated_at() is 'Trigger: actualiza updated_at en cada UPDATE.';

-- ---------------------------------------------------------------------
-- Hash de secretos (PIN, códigos de activación) con bcrypt.
-- Vive en el schema privado: solo lo usan otras funciones del sistema.
-- ---------------------------------------------------------------------
create function private.hash_secreto(p_secreto text)
returns text
language sql
volatile
set search_path = ''
as $$
  select extensions.crypt(p_secreto, extensions.gen_salt('bf', 10));
$$;

create function private.secreto_coincide(p_secreto text, p_hash text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_hash is not null
     and p_secreto is not null
     and extensions.crypt(p_secreto, p_hash) = p_hash;
$$;

comment on function private.hash_secreto(text) is 'bcrypt (coste 10). Nunca guardar secretos en texto plano.';
comment on function private.secreto_coincide(text, text) is 'Compara un secreto con su hash bcrypt.';
