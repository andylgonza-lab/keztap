-- =====================================================================
-- 0003 · Perfiles: tarjeta de presentación y pulsera SOS
-- =====================================================================
-- Patrón de seguridad que se repite:
--   * owner_id en cada fila; RLS: cada cliente solo ve y edita lo suyo.
--   * WITH CHECK verifica además que el chip (tag) sea del mismo dueño y
--     del tipo correcto: nadie puede "colgar" un perfil en un chip ajeno.
--   * Las páginas públicas NO leen las tablas directamente: usan
--     funciones que devuelven una lista explícita de campos.
-- =====================================================================

-- ---------------------------------------------------------------------
-- card_profiles: tarjeta de presentación digital
-- ---------------------------------------------------------------------
create table public.card_profiles (
  id            uuid primary key default gen_random_uuid(),
  tag_id        uuid not null unique references public.tags (id) on delete cascade,
  owner_id      uuid not null references auth.users (id) on delete cascade,
  nombre        text not null check (char_length(nombre) between 1 and 80),
  cargo         text check (char_length(cargo) <= 80),
  empresa       text check (char_length(empresa) <= 80),
  bio           text check (char_length(bio) <= 300),
  telefono      text check (telefono ~ '^\+?[0-9 ]{8,16}$'),
  whatsapp      text check (whatsapp ~ '^\+?[0-9 ]{8,16}$'),
  email         text check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  sitio_web     text check (char_length(sitio_web) <= 200 and sitio_web ~* '^https://'),
  -- [{ "red": "instagram", "url": "https://..." }, ...] (máx. 10)
  redes         jsonb not null default '[]'::jsonb
                check (jsonb_typeof(redes) = 'array' and jsonb_array_length(redes) <= 10),
  avatar_path   text check (char_length(avatar_path) <= 300),
  color_acento  text check (color_acento ~ '^#[0-9A-Fa-f]{6}$'),
  publicado     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.card_profiles is
  'Tarjeta de presentación. Campos públicos (vía perfil_publico_presentacion): nombre, cargo, empresa, bio, telefono, whatsapp, email, sitio_web, redes, avatar_path, color_acento.';

create index card_profiles_owner_idx on public.card_profiles (owner_id);
create trigger card_profiles_updated_at before update on public.card_profiles
  for each row execute function public.set_updated_at();

alter table public.card_profiles enable row level security;

create policy "Dueño: ver su tarjeta" on public.card_profiles
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear su tarjeta" on public.card_profiles
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'presentacion')
  );

create policy "Dueño: editar su tarjeta" on public.card_profiles
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'presentacion')
  );

create policy "Dueño: borrar su tarjeta" on public.card_profiles
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Vista pública de la tarjeta: lista EXPLÍCITA de campos.
create function public.perfil_publico_presentacion(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'nombre',       c.nombre,
    'cargo',        c.cargo,
    'empresa',      c.empresa,
    'bio',          c.bio,
    'telefono',     c.telefono,
    'whatsapp',     c.whatsapp,
    'email',        c.email,
    'sitio_web',    c.sitio_web,
    'redes',        c.redes,
    'avatar_path',  c.avatar_path,
    'color_acento', c.color_acento
  )
  from public.tags t
  join public.card_profiles c on c.tag_id = t.id
  where t.slug = p_slug
    and t.tipo = 'presentacion'
    and t.estado = 'activa'
    and c.publicado;
$$;

comment on function public.perfil_publico_presentacion(text) is
  'Datos públicos de una tarjeta de presentación. Devuelve null si no existe, no está activa o no está publicada.';

-- ---------------------------------------------------------------------
-- sos_profiles: pulsera SOS (DATOS DE SALUD = datos sensibles)
-- ---------------------------------------------------------------------
create table public.sos_profiles (
  id                     uuid primary key default gen_random_uuid(),
  tag_id                 uuid not null unique references public.tags (id) on delete cascade,
  owner_id               uuid not null references auth.users (id) on delete cascade,
  nombre                 text not null check (char_length(nombre) between 1 and 80),
  fecha_nacimiento       date check (fecha_nacimiento > date '1900-01-01'),
  grupo_sanguineo        text check (grupo_sanguineo in ('A+','A-','B+','B-','AB+','AB-','O+','O-','desconocido')),
  alergias               text check (char_length(alergias) <= 500),
  condiciones_medicas    text check (char_length(condiciones_medicas) <= 500),
  medicamentos           text check (char_length(medicamentos) <= 500),
  prevision_salud        text check (char_length(prevision_salud) <= 80),
  notas                  text check (char_length(notas) <= 500),
  -- Qué se muestra al escanear. Lista cerrada de valores permitidos.
  -- "edad" se calcula: nunca se publica la fecha de nacimiento.
  campos_visibles        jsonb not null default '["nombre"]'::jsonb
                         check (
                           jsonb_typeof(campos_visibles) = 'array'
                           and campos_visibles <@ '["nombre","edad","grupo_sanguineo","alergias","condiciones_medicas","medicamentos","prevision_salud","notas"]'::jsonb
                         ),
  -- Consentimiento expreso para tratar datos de salud (Ley 21.719).
  -- Solo se escribe mediante registrar_consentimiento_sos().
  consentimiento_at      timestamptz,
  consentimiento_version text check (char_length(consentimiento_version) <= 20),
  publicado              boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),

  -- Sin consentimiento no se guardan datos de salud.
  constraint sos_salud_requiere_consentimiento check (
    consentimiento_at is not null
    or (grupo_sanguineo is null and alergias is null and condiciones_medicas is null
        and medicamentos is null and prevision_salud is null and notas is null)
  ),
  -- Sin consentimiento no se publica nada.
  constraint sos_publicar_requiere_consentimiento check (not publicado or consentimiento_at is not null)
);

comment on table public.sos_profiles is
  'Perfil SOS. Contiene datos de salud: requiere consentimiento registrado. Lo público lo decide campos_visibles (vía perfil_publico_sos).';
comment on column public.sos_profiles.campos_visibles is
  'Arreglo JSON con los campos que se muestran al escanear. Valores posibles: nombre, edad, grupo_sanguineo, alergias, condiciones_medicas, medicamentos, prevision_salud, notas.';
comment on column public.sos_profiles.consentimiento_at is
  'Momento en que el titular dio su consentimiento expreso. Lo fija el servidor (now()), el cliente no puede elegir la fecha.';

create index sos_profiles_owner_idx on public.sos_profiles (owner_id);
create trigger sos_profiles_updated_at before update on public.sos_profiles
  for each row execute function public.set_updated_at();

alter table public.sos_profiles enable row level security;

create policy "Dueño: ver su perfil SOS" on public.sos_profiles
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear su perfil SOS" on public.sos_profiles
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'sos')
  );

create policy "Dueño: editar su perfil SOS" on public.sos_profiles
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.tags t
                where t.id = tag_id and t.owner_id = (select auth.uid()) and t.tipo = 'sos')
  );

create policy "Dueño: borrar su perfil SOS" on public.sos_profiles
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- sos_contacts: contactos de emergencia
-- ---------------------------------------------------------------------
create table public.sos_contacts (
  id              uuid primary key default gen_random_uuid(),
  sos_profile_id  uuid not null references public.sos_profiles (id) on delete cascade,
  owner_id        uuid not null references auth.users (id) on delete cascade,
  nombre          text not null check (char_length(nombre) between 1 and 80),
  relacion        text check (char_length(relacion) <= 40),
  telefono        text not null check (telefono ~ '^\+?[0-9 ]{8,16}$'),
  visible         boolean not null default true,
  orden           smallint not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.sos_contacts is 'Contactos de emergencia. Públicos (si visible = true): nombre, relacion, telefono.';

create index sos_contacts_profile_idx on public.sos_contacts (sos_profile_id);
create index sos_contacts_owner_idx on public.sos_contacts (owner_id);
create trigger sos_contacts_updated_at before update on public.sos_contacts
  for each row execute function public.set_updated_at();

alter table public.sos_contacts enable row level security;

create policy "Dueño: ver sus contactos" on public.sos_contacts
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Dueño: crear contactos" on public.sos_contacts
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.sos_profiles s
                where s.id = sos_profile_id and s.owner_id = (select auth.uid()))
  );

create policy "Dueño: editar contactos" on public.sos_contacts
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.sos_profiles s
                where s.id = sos_profile_id and s.owner_id = (select auth.uid()))
  );

create policy "Dueño: borrar contactos" on public.sos_contacts
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Consentimiento SOS: la fecha la pone el servidor.
-- ---------------------------------------------------------------------
create function public.registrar_consentimiento_sos(p_sos_profile_id uuid, p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if p_version is null or p_version !~ '^[A-Za-z0-9._-]{1,20}$' then
    raise exception 'Versión de consentimiento inválida' using errcode = '22023';
  end if;

  update public.sos_profiles
     set consentimiento_at = now(),
         consentimiento_version = p_version
   where id = p_sos_profile_id
     and owner_id = auth.uid();

  if not found then
    raise exception 'Perfil no encontrado' using errcode = 'P0002';
  end if;

  insert into public.consents (user_id, tipo, version)
  values (auth.uid(), 'consentimiento_salud', p_version)
  on conflict (user_id, tipo, version) do update set aceptado_at = now(), revocado_at = null;
end;
$$;

-- Revocar = borrar los datos de salud, despublicar y dejar constancia.
create function public.revocar_consentimiento_sos(p_sos_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;

  update public.sos_profiles
     set publicado = false,
         grupo_sanguineo = null,
         alergias = null,
         condiciones_medicas = null,
         medicamentos = null,
         prevision_salud = null,
         notas = null,
         campos_visibles = '["nombre"]'::jsonb,
         consentimiento_at = null,
         consentimiento_version = null
   where id = p_sos_profile_id
     and owner_id = auth.uid();

  if not found then
    raise exception 'Perfil no encontrado' using errcode = 'P0002';
  end if;

  update public.consents
     set revocado_at = now()
   where user_id = auth.uid()
     and tipo = 'consentimiento_salud'
     and revocado_at is null;
end;
$$;

comment on function public.revocar_consentimiento_sos(uuid) is
  'Retira el consentimiento: borra los datos de salud del perfil, lo despublica y registra la revocación.';

-- Vista pública SOS: solo los campos marcados en campos_visibles + contactos visibles.
create function public.perfil_publico_sos(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'nombre',              case when s.campos_visibles ? 'nombre' then s.nombre end,
    'edad',                case when s.campos_visibles ? 'edad' and s.fecha_nacimiento is not null
                                then extract(year from age(s.fecha_nacimiento))::int end,
    'grupo_sanguineo',     case when s.campos_visibles ? 'grupo_sanguineo' then s.grupo_sanguineo end,
    'alergias',            case when s.campos_visibles ? 'alergias' then s.alergias end,
    'condiciones_medicas', case when s.campos_visibles ? 'condiciones_medicas' then s.condiciones_medicas end,
    'medicamentos',        case when s.campos_visibles ? 'medicamentos' then s.medicamentos end,
    'prevision_salud',     case when s.campos_visibles ? 'prevision_salud' then s.prevision_salud end,
    'notas',               case when s.campos_visibles ? 'notas' then s.notas end,
    'contactos', coalesce((
      select jsonb_agg(jsonb_build_object('nombre', c.nombre, 'relacion', c.relacion, 'telefono', c.telefono)
                       order by c.orden, c.created_at)
      from public.sos_contacts c
      where c.sos_profile_id = s.id and c.visible
    ), '[]'::jsonb)
  ))
  from public.tags t
  join public.sos_profiles s on s.tag_id = t.id
  where t.slug = p_slug
    and t.tipo = 'sos'
    and t.estado = 'activa'   -- una pulsera reportada perdida deja de mostrar datos
    and s.publicado
    and s.consentimiento_at is not null;
$$;

comment on function public.perfil_publico_sos(text) is
  'Datos públicos de una pulsera SOS: solo campos_visibles y contactos visibles. Nunca la fecha de nacimiento.';
