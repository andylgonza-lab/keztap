-- Datos iniciales del catálogo (precios en CLP, definidos el 2026-12-15).
-- Se ejecuta con `supabase db reset` en local, o pegándolo en el SQL Editor.

insert into public.products (sku, tipo, nombre, descripcion, precio_clp, activo, orden) values
  ('tarjeta-presentacion', 'presentacion', 'Tarjeta de presentación digital',
   'Tarjeta PVC con chip NFC y código QR.', 20990, true, 1),
  ('pulsera-sos', 'sos', 'Pulsera SOS',
   'Pulsera de silicona con chip NFC y código QR para datos de emergencia.', 29990, true, 2),
  ('pack-driver', 'conductor', 'Pack Driver',
   'Tarjeta de conductor con documentos del vehículo protegidos con PIN. Próximamente.', null, false, 3),
  ('recuerdos', 'recuerdo', 'Recuerdos',
   'Audios, imágenes y chats en un chip. Precio por definir.', null, false, 4)
on conflict (sku) do nothing;

insert into public.legal_documents (tipo, version, url) values
  ('terminos', 'borrador-1', '/terminos'),
  ('privacidad', 'borrador-1', '/privacidad'),
  ('consentimiento_salud', 'borrador-1', '/consentimiento')
on conflict (tipo, version) do nothing;
