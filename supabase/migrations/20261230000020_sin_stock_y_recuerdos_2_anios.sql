-- Diciembre de 2026:
-- 1) Todavía no hay pulseras SOS ni placas para mascotas. Se desactivan en el
--    catálogo: la página las muestra como "Próximamente" (con botón "Avísame")
--    y el panel no deja registrar ventas. El precio queda guardado: para
--    volver a venderlas basta con poner activo = true en Table Editor → products.
-- 2) Recuerdos pasa de 3 a 2 años incluidos desde que se deja lista la tarjeta.

update public.products set activo = false where sku in ('pulsera-sos', 'placa-mascota');

comment on column public.memories.vence_at is
  'Hasta cuándo se muestra (2 años desde que se dejó lista la tarjeta). Lo fija la base; solo un administrador lo renueva.';

-- Al crear un recuerdo: 2 años desde que se dejó lista su tarjeta.
create or replace function private.fijar_vencimiento_recuerdo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_desde timestamptz;
begin
  -- Solo al crear. Después, el dueño no puede cambiarlo: no tiene permiso
  -- sobre la columna (solo la lee). Solo renovar_recuerdo() lo mueve.
  select coalesce(t.activada_at, now()) into v_desde from public.tags t where t.id = new.tag_id;
  new.vence_at := coalesce(v_desde, now()) + interval '2 years';
  return new;
end;
$$;

-- Los recuerdos que ya existían con 3 años y nunca se renovaron quedan con 2.
update public.memories m
   set vence_at = t.activada_at + interval '2 years'
  from public.tags t
 where t.id = m.tag_id
   and t.activada_at is not null
   and m.vence_at = t.activada_at + interval '3 years';
