-- =====================================================================
-- 0013 · Mascotas (2 de 2): placa para el collar
-- =====================================================================
-- Ejecutar DESPUÉS del 0012 (que agrega el tipo 'mascota').
--
-- pet_profiles: la ficha de la mascota. No son datos personales de salud
--   (es un animal), así que no pide consentimiento de salud. Lo único
--   personal son los contactos (nombre y teléfono del dueño), que se
--   muestran solo si se marcan como visibles. Nunca se guarda la dirección:
--   como mucho una comuna o sector.
-- pet_contacts: a quién llamar (máx. 5).
-- guardar_perfil_mascota(): guarda ficha + contactos en una transacción.
--   SECURITY INVOKER: aplica RLS y permisos por columna.
-- cambiar_modo_busqueda_mascota(): "se perdió", con fecha del servidor.
-- perfil_publico_mascota(): lista explícita de campos para /c/[slug].
-- =====================================================================

-- ---------------------------------------------------------------------
-- pet_profiles
-- ---------------------------------------------------------------------
create table public.pet_profiles (
  id              uuid primary key default gen_random_uuid(),
  tag_id          uuid not null unique references public.tags (id) on delete cascade,
  owner_id        uuid not null references auth.users (id) on delete cascade,
  nombre          text not null check (char_length(nombre) between 1 and 40),
  especie         text not null default 'perro' check (especie in ('perro', 'gato', 'otro')),
  raza            text check (char_length(raza) <= 60),
  color           text check (char_length(color) <= 80),
  sexo            text check (sexo in ('macho', 'hembra')),
  sector          text check (char_length(sector) <= 60),
  cuidados        text check (char_length(cuidados) <= 400),
  salud           text check (char_length(salud) <= 400),
  tiene_microchip boolean,
  recompensa      boolean not null default false,
  -- Foto en el bucket público "avatars", dentro de la carpeta del dueño.
  foto_path       text check (char_length(foto_path) <= 300),
  publicado       boolean not null default false,
  -- Modo búsqueda: no nulo mientras la buscan. Solo por función.
  buscando_desde  timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint pet_foto_del_dueno check (foto_path is null or split_part(foto_path, '/', 1) = owner_id::text),
  constraint pet_busqueda_requiere_publicado check (buscando_desde is null or publicado)
);

comment on table public.pet_profiles is
  'Placa de mascota. Lo público sale de perfil_publico_mascota(). Nunca se guarda la dirección del dueño.';
comment on column public.pet_profiles.sector is 'Comuna o sector donde vive (opcional). Nunca la dirección.';
comment on column public.pet_profiles.buscando_desde is
  'Modo búsqueda: no nulo mientras la familia la busca. Solo lo cambia cambiar_modo_busqueda_mascota().';

create index pet_profiles_owner_idx on public.pet_profiles (owner_id);
create trigger pet_profiles_updated_at before update on public.pet_profiles
  for each row execute function public.set_updated_at();

alter table public.pet_profiles enable row level security;

create policy "Dueño: ver su mascota" on public.pet_profiles
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear su mascota" on public.pet_profiles
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'mascota')
  );

create policy "Dueño: editar su mascota" on public.pet_profiles
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'mascota')
  );

create policy "Dueño: borrar su mascota" on public.pet_profiles
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- pet_contacts
-- ---------------------------------------------------------------------
create table public.pet_contacts (
  id              uuid primary key default gen_random_uuid(),
  pet_profile_id  uuid not null references public.pet_profiles (id) on delete cascade,
  owner_id        uuid not null references auth.users (id) on delete cascade,
  nombre          text not null check (char_length(nombre) between 1 and 80),
  relacion        text check (char_length(relacion) <= 40),
  telefono        text not null check (telefono ~ '^\+?[0-9 ]{8,16}$'),
  visible         boolean not null default true,
  orden           smallint not null default 0,
  created_at      timestamptz not null default now()
);

comment on table public.pet_contacts is 'A quién llamar si encuentran a la mascota. Público solo si visible.';

create index pet_contacts_profile_idx on public.pet_contacts (pet_profile_id);

alter table public.pet_contacts enable row level security;

create policy "Dueño: ver contactos de su mascota" on public.pet_contacts
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear contactos de su mascota" on public.pet_contacts
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.pet_profiles p
                where p.id = pet_profile_id and p.owner_id = (select auth.uid()))
  );

create policy "Dueño: editar contactos de su mascota" on public.pet_contacts
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.pet_profiles p
                where p.id = pet_profile_id and p.owner_id = (select auth.uid()))
  );

create policy "Dueño: borrar contactos de su mascota" on public.pet_contacts
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Permisos por columna (buscando_desde solo por función).
-- ---------------------------------------------------------------------
-- Supabase da todos los permisos a las tablas nuevas: partimos de cero.
revoke all on public.pet_profiles, public.pet_contacts from anon, authenticated;
grant select, delete on public.pet_profiles to authenticated;
grant insert (tag_id, owner_id, nombre, especie, raza, color, sexo, sector, cuidados, salud,
              tiene_microchip, recompensa, foto_path, publicado)
  on public.pet_profiles to authenticated;
grant update (nombre, especie, raza, color, sexo, sector, cuidados, salud,
              tiene_microchip, recompensa, foto_path, publicado)
  on public.pet_profiles to authenticated;

grant select, delete on public.pet_contacts to authenticated;
grant insert (pet_profile_id, owner_id, nombre, relacion, telefono, visible, orden)
  on public.pet_contacts to authenticated;
grant update (nombre, relacion, telefono, visible, orden)
  on public.pet_contacts to authenticated;

-- ---------------------------------------------------------------------
-- Modo búsqueda (dueño, placa activa y mostrando datos). Fecha del servidor.
-- ---------------------------------------------------------------------
create function public.cambiar_modo_busqueda_mascota(p_tag_id uuid, p_activo boolean)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_desde timestamptz;
begin
  if auth.uid() is null then
    raise exception 'no_autenticado' using errcode = '42501';
  end if;
  if p_activo is null then
    raise exception 'datos_invalidos' using errcode = '22023';
  end if;

  if not p_activo then
    update public.pet_profiles p
       set buscando_desde = null
     where p.tag_id = p_tag_id and p.owner_id = auth.uid();
    return null;
  end if;

  update public.pet_profiles p
     set buscando_desde = coalesce(p.buscando_desde, now())
    from public.tags t
   where p.tag_id = p_tag_id
     and t.id = p.tag_id
     and p.owner_id = auth.uid()
     and t.owner_id = auth.uid()
     and t.estado = 'activa'
     and p.publicado
  returning p.buscando_desde into v_desde;

  if v_desde is null then
    raise exception 'no_publicada';
  end if;
  return v_desde;
end;
$$;

comment on function public.cambiar_modo_busqueda_mascota(uuid, boolean) is
  'Activa o apaga el modo búsqueda de una placa de mascota propia (activa y mostrando datos). La fecha la pone el servidor.';

-- ---------------------------------------------------------------------
-- Guardar ficha + contactos en una transacción.
-- p_datos: {nombre, especie, raza, color, sexo, sector, cuidados, salud,
--           tiene_microchip (true/false/null), recompensa, foto_path, publicado}
-- p_contactos: [{nombre, relacion, telefono, visible}] (máx. 5)
-- ---------------------------------------------------------------------
create function public.guardar_perfil_mascota(p_tag_id uuid, p_datos jsonb, p_contactos jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_publicar boolean := coalesce((p_datos->>'publicado')::boolean, false);
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = '42501';
  end if;
  if jsonb_typeof(p_contactos) <> 'array' or jsonb_array_length(p_contactos) > 5 then
    raise exception 'contactos_invalidos';
  end if;

  select id into v_id from public.pet_profiles where tag_id = p_tag_id;

  -- Si deja de mostrarse, primero se apaga el modo búsqueda.
  if v_id is not null and not v_publicar then
    perform public.cambiar_modo_busqueda_mascota(p_tag_id, false);
  end if;

  if v_id is null then
    insert into public.pet_profiles (tag_id, owner_id, nombre, especie, raza, color, sexo, sector,
                                     cuidados, salud, tiene_microchip, recompensa, foto_path, publicado)
    values (p_tag_id, v_uid,
            btrim(p_datos->>'nombre'),
            coalesce(nullif(p_datos->>'especie', ''), 'perro'),
            nullif(btrim(p_datos->>'raza'), ''),
            nullif(btrim(p_datos->>'color'), ''),
            nullif(p_datos->>'sexo', ''),
            nullif(btrim(p_datos->>'sector'), ''),
            nullif(btrim(p_datos->>'cuidados'), ''),
            nullif(btrim(p_datos->>'salud'), ''),
            (p_datos->>'tiene_microchip')::boolean,
            coalesce((p_datos->>'recompensa')::boolean, false),
            nullif(p_datos->>'foto_path', ''),
            v_publicar)
    returning id into v_id;
  else
    update public.pet_profiles
       set nombre          = btrim(p_datos->>'nombre'),
           especie         = coalesce(nullif(p_datos->>'especie', ''), 'perro'),
           raza            = nullif(btrim(p_datos->>'raza'), ''),
           color           = nullif(btrim(p_datos->>'color'), ''),
           sexo            = nullif(p_datos->>'sexo', ''),
           sector          = nullif(btrim(p_datos->>'sector'), ''),
           cuidados        = nullif(btrim(p_datos->>'cuidados'), ''),
           salud           = nullif(btrim(p_datos->>'salud'), ''),
           tiene_microchip = (p_datos->>'tiene_microchip')::boolean,
           recompensa      = coalesce((p_datos->>'recompensa')::boolean, false),
           foto_path       = nullif(p_datos->>'foto_path', ''),
           publicado       = v_publicar
     where id = v_id;
    if not found then
      raise exception 'no_encontrado';
    end if;
  end if;

  delete from public.pet_contacts where pet_profile_id = v_id;
  insert into public.pet_contacts (pet_profile_id, owner_id, nombre, relacion, telefono, visible, orden)
  select v_id, v_uid,
         btrim(c->>'nombre'),
         nullif(btrim(c->>'relacion'), ''),
         c->>'telefono',
         coalesce((c->>'visible')::boolean, true),
         (n - 1)::smallint
    from jsonb_array_elements(p_contactos) with ordinality as x(c, n);

  return v_id;
end;
$$;

comment on function public.guardar_perfil_mascota(uuid, jsonb, jsonb) is
  'Guarda la ficha de la mascota y sus contactos en una transacción. SECURITY INVOKER: aplica RLS y permisos por columna.';

-- ---------------------------------------------------------------------
-- Vista pública: {lista:false} si aún no se muestra; si no, solo estos
-- campos y los contactos visibles. Null si no existe o no está activa.
-- ---------------------------------------------------------------------
create function public.perfil_publico_mascota(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p.id is null or not p.publicado then jsonb_build_object('lista', false)
    else jsonb_strip_nulls(jsonb_build_object(
      'lista',           true,
      'nombre',          p.nombre,
      'especie',         p.especie,
      'raza',            p.raza,
      'color',           p.color,
      'sexo',            p.sexo,
      'sector',          p.sector,
      'cuidados',        p.cuidados,
      'salud',           p.salud,
      'tiene_microchip', p.tiene_microchip,
      'recompensa',      p.recompensa,
      'foto_path',       p.foto_path,
      'buscando_desde',  p.buscando_desde,
      'contactos', coalesce((
        select jsonb_agg(jsonb_build_object('nombre', c.nombre, 'relacion', c.relacion, 'telefono', c.telefono)
                         order by c.orden, c.created_at)
        from public.pet_contacts c
        where c.pet_profile_id = p.id and c.visible
      ), '[]'::jsonb)
    ))
  end
  from public.tags t
  left join public.pet_profiles p on p.tag_id = t.id
  where t.slug = p_slug
    and t.tipo = 'mascota'
    and t.estado = 'activa';
$$;

comment on function public.perfil_publico_mascota(text) is
  'Placa de mascota pública: {lista:false} si aún no se muestra; si no, campos explícitos y contactos visibles. Null si no existe o no está activa.';

revoke all on function public.cambiar_modo_busqueda_mascota(uuid, boolean) from public, anon;
revoke all on function public.guardar_perfil_mascota(uuid, jsonb, jsonb) from public, anon;
revoke all on function public.perfil_publico_mascota(text) from public;
grant execute on function public.cambiar_modo_busqueda_mascota(uuid, boolean) to authenticated;
grant execute on function public.guardar_perfil_mascota(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.perfil_publico_mascota(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Catálogo: la placa entra sin precio ("Próximamente"). El dueño le pone
-- precio en Table Editor → products → precio_clp, y la página lo muestra.
-- ---------------------------------------------------------------------
insert into public.products (sku, tipo, nombre, descripcion, precio_clp, activo, orden)
values ('placa-mascota', 'mascota', 'Placa para mascotas',
        'Placa para el collar con chip NFC y código QR: su foto, su nombre y a quién llamar.', null, true, 5)
on conflict (sku) do nothing;
