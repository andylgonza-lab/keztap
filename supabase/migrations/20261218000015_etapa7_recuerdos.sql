-- =====================================================================
-- 0015 · Etapa 7: Recuerdos
-- =====================================================================
-- La base (memories, memory_items, clave con hash y bloqueo, bucket
-- privado "memories") viene de 0004, 0007 y 0008. Aquí se ajusta a lo
-- decidido para la Etapa 7:
--
-- * Contenido: fotos, audios, textos y chats de WhatsApp (archivo .txt).
--   Sin video por ahora (pesa demasiado para el plan gratis de Supabase).
-- * Espacio: 100 MB por recuerdo, controlado por la base de datos.
-- * Plazo: 3 años desde que se deja lista la tarjeta, renovables.
--   Al cumplirse, la página deja de verse; los archivos se guardan 90
--   días más para renovar o descargar, y después se pueden borrar.
-- * Cada archivo vive en "<owner_id>/<memory_id>/...".
-- * La clave pasa a 6 a 8 dígitos, igual que la tarjeta de conductor.
--
-- Se puede ejecutar más de una vez sin error.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Plazo
-- ---------------------------------------------------------------------
alter table public.memories add column if not exists vence_at timestamptz;

comment on column public.memories.vence_at is
  'Hasta cuándo se muestra (3 años desde que se dejó lista la tarjeta). Lo fija la base; solo un administrador lo renueva.';

-- Al crear un recuerdo: 3 años desde que se dejó lista su tarjeta.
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
  new.vence_at := coalesce(v_desde, now()) + interval '3 years';
  return new;
end;
$$;

drop trigger if exists memories_vencimiento on public.memories;
create trigger memories_vencimiento before insert on public.memories
  for each row execute function private.fijar_vencimiento_recuerdo();

-- Recuerdos que ya existieran sin plazo.
update public.memories m
   set vence_at = coalesce((select t.activada_at from public.tags t where t.id = m.tag_id), m.created_at) + interval '3 years'
 where m.vence_at is null;

-- El plazo pasó de 5 a 3 años: corrige los que quedaron con 5 y nunca se renovaron.
update public.memories m
   set vence_at = t.activada_at + interval '3 years'
  from public.tags t
 where t.id = m.tag_id
   and t.activada_at is not null
   and m.vence_at = t.activada_at + interval '5 years';

-- El dueño puede leer el plazo, nunca escribirlo.
grant select (vence_at) on public.memories to authenticated;

-- Renovar: solo un administrador (botón "Renovar 3 años" en /admin/tarjetas).
drop function if exists public.renovar_recuerdo(uuid, integer);
create function public.renovar_recuerdo(p_tag_id uuid, p_anios integer default 3)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nuevo timestamptz;
begin
  if not coalesce(public.soy_admin(), false) then
    raise exception 'Solo administración' using errcode = '42501';
  end if;
  if p_anios not between 1 and 10 then
    raise exception 'Entre 1 y 10 años' using errcode = '22023';
  end if;
  -- Se suma desde hoy si ya venció, o desde el vencimiento si todavía no.
  update public.memories
     set vence_at = greatest(coalesce(vence_at, now()), now()) + make_interval(years => p_anios)
   where tag_id = p_tag_id
  returning vence_at into v_nuevo;
  if v_nuevo is null then
    raise exception 'Recuerdo no encontrado' using errcode = 'P0002';
  end if;
  return v_nuevo;
end;
$$;

revoke all on function public.renovar_recuerdo(uuid, integer) from public, anon;
grant execute on function public.renovar_recuerdo(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Contenido permitido
-- ---------------------------------------------------------------------
delete from public.memory_items where tipo = 'video';

alter table public.memory_items
  drop constraint if exists memory_items_tipos_permitidos,
  drop constraint if exists memory_items_mime_por_tipo,
  drop constraint if exists memory_items_ruta_del_recuerdo,
  drop constraint if exists memory_items_tamano_maximo;

alter table public.memory_items
  add constraint memory_items_tipos_permitidos
    check (tipo in ('imagen', 'audio', 'chat', 'texto')),
  add constraint memory_items_mime_por_tipo check (
    (tipo = 'texto' and storage_path is null)
    or (tipo = 'imagen' and mime_type in ('image/jpeg', 'image/png', 'image/webp'))
    or (tipo = 'audio'  and mime_type in ('audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav'))
    or (tipo = 'chat'   and mime_type = 'text/plain')
  ),
  add constraint memory_items_ruta_del_recuerdo
    check (storage_path is null or split_part(storage_path, '/', 2) = memory_id::text),
  -- Un archivo no puede pasar de 50 MB (límite del plan gratis de Supabase).
  add constraint memory_items_tamano_maximo check (tamano_bytes <= 52428800);

-- El bucket deja de aceptar video, HEIC y ZIP.
update storage.buckets
   set file_size_limit = 52428800,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp',
                                  'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav',
                                  'text/plain']
 where id = 'memories';

-- ---------------------------------------------------------------------
-- Espacio: 100 MB por recuerdo
-- ---------------------------------------------------------------------
create or replace function private.controlar_espacio_recuerdo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usado bigint;
begin
  -- Bloquea el recuerdo para que dos subidas a la vez no se salten el límite.
  perform 1 from public.memories where id = new.memory_id for update;
  select coalesce(sum(tamano_bytes), 0) + coalesce(sum(coalesce(char_length(contenido_texto), 0)), 0)
    into v_usado
    from public.memory_items
   where memory_id = new.memory_id and id <> new.id;
  if v_usado + new.tamano_bytes + coalesce(char_length(new.contenido_texto), 0) > 104857600 then
    raise exception 'sin_espacio' using errcode = '53100';
  end if;
  return new;
end;
$$;

drop trigger if exists memory_items_espacio on public.memory_items;
create trigger memory_items_espacio before insert or update on public.memory_items
  for each row execute function private.controlar_espacio_recuerdo();

-- ---------------------------------------------------------------------
-- Portada y foto principal: dos fotos del mismo recuerdo. Si se borra la
-- foto, el recuerdo queda sin portada (on delete set null).
-- ---------------------------------------------------------------------
alter table public.memories
  add column if not exists portada_item_id uuid references public.memory_items (id) on delete set null,
  add column if not exists foto_item_id uuid references public.memory_items (id) on delete set null;

comment on column public.memories.portada_item_id is 'Foto de portada (una imagen de este mismo recuerdo).';
comment on column public.memories.foto_item_id is 'Foto principal, en círculo (una imagen de este mismo recuerdo).';

create or replace function private.validar_fotos_recuerdo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Solo se revisa la columna que cambia: al borrar una foto, la base pone
  -- en null una columna a la vez y la otra todavía apunta a la foto borrada.
  if new.portada_item_id is not null
     and (tg_op = 'INSERT' or new.portada_item_id is distinct from old.portada_item_id)
     and not exists (
    select 1 from public.memory_items i
     where i.id = new.portada_item_id and i.memory_id = new.id and i.tipo = 'imagen'
  ) then
    raise exception 'foto_invalida' using errcode = '22023';
  end if;
  if new.foto_item_id is not null
     and (tg_op = 'INSERT' or new.foto_item_id is distinct from old.foto_item_id)
     and not exists (
    select 1 from public.memory_items i
     where i.id = new.foto_item_id and i.memory_id = new.id and i.tipo = 'imagen'
  ) then
    raise exception 'foto_invalida' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists memories_fotos on public.memories;
create trigger memories_fotos before insert or update of portada_item_id, foto_item_id on public.memories
  for each row execute function private.validar_fotos_recuerdo();

grant select (portada_item_id, foto_item_id) on public.memories to authenticated;
grant update (portada_item_id, foto_item_id) on public.memories to authenticated;

-- ---------------------------------------------------------------------
-- Clave de 6 a 8 dígitos y sin acceso a recuerdos vencidos
-- ---------------------------------------------------------------------
create or replace function public.establecer_pin_recuerdo(p_memory_id uuid, p_pin text)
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

  update public.memories
     set pin_hash = private.hash_secreto(p_pin),
         pin_intentos_fallidos = 0,
         pin_bloqueado_hasta = null
   where id = p_memory_id and owner_id = auth.uid();

  if not found then
    raise exception 'Recuerdo no encontrado' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.verificar_pin_recuerdo(p_slug text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mem public.memories;
begin
  select m.* into v_mem
    from public.memories m
    join public.tags t on t.id = m.tag_id
   where t.slug = p_slug and t.tipo = 'recuerdo' and t.estado = 'activa'
     and m.visibilidad = 'pin'
     and (m.vence_at is null or m.vence_at > now())
   for update of m;

  if not found or v_mem.pin_hash is null then
    return jsonb_build_object('ok', false, 'motivo', 'no_disponible');
  end if;

  if v_mem.pin_bloqueado_hasta is not null and v_mem.pin_bloqueado_hasta > now() then
    return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'hasta', v_mem.pin_bloqueado_hasta);
  end if;

  if not private.secreto_coincide(p_pin, v_mem.pin_hash) then
    update public.memories
       set pin_intentos_fallidos = case when pin_intentos_fallidos + 1 >= 5 then 0 else pin_intentos_fallidos + 1 end,
           pin_bloqueado_hasta   = case when pin_intentos_fallidos + 1 >= 5 then now() + interval '15 minutes' end
     where id = v_mem.id;
    return jsonb_build_object('ok', false, 'motivo', 'pin_incorrecto');
  end if;

  update public.memories
     set pin_intentos_fallidos = 0, pin_bloqueado_hasta = null
   where id = v_mem.id;

  return jsonb_build_object('ok', true, 'memory_id', v_mem.id);
end;
$$;

revoke all on function public.establecer_pin_recuerdo(uuid, text) from public, anon;
grant execute on function public.establecer_pin_recuerdo(uuid, text) to authenticated;
revoke all on function public.verificar_pin_recuerdo(text, text) from public, anon, authenticated;
grant execute on function public.verificar_pin_recuerdo(text, text) to service_role;
revoke all on function private.fijar_vencimiento_recuerdo() from public, anon, authenticated;
revoke all on function private.controlar_espacio_recuerdo() from public, anon, authenticated;
revoke all on function private.validar_fotos_recuerdo() from public, anon, authenticated;
