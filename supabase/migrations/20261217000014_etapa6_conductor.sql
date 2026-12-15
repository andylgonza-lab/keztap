-- =====================================================================
-- 0014 · Etapa 6: tarjeta de conductor
-- =====================================================================
-- La base (vehicles, vehicle_documents, PIN con hash y bloqueo, bucket
-- privado "vehicle-documents") viene de 0004, 0007 y 0008. Aquí se
-- ajusta a lo decidido para la Etapa 6:
--
-- * Solo 4 documentos del auto: padrón, permiso de circulación, revisión
--   técnica y SOAP. Una foto de la licencia o del carnet NO sirve en un
--   control (la licencia digital solo vale en la app oficial de Conaset)
--   y guardarlas aumenta el riesgo de suplantación: no se aceptan.
-- * Un documento por tipo y por vehículo (al reemplazarlo se borra el
--   anterior).
-- * Cada archivo vive en "<owner_id>/<vehicle_id>/...".
-- * La clave pasa a tener 6 a 8 dígitos (con 4 dígitos y 5 intentos cada
--   15 minutos, adivinarla tomaría pocos días; con 6, años).
-- * Quien acerca el celular sin la clave no ve nada del vehículo.
-- =====================================================================

-- Documentos permitidos (la tabla no tiene filas en producción todavía).
delete from public.vehicle_documents
 where tipo not in ('padron', 'permiso_circulacion', 'revision_tecnica', 'seguro_soap');

-- Se puede ejecutar más de una vez sin error.
alter table public.vehicle_documents
  drop constraint if exists vehicle_documents_tipos_permitidos,
  drop constraint if exists vehicle_documents_ruta_del_vehiculo,
  drop constraint if exists vehicle_documents_uno_por_tipo;

alter table public.vehicle_documents
  add constraint vehicle_documents_tipos_permitidos
    check (tipo in ('padron', 'permiso_circulacion', 'revision_tecnica', 'seguro_soap')),
  add constraint vehicle_documents_ruta_del_vehiculo
    check (split_part(storage_path, '/', 2) = vehicle_id::text),
  add constraint vehicle_documents_uno_por_tipo unique (vehicle_id, tipo);

comment on constraint vehicle_documents_tipos_permitidos on public.vehicle_documents is
  'Solo documentos del vehículo. Licencia y carnet no se guardan: una copia no vale en un control y facilita la suplantación.';

-- Reemplazar un documento cambia el archivo de la misma fila (en un solo
-- paso). Las restricciones de ruta siguen obligando a usar la carpeta
-- propia y la del vehículo. vehicle_id y owner_id siguen sin poder cambiarse.
grant update (storage_path, mime_type, tamano_bytes) on public.vehicle_documents to authenticated;

-- ---------------------------------------------------------------------
-- Clave de 6 a 8 dígitos
-- ---------------------------------------------------------------------
create or replace function public.establecer_pin_vehiculo(p_vehicle_id uuid, p_pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{6,8}$' then
    raise exception 'La clave debe tener entre 6 y 8 dígitos' using errcode = '22023';
  end if;

  update public.vehicles
     set pin_hash = private.hash_secreto(p_pin),
         pin_intentos_fallidos = 0,
         pin_bloqueado_hasta = null
   where id = p_vehicle_id and owner_id = auth.uid();

  if not found then
    raise exception 'Vehículo no encontrado' using errcode = 'P0002';
  end if;
end;
$$;

-- create or replace conserva los permisos de 0007, pero se dejan explícitos.
revoke all on function public.establecer_pin_vehiculo(uuid, text) from public, anon;
grant execute on function public.establecer_pin_vehiculo(uuid, text) to authenticated;

-- verificar_pin_vehiculo (0004) sigue igual: solo el servidor (service_role),
-- solo tags 'conductor' activas, 5 fallos = 15 minutos de bloqueo.
revoke all on function public.verificar_pin_vehiculo(text, text) from public, anon, authenticated;
grant execute on function public.verificar_pin_vehiculo(text, text) to service_role;
