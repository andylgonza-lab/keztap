-- =====================================================================
-- 0011 · Etapa 4: pulsera SOS
-- =====================================================================
-- 1. El consentimiento registra si lo da la propia persona o alguien a
--    cargo (padre, madre, tutor, cuidador con autorización).
-- 2. guardar_perfil_sos(): guarda TODO el perfil en una sola transacción
--    (datos, consentimiento, datos de salud, qué se muestra y contactos).
--    Es SECURITY INVOKER: corre con los permisos de quien la llama, así
--    que RLS y los permisos por columna siguen aplicando. Lo único que
--    hace con privilegios es registrar el consentimiento (función aparte).
-- 3. perfil_publico_sos() agrega "lista" (si se puede mostrar) para que
--    la página pública distinga "sin datos" de "no existe".
-- 4. "Para quién es": propia, alguien a cargo o un familiar con una
--    condición (alzhéimer, autismo, etc.). Para este último hay una
--    sección "Cómo ayudarle" (frases de una lista cerrada + texto libre).
-- 5. Modo búsqueda: la familia avisa que la persona está perdida y la
--    página pública lo destaca. Solo se activa por función (fecha del
--    servidor) y solo si la pulsera muestra sus datos.
-- =====================================================================

alter table public.sos_profiles
  add column consentimiento_representante boolean,
  add column para text not null default 'propia'
    check (para in ('propia', 'cuidado', 'condicion')),
  add column como_ayudar jsonb not null default '[]'::jsonb
    check (
      jsonb_typeof(como_ayudar) = 'array'
      and como_ayudar <@ '["desorientado","no_responde","hablar_calma","no_dejar_solo","no_tocar","ruidos"]'::jsonb
    ),
  add column como_ayudar_texto text check (char_length(como_ayudar_texto) <= 300),
  add column buscando_desde timestamptz;

comment on column public.sos_profiles.consentimiento_representante is
  'true si el consentimiento lo dio un representante (padre, madre, tutor o cuidador autorizado) y no la persona que usa la pulsera.';
comment on column public.sos_profiles.para is
  'Para quién es la pulsera: propia, cuidado (alguien a cargo) o condicion (familiar con alzhéimer, autismo u otra condición).';
comment on column public.sos_profiles.como_ayudar is
  '"Cómo ayudarle": claves de una lista cerrada (la interfaz pone el texto). Revela una condición: se trata como dato de salud.';
comment on column public.sos_profiles.buscando_desde is
  'Modo búsqueda: no nulo mientras la familia busca a la persona. Solo lo cambia cambiar_modo_busqueda().';

-- "Cómo ayudarle" puede revelar una condición: se trata como dato de salud.
alter table public.sos_profiles drop constraint sos_salud_requiere_consentimiento;
alter table public.sos_profiles add constraint sos_salud_requiere_consentimiento check (
  consentimiento_at is not null
  or (grupo_sanguineo is null and alergias is null and condiciones_medicas is null
      and medicamentos is null and prevision_salud is null and notas is null
      and como_ayudar = '[]'::jsonb and como_ayudar_texto is null)
);

-- El modo búsqueda solo tiene sentido si la pulsera muestra sus datos.
alter table public.sos_profiles add constraint sos_busqueda_requiere_publicado check (
  buscando_desde is null or publicado
);

-- Nuevo campo que se puede mostrar al escanear.
alter table public.sos_profiles drop constraint sos_profiles_campos_visibles_check;
alter table public.sos_profiles add constraint sos_profiles_campos_visibles_check check (
  jsonb_typeof(campos_visibles) = 'array'
  and campos_visibles <@ '["nombre","edad","grupo_sanguineo","alergias","condiciones_medicas","medicamentos","prevision_salud","notas","como_ayudar"]'::jsonb
);

-- La persona edita estas columnas desde su espacio (RLS sigue aplicando).
grant insert (para) on public.sos_profiles to authenticated;
grant update (para, como_ayudar, como_ayudar_texto) on public.sos_profiles to authenticated;

-- ---------------------------------------------------------------------
-- Consentimiento: nueva firma con "representante". La fecha la pone la BD.
-- ---------------------------------------------------------------------
drop function public.registrar_consentimiento_sos(uuid, text);

create function public.registrar_consentimiento_sos(
  p_sos_profile_id uuid,
  p_version text,
  p_representante boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado' using errcode = '42501';
  end if;
  if p_version is null or p_version !~ '^[A-Za-z0-9._-]{1,20}$' or p_representante is null then
    raise exception 'datos_invalidos' using errcode = '22023';
  end if;

  update public.sos_profiles
     set consentimiento_at = now(),
         consentimiento_version = p_version,
         consentimiento_representante = p_representante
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

comment on function public.registrar_consentimiento_sos(uuid, text, boolean) is
  'Registra el consentimiento expreso para datos de salud (fecha del servidor, versión del texto y si lo dio un representante).';

-- Al revocar también se olvida quién lo dio.
create or replace function public.revocar_consentimiento_sos(p_sos_profile_id uuid)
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
         como_ayudar = '[]'::jsonb,
         como_ayudar_texto = null,
         campos_visibles = '["nombre"]'::jsonb,
         buscando_desde = null,
         consentimiento_at = null,
         consentimiento_version = null,
         consentimiento_representante = null
   where id = p_sos_profile_id
     and owner_id = auth.uid();

  if not found then
    raise exception 'Perfil no encontrado' using errcode = 'P0002';
  end if;

  -- Solo se marca como revocado si ya no queda otro perfil SOS con consentimiento.
  if not exists (select 1 from public.sos_profiles s
                  where s.owner_id = auth.uid() and s.consentimiento_at is not null) then
    update public.consents
       set revocado_at = now()
     where user_id = auth.uid()
       and tipo = 'consentimiento_salud'
       and revocado_at is null;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Modo búsqueda: la familia avisa que la persona está perdida.
-- Solo la dueña o el dueño, con la pulsera activa y mostrando sus datos.
-- La fecha la pone la BD. Devuelve buscando_desde (null si se apagó).
-- ---------------------------------------------------------------------
create function public.cambiar_modo_busqueda(p_tag_id uuid, p_activo boolean)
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
    update public.sos_profiles s
       set buscando_desde = null
     where s.tag_id = p_tag_id and s.owner_id = auth.uid();
    return null;
  end if;

  update public.sos_profiles s
     set buscando_desde = coalesce(s.buscando_desde, now())
    from public.tags t
   where s.tag_id = p_tag_id
     and t.id = s.tag_id
     and s.owner_id = auth.uid()
     and t.owner_id = auth.uid()
     and t.estado = 'activa'
     and s.publicado
  returning s.buscando_desde into v_desde;

  if v_desde is null then
    raise exception 'no_publicada';
  end if;
  return v_desde;
end;
$$;

comment on function public.cambiar_modo_busqueda(uuid, boolean) is
  'Activa o apaga el modo búsqueda de una pulsera SOS propia (activa y mostrando datos). La fecha la pone el servidor.';

-- ---------------------------------------------------------------------
-- Guardar el perfil completo en una transacción.
-- p_datos: {para, nombre, fecha_nacimiento, grupo_sanguineo, alergias,
--           condiciones_medicas, medicamentos, prevision_salud, notas,
--           como_ayudar: [...], como_ayudar_texto,
--           campos_visibles: [...], publicado}
-- p_contactos: [{nombre, relacion, telefono, visible}] (máx. 5)
-- p_consiento: true si en este envío marcó la autorización.
-- Devuelve el id del perfil.
-- ---------------------------------------------------------------------
create function public.guardar_perfil_sos(
  p_tag_id        uuid,
  p_datos         jsonb,
  p_contactos     jsonb,
  p_consiento     boolean,
  p_version       text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.sos_profiles;
  v_tiene_salud boolean;
  v_publicar boolean := coalesce((p_datos->>'publicado')::boolean, false);
  v_para text := coalesce(p_datos->>'para', 'propia');
  v_ayudar jsonb := coalesce(p_datos->'como_ayudar', '[]'::jsonb);
  v_representante boolean := (v_para <> 'propia');
begin
  if v_uid is null then
    raise exception 'no_autenticado' using errcode = '42501';
  end if;
  if jsonb_typeof(p_contactos) <> 'array' or jsonb_array_length(p_contactos) > 5 then
    raise exception 'contactos_invalidos';
  end if;

  v_tiene_salud := coalesce(nullif(p_datos->>'grupo_sanguineo', ''), nullif(p_datos->>'alergias', ''),
                            nullif(p_datos->>'condiciones_medicas', ''), nullif(p_datos->>'medicamentos', ''),
                            nullif(p_datos->>'prevision_salud', ''), nullif(p_datos->>'notas', ''),
                            nullif(p_datos->>'como_ayudar_texto', '')) is not null
                   or (jsonb_typeof(v_ayudar) = 'array' and jsonb_array_length(v_ayudar) > 0);

  -- 1. Datos básicos (sin salud). RLS exige que la pulsera sea suya y de tipo SOS.
  select * into v_perfil from public.sos_profiles where tag_id = p_tag_id;
  if not found then
    insert into public.sos_profiles (tag_id, owner_id, para, nombre, fecha_nacimiento, campos_visibles)
    values (p_tag_id, v_uid, v_para, p_datos->>'nombre', nullif(p_datos->>'fecha_nacimiento', '')::date, '["nombre"]'::jsonb)
    returning * into v_perfil;
  else
    update public.sos_profiles
       set para = v_para,
           nombre = p_datos->>'nombre',
           fecha_nacimiento = nullif(p_datos->>'fecha_nacimiento', '')::date
     where id = v_perfil.id
    returning * into v_perfil;
    if not found then
      raise exception 'no_encontrado';
    end if;
  end if;

  -- 2. Consentimiento (si lo marcó ahora o cambió quién lo da).
  if p_consiento and (v_perfil.consentimiento_at is null
                      or v_perfil.consentimiento_version is distinct from p_version
                      or v_perfil.consentimiento_representante is distinct from v_representante) then
    perform public.registrar_consentimiento_sos(v_perfil.id, p_version, v_representante);
    select * into v_perfil from public.sos_profiles where id = v_perfil.id;
  end if;

  if v_perfil.consentimiento_at is null and (v_tiene_salud or v_publicar) then
    raise exception 'falta_consentimiento';
  end if;

  -- Si deja de mostrarse, primero se apaga el modo búsqueda (lo hace la
  -- función, porque buscando_desde no se puede escribir directamente).
  if not v_publicar then
    perform public.cambiar_modo_busqueda(p_tag_id, false);
  end if;

  -- 3. Salud, qué se muestra y publicación (las restricciones de la tabla
  --    vuelven a exigir el consentimiento).
  update public.sos_profiles
     set grupo_sanguineo     = nullif(p_datos->>'grupo_sanguineo', ''),
         alergias            = nullif(btrim(p_datos->>'alergias'), ''),
         condiciones_medicas = nullif(btrim(p_datos->>'condiciones_medicas'), ''),
         medicamentos        = nullif(btrim(p_datos->>'medicamentos'), ''),
         prevision_salud     = nullif(btrim(p_datos->>'prevision_salud'), ''),
         notas               = nullif(btrim(p_datos->>'notas'), ''),
         como_ayudar         = v_ayudar,
         como_ayudar_texto   = nullif(btrim(p_datos->>'como_ayudar_texto'), ''),
         campos_visibles     = coalesce(p_datos->'campos_visibles', '["nombre"]'::jsonb),
         publicado           = v_publicar
   where id = v_perfil.id;

  -- 4. Contactos: se reemplazan por la lista enviada, en orden.
  delete from public.sos_contacts where sos_profile_id = v_perfil.id;
  insert into public.sos_contacts (sos_profile_id, owner_id, nombre, relacion, telefono, visible, orden)
  select v_perfil.id, v_uid,
         btrim(c->>'nombre'),
         nullif(btrim(c->>'relacion'), ''),
         c->>'telefono',
         coalesce((c->>'visible')::boolean, true),
         (n - 1)::smallint
    from jsonb_array_elements(p_contactos) with ordinality as x(c, n);

  return v_perfil.id;
end;
$$;

comment on function public.guardar_perfil_sos(uuid, jsonb, jsonb, boolean, text) is
  'Guarda el perfil SOS completo en una transacción. SECURITY INVOKER: aplica RLS y permisos por columna.';

-- ---------------------------------------------------------------------
-- Vista pública: igual que antes, pero devuelve {lista: false} si la
-- pulsera está activa y aún no tiene datos publicados (la página muestra
-- igual los números de emergencia). Nunca la fecha de nacimiento.
-- ---------------------------------------------------------------------
create or replace function public.perfil_publico_sos(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when s.id is null or not s.publicado or s.consentimiento_at is null
      then jsonb_build_object('lista', false)
    else jsonb_strip_nulls(jsonb_build_object(
      'lista',               true,
      'nombre',              case when s.campos_visibles ? 'nombre' then s.nombre end,
      'edad',                case when s.campos_visibles ? 'edad' and s.fecha_nacimiento is not null
                                  then extract(year from age(s.fecha_nacimiento))::int end,
      'grupo_sanguineo',     case when s.campos_visibles ? 'grupo_sanguineo' then s.grupo_sanguineo end,
      'alergias',            case when s.campos_visibles ? 'alergias' then s.alergias end,
      'condiciones_medicas', case when s.campos_visibles ? 'condiciones_medicas' then s.condiciones_medicas end,
      'medicamentos',        case when s.campos_visibles ? 'medicamentos' then s.medicamentos end,
      'prevision_salud',     case when s.campos_visibles ? 'prevision_salud' then s.prevision_salud end,
      'notas',               case when s.campos_visibles ? 'notas' then s.notas end,
      'como_ayudar',         case when s.campos_visibles ? 'como_ayudar' and s.como_ayudar <> '[]'::jsonb
                                  then s.como_ayudar end,
      'como_ayudar_texto',   case when s.campos_visibles ? 'como_ayudar' then s.como_ayudar_texto end,
      'buscando_desde',      s.buscando_desde,
      'contactos', coalesce((
        select jsonb_agg(jsonb_build_object('nombre', c.nombre, 'relacion', c.relacion, 'telefono', c.telefono)
                         order by c.orden, c.created_at)
        from public.sos_contacts c
        where c.sos_profile_id = s.id and c.visible
      ), '[]'::jsonb)
    ))
  end
  from public.tags t
  left join public.sos_profiles s on s.tag_id = t.id
  where t.slug = p_slug
    and t.tipo = 'sos'
    and t.estado = 'activa';   -- pausada o perdida: no muestra datos (devuelve null)
$$;

comment on function public.perfil_publico_sos(text) is
  'Pulsera SOS pública: {lista:false} si aún no hay datos publicados; si no, solo campos_visibles y contactos visibles. Nunca la fecha de nacimiento. Null si no existe o no está activa.';

-- ---------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------
revoke all on function public.registrar_consentimiento_sos(uuid, text, boolean) from public, anon;
revoke all on function public.guardar_perfil_sos(uuid, jsonb, jsonb, boolean, text) from public, anon;
revoke all on function public.cambiar_modo_busqueda(uuid, boolean) from public, anon;
grant execute on function public.registrar_consentimiento_sos(uuid, text, boolean) to authenticated;
grant execute on function public.guardar_perfil_sos(uuid, jsonb, jsonb, boolean, text) to authenticated;
grant execute on function public.cambiar_modo_busqueda(uuid, boolean) to authenticated;
grant execute on function public.perfil_publico_sos(text) to anon, authenticated;

-- La versión vigente del texto de consentimiento (ver /consentimiento).
insert into public.legal_documents (tipo, version, url)
values ('consentimiento_salud', 'borrador-2', '/consentimiento')
on conflict (tipo, version) do nothing;
