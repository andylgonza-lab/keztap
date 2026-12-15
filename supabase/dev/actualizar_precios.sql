-- Actualiza los precios del catálogo (CLP) en una base de datos que ya existe.
-- Pégalo en el SQL Editor de Supabase y aprieta Run.
-- La página lee los precios de esta tabla (se actualiza sola en 1 a 5 minutos).
-- También puedes cambiarlos directo en Table Editor → products → precio_clp.
-- Mantén src/config/products.ts igual (respaldo y vitrina de GitHub Pages).
-- precio null = todavía no se vende ("Próximamente"): el panel no deja registrar ventas.

update public.products set precio_clp = 20990, activo = true  where sku = 'tarjeta-presentacion';
update public.products set precio_clp = 29990, activo = true  where sku = 'pulsera-sos';
update public.products set precio_clp = null,  activo = false where sku = 'pack-driver';
update public.products set precio_clp = null,  activo = false where sku = 'recuerdos';

select sku, precio_clp, activo from public.products order by orden;
