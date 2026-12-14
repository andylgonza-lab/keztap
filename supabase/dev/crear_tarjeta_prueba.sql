-- =====================================================================
-- SOLO PARA PRUEBAS: crea una tarjeta de presentación "vendida" lista
-- para que la dejes lista desde tu espacio.
--
-- Cómo usarlo: pega este archivo en Supabase → SQL Editor → Run.
-- El resultado muestra:
--   enlace  → la dirección que iría grabada en la tarjeta
--   codigo  → el código que vendría impreso en el empaque
--
-- En la Etapa 3 esto lo hará el panel de administración por lotes.
-- No lo uses en producción.
-- =====================================================================

with nuevo as materialized (
  select
    -- 16 caracteres aleatorios (criptográficamente seguros)
    substr(encode(extensions.gen_random_bytes(12), 'hex'), 1, 16) as slug,
    -- código de 6 dígitos
    lpad((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text, 6, '0') as codigo
),
insertado as (
  insert into public.tags (slug, tipo, estado, codigo_activacion_hash, lote)
  select slug, 'presentacion', 'vendido', private.hash_secreto(codigo), 'prueba'
  from nuevo
  returning slug
)
select
  'http://localhost:3000/c/' || insertado.slug as enlace,
  nuevo.codigo as codigo
from insertado, nuevo;
