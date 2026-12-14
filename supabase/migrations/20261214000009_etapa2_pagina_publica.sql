-- =====================================================================
-- 0009 · Etapa 2: estado público de un chip
-- =====================================================================
-- La página /c/[slug] necesita saber, sin sesión, si el chip:
--   * aún no tiene dueño        → "Esta tarjeta todavía no está lista"
--   * está funcionando          → mostrar la página (si hay datos publicados)
--   * fue reportado perdido o
--     suspendido                → "Esta tarjeta no está disponible"
--
-- Igual que las otras funciones públicas, devuelve una lista EXPLÍCITA
-- y mínima de campos: tipo y un estado simplificado. Nunca el dueño,
-- el código de activación, el lote ni las fechas.
-- Si el slug no existe devuelve null (la app muestra 404).
-- =====================================================================

create function public.estado_publico_tag(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'tipo', t.tipo,
    'estado', case
      when t.estado in ('inventario', 'vendido') then 'sin_activar'
      when t.estado = 'activa'                   then 'activa'
      else 'no_disponible'
    end
  )
  from public.tags t
  where t.slug = p_slug;
$$;

comment on function public.estado_publico_tag(text) is
  'Estado público de un chip para /c/[slug]: {tipo, estado: sin_activar | activa | no_disponible}. Null si no existe. No expone dueño ni datos internos.';

grant execute on function public.estado_publico_tag(text) to anon, authenticated;
