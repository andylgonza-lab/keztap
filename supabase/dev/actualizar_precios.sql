-- Actualiza los precios del catálogo (CLP) en una base de datos que ya existe.
-- Pégalo en el SQL Editor de Supabase y aprieta Run.
-- Deben coincidir con src/config/products.ts.
-- precio null = todavía no se vende ("Próximamente"): el panel no deja registrar ventas.

update public.products set precio_clp = 16990, activo = true  where sku = 'tarjeta-presentacion';
update public.products set precio_clp = 16990, activo = true  where sku = 'pulsera-sos';
update public.products set precio_clp = null,  activo = false where sku = 'pack-driver';
update public.products set precio_clp = null,  activo = false where sku = 'recuerdos';

select sku, precio_clp, activo from public.products order by orden;
