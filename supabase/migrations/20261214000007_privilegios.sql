-- =====================================================================
-- 0007 · Privilegios mínimos (segunda capa de seguridad)
-- =====================================================================
-- RLS decide QUÉ FILAS ve cada usuario. Estos GRANT deciden QUÉ
-- COLUMNAS y QUÉ OPERACIONES están permitidas. Si una política RLS
-- tuviera un error, esta capa sigue protegiendo los campos críticos.
--
-- Roles de Supabase:
--   anon           visitante sin sesión (clave pública)
--   authenticated  cliente con sesión
--   service_role   servidor de la app (clave secreta, salta RLS)
--
-- OJO al consultar desde la app: en tablas con permisos por columna
-- (tags, sos_profiles, vehicles, memories, payments, consents) hay que
-- pedir columnas explícitas: .select('id, patente, ...'), NO .select('*'),
-- porque '*' incluye columnas prohibidas (pin_hash, etc.) y falla.
-- =====================================================================

-- Partimos de cero.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

-- Las funciones nuevas no quedan ejecutables por defecto: hay que
-- otorgarlas explícitamente en su migración.
alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

-- ---------------------------------------------------------------------
-- Lectura pública
-- ---------------------------------------------------------------------
grant select on public.products        to anon, authenticated;
grant select on public.legal_documents to anon, authenticated;

-- ---------------------------------------------------------------------
-- tags: sin codigo_activacion_hash ni contadores de activación.
-- El dueño solo puede cambiar "estado" (activa ↔ perdida, por RLS).
-- ---------------------------------------------------------------------
grant select (id, slug, tipo, estado, owner_id, lote, product_id, activada_at, created_at, updated_at)
  on public.tags to authenticated;
grant update (estado) on public.tags to authenticated;

-- ---------------------------------------------------------------------
-- Tarjeta de presentación
-- ---------------------------------------------------------------------
grant select, delete on public.card_profiles to authenticated;
grant insert (tag_id, owner_id, nombre, cargo, empresa, bio, telefono, whatsapp, email,
              sitio_web, redes, avatar_path, color_acento, publicado)
  on public.card_profiles to authenticated;
grant update (nombre, cargo, empresa, bio, telefono, whatsapp, email,
              sitio_web, redes, avatar_path, color_acento, publicado)
  on public.card_profiles to authenticated;

-- ---------------------------------------------------------------------
-- SOS: consentimiento_at/consentimiento_version solo por funciones.
-- ---------------------------------------------------------------------
grant select, delete on public.sos_profiles to authenticated;
grant insert (tag_id, owner_id, nombre, fecha_nacimiento, campos_visibles)
  on public.sos_profiles to authenticated;
grant update (nombre, fecha_nacimiento, grupo_sanguineo, alergias, condiciones_medicas,
              medicamentos, prevision_salud, notas, campos_visibles, publicado)
  on public.sos_profiles to authenticated;

grant select, delete on public.sos_contacts to authenticated;
grant insert (sos_profile_id, owner_id, nombre, relacion, telefono, visible, orden)
  on public.sos_contacts to authenticated;
grant update (nombre, relacion, telefono, visible, orden)
  on public.sos_contacts to authenticated;

-- ---------------------------------------------------------------------
-- Conductor: pin_hash nunca legible ni escribible directamente.
-- ---------------------------------------------------------------------
grant select (id, tag_id, owner_id, patente, marca, modelo, anio, color, tiene_pin,
              pin_intentos_fallidos, pin_bloqueado_hasta, created_at, updated_at)
  on public.vehicles to authenticated;
grant insert (tag_id, owner_id, patente, marca, modelo, anio, color)
  on public.vehicles to authenticated;
grant update (patente, marca, modelo, anio, color) on public.vehicles to authenticated;
grant delete on public.vehicles to authenticated;

grant select, delete on public.vehicle_documents to authenticated;
grant insert (vehicle_id, owner_id, tipo, nombre_archivo, storage_path, mime_type, tamano_bytes, fecha_vencimiento)
  on public.vehicle_documents to authenticated;
grant update (tipo, nombre_archivo, fecha_vencimiento) on public.vehicle_documents to authenticated;

-- ---------------------------------------------------------------------
-- Recuerdos: pin_hash nunca legible ni escribible directamente.
-- ---------------------------------------------------------------------
grant select (id, tag_id, owner_id, titulo, descripcion, visibilidad, tiene_pin,
              pin_intentos_fallidos, pin_bloqueado_hasta, created_at, updated_at)
  on public.memories to authenticated;
grant insert (tag_id, owner_id, titulo, descripcion, visibilidad) on public.memories to authenticated;
grant update (tag_id, titulo, descripcion, visibilidad) on public.memories to authenticated;
grant delete on public.memories to authenticated;

grant select, delete on public.memory_items to authenticated;
grant insert (memory_id, owner_id, tipo, titulo, storage_path, contenido_texto, mime_type, tamano_bytes, orden)
  on public.memory_items to authenticated;
grant update (titulo, contenido_texto, orden) on public.memory_items to authenticated;

-- ---------------------------------------------------------------------
-- Escaneos, pedidos y pagos: el cliente solo LEE lo suyo.
-- ---------------------------------------------------------------------
grant select on public.scan_events  to authenticated;
grant select on public.orders       to authenticated;
grant select on public.order_items  to authenticated;
grant select (id, order_id, proveedor, estado, monto_clp, medio_pago, pagado_at, created_at)
  on public.payments to authenticated;

-- ---------------------------------------------------------------------
-- Consentimientos: el cliente registra (la fecha la pone la BD) y lee.
-- ---------------------------------------------------------------------
grant select on public.consents to authenticated;
grant insert (user_id, tipo, version) on public.consents to authenticated;

-- ---------------------------------------------------------------------
-- Funciones
-- ---------------------------------------------------------------------
-- Páginas públicas /c/[slug] (campos explícitos).
grant execute on function public.perfil_publico_presentacion(text) to anon, authenticated;
grant execute on function public.perfil_publico_sos(text)          to anon, authenticated;

-- Acciones del cliente con sesión.
grant execute on function public.activar_tag(text, text)                    to authenticated;
grant execute on function public.registrar_consentimiento_sos(uuid, text)   to authenticated;
grant execute on function public.revocar_consentimiento_sos(uuid)           to authenticated;
grant execute on function public.revocar_consentimiento(text)               to authenticated;
grant execute on function public.establecer_pin_vehiculo(uuid, text)        to authenticated;
grant execute on function public.establecer_pin_recuerdo(uuid, text)       to authenticated;

-- Solo el servidor (con rate limiting propio).
grant execute on function public.verificar_pin_vehiculo(text, text) to service_role;
grant execute on function public.verificar_pin_recuerdo(text, text) to service_role;
grant execute on function public.purgar_escaneos_antiguos(integer)  to service_role;

-- Funciones internas: nadie fuera del sistema.
revoke all on all functions in schema private from public, anon, authenticated;
