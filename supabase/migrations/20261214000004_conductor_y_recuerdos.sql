-- =====================================================================
-- 0004 · Tarjeta de conductor y Recuerdos (protegidos con PIN)
-- =====================================================================
-- * El PIN se guarda solo como hash bcrypt (pin_hash). El cliente nunca
--   puede leer pin_hash (ver GRANT en 0007) y solo lo cambia mediante
--   establecer_pin_*().
-- * Verificar un PIN solo lo puede hacer el servidor de la app
--   (service_role), que además aplica rate limiting. Tras 5 fallos el
--   recurso queda bloqueado 15 minutos.
-- * Los archivos viven en buckets PRIVADOS y se entregan con URLs
--   firmadas que expiran, generadas por el servidor tras validar el PIN.
-- * storage_path siempre empieza por el owner_id: "<owner_id>/...".
-- =====================================================================

-- ---------------------------------------------------------------------
-- vehicles
-- ---------------------------------------------------------------------
create table public.vehicles (
  id                     uuid primary key default gen_random_uuid(),
  tag_id                 uuid not null unique references public.tags (id) on delete cascade,
  owner_id               uuid not null references auth.users (id) on delete cascade,
  patente                text not null check (patente ~ '^[A-Z0-9]{5,8}$'),
  marca                  text check (char_length(marca) <= 40),
  modelo                 text check (char_length(modelo) <= 60),
  anio                   smallint check (anio between 1950 and 2100),
  color                  text check (char_length(color) <= 30),
  pin_hash               text,
  -- Permite al panel saber si hay PIN sin poder leer el hash.
  tiene_pin              boolean generated always as (pin_hash is not null) stored,
  pin_intentos_fallidos  smallint not null default 0,
  pin_bloqueado_hasta    timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

comment on table public.vehicles is 'Vehículo de la tarjeta de conductor. Nada es público sin PIN.';
comment on column public.vehicles.pin_hash is 'Hash bcrypt del PIN (4 a 8 dígitos). Nunca en texto plano, nunca legible por el cliente.';

create index vehicles_owner_idx on public.vehicles (owner_id);
create trigger vehicles_updated_at before update on public.vehicles
  for each row execute function public.set_updated_at();

alter table public.vehicles enable row level security;

create policy "Dueño: ver sus vehículos" on public.vehicles
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear vehículo" on public.vehicles
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'conductor')
  );

create policy "Dueño: editar vehículo" on public.vehicles
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'conductor')
  );

create policy "Dueño: borrar vehículo" on public.vehicles
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- vehicle_documents
-- ---------------------------------------------------------------------
create table public.vehicle_documents (
  id                 uuid primary key default gen_random_uuid(),
  vehicle_id         uuid not null references public.vehicles (id) on delete cascade,
  owner_id           uuid not null references auth.users (id) on delete cascade,
  tipo               public.documento_vehiculo_tipo not null,
  nombre_archivo     text check (char_length(nombre_archivo) <= 120),
  -- Ruta dentro del bucket privado "vehicle-documents".
  storage_path       text not null unique check (char_length(storage_path) <= 300),
  mime_type          text not null check (mime_type in ('application/pdf','image/jpeg','image/png','image/webp')),
  tamano_bytes       bigint not null check (tamano_bytes > 0 and tamano_bytes <= 10485760),
  fecha_vencimiento  date,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  constraint vehicle_documents_ruta_del_dueno check (split_part(storage_path, '/', 1) = owner_id::text)
);

comment on table public.vehicle_documents is
  'Copias digitales de documentos del vehículo. Archivos en bucket privado; se entregan con URL firmada tras validar el PIN. Es una copia de respaldo: no reemplaza el documento original.';

create index vehicle_documents_vehicle_idx on public.vehicle_documents (vehicle_id);
create index vehicle_documents_owner_idx on public.vehicle_documents (owner_id);
create index vehicle_documents_vencimiento_idx on public.vehicle_documents (fecha_vencimiento);
create trigger vehicle_documents_updated_at before update on public.vehicle_documents
  for each row execute function public.set_updated_at();

alter table public.vehicle_documents enable row level security;

create policy "Dueño: ver sus documentos" on public.vehicle_documents
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: subir documentos" on public.vehicle_documents
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.vehicles v
                where v.id = vehicle_id and v.owner_id = (select auth.uid()))
  );

create policy "Dueño: editar documentos" on public.vehicle_documents
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.vehicles v
                where v.id = vehicle_id and v.owner_id = (select auth.uid()))
  );

create policy "Dueño: borrar documentos" on public.vehicle_documents
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- memories
-- ---------------------------------------------------------------------
create table public.memories (
  id                     uuid primary key default gen_random_uuid(),
  -- Si el chip se elimina, el recuerdo NO se borra (queda sin chip).
  tag_id                 uuid unique references public.tags (id) on delete set null,
  owner_id               uuid not null references auth.users (id) on delete cascade,
  titulo                 text not null check (char_length(titulo) between 1 and 120),
  descripcion            text check (char_length(descripcion) <= 1000),
  visibilidad            public.memoria_visibilidad not null default 'privada',
  pin_hash               text,
  tiene_pin              boolean generated always as (pin_hash is not null) stored,
  pin_intentos_fallidos  smallint not null default 0,
  pin_bloqueado_hasta    timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  constraint memories_pin_requiere_hash check (visibilidad <> 'pin' or pin_hash is not null)
);

comment on table public.memories is
  'Recuerdos. privada: solo el dueño · pin: quien tenga el PIN · publica: cualquiera con el enlace. Archivos en bucket privado con URLs firmadas.';

create index memories_owner_idx on public.memories (owner_id);
create trigger memories_updated_at before update on public.memories
  for each row execute function public.set_updated_at();

alter table public.memories enable row level security;

create policy "Dueño: ver sus recuerdos" on public.memories
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear recuerdo" on public.memories
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (tag_id is null or exists (select 1 from public.tags t
         where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'recuerdo'))
  );

create policy "Dueño: editar recuerdo" on public.memories
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (tag_id is null or exists (select 1 from public.tags t
         where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'recuerdo'))
  );

create policy "Dueño: borrar recuerdo" on public.memories
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- memory_items
-- ---------------------------------------------------------------------
create table public.memory_items (
  id               uuid primary key default gen_random_uuid(),
  memory_id        uuid not null references public.memories (id) on delete cascade,
  owner_id         uuid not null references auth.users (id) on delete cascade,
  tipo             public.memory_item_tipo not null,
  titulo           text check (char_length(titulo) <= 120),
  -- Ruta en el bucket privado "memories". Nula solo para tipo texto.
  storage_path     text unique check (char_length(storage_path) <= 300),
  contenido_texto  text check (char_length(contenido_texto) <= 5000),
  mime_type        text check (char_length(mime_type) <= 100),
  tamano_bytes     bigint not null default 0 check (tamano_bytes >= 0 and tamano_bytes <= 524288000),
  orden            integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint memory_items_contenido check (
    (tipo = 'texto' and contenido_texto is not null)
    or (tipo <> 'texto' and storage_path is not null)
  ),
  constraint memory_items_ruta_del_dueno check (
    storage_path is null or split_part(storage_path, '/', 1) = owner_id::text
  )
);

comment on table public.memory_items is 'Elementos de un recuerdo (audio, imagen, chat, video, texto). tamano_bytes sirve para controlar el uso de los planes.';

create index memory_items_memory_idx on public.memory_items (memory_id, orden);
create index memory_items_owner_idx on public.memory_items (owner_id);
create trigger memory_items_updated_at before update on public.memory_items
  for each row execute function public.set_updated_at();

alter table public.memory_items enable row level security;

create policy "Dueño: ver sus elementos" on public.memory_items
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear elementos" on public.memory_items
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.memories m
                where m.id = memory_id and m.owner_id = (select auth.uid()))
  );

create policy "Dueño: editar elementos" on public.memory_items
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.memories m
                where m.id = memory_id and m.owner_id = (select auth.uid()))
  );

create policy "Dueño: borrar elementos" on public.memory_items
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- PIN: establecer (dueño) y verificar (solo servidor)
-- ---------------------------------------------------------------------
create function public.establecer_pin_vehiculo(p_vehicle_id uuid, p_pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4,8}$' then
    raise exception 'El PIN debe tener entre 4 y 8 dígitos' using errcode = '22023';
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

create function public.establecer_pin_recuerdo(p_memory_id uuid, p_pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if p_pin is null or p_pin !~ '^[0-9]{4,8}$' then
    raise exception 'El PIN debe tener entre 4 y 8 dígitos' using errcode = '22023';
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

-- Devuelve {ok, motivo, vehicle_id}. Nunca devuelve datos ni el hash.
create function public.verificar_pin_vehiculo(p_slug text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_veh public.vehicles;
begin
  select v.* into v_veh
    from public.vehicles v
    join public.tags t on t.id = v.tag_id
   where t.slug = p_slug and t.tipo = 'conductor' and t.estado = 'activa'
   for update of v;

  if not found or v_veh.pin_hash is null then
    return jsonb_build_object('ok', false, 'motivo', 'no_disponible');
  end if;

  if v_veh.pin_bloqueado_hasta is not null and v_veh.pin_bloqueado_hasta > now() then
    return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'hasta', v_veh.pin_bloqueado_hasta);
  end if;

  if not private.secreto_coincide(p_pin, v_veh.pin_hash) then
    update public.vehicles
       set pin_intentos_fallidos = case when pin_intentos_fallidos + 1 >= 5 then 0 else pin_intentos_fallidos + 1 end,
           pin_bloqueado_hasta   = case when pin_intentos_fallidos + 1 >= 5 then now() + interval '15 minutes' end
     where id = v_veh.id;
    return jsonb_build_object('ok', false, 'motivo', 'pin_incorrecto');
  end if;

  update public.vehicles
     set pin_intentos_fallidos = 0, pin_bloqueado_hasta = null
   where id = v_veh.id;

  return jsonb_build_object('ok', true, 'vehicle_id', v_veh.id);
end;
$$;

create function public.verificar_pin_recuerdo(p_slug text, p_pin text)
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

comment on function public.verificar_pin_vehiculo(text, text) is 'Solo servidor (service_role). 5 fallos = 15 min de bloqueo.';
comment on function public.verificar_pin_recuerdo(text, text) is 'Solo servidor (service_role). 5 fallos = 15 min de bloqueo.';
