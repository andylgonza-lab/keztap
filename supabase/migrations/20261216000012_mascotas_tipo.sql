-- =====================================================================
-- 0012 · Mascotas (1 de 2): nuevo tipo de chip "mascota"
-- =====================================================================
-- Va en un archivo aparte porque Postgres no deja usar un valor nuevo de
-- un tipo en la misma transacción en que se agrega. En el SQL Editor de
-- Supabase: ejecuta este archivo solo, y después el 0013.
-- =====================================================================

alter type public.tag_tipo add value if not exists 'mascota';
