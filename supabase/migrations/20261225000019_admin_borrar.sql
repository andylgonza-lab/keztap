-- =====================================================================
-- 0019 · Borrar desde el panel de administración
-- =====================================================================
-- Tarjetas, lotes, ventas y cuentas de clientes, sin tener que entrar
-- al SQL Editor. Reglas:
--   * Solo administradores (private.exigir_admin en cada función).
--   * Las funciones devuelven las rutas de los archivos de Storage que
--     hay que borrar; el servidor de la app las borra después con la
--     clave secreta (Postgres no puede borrar archivos de Storage).
--   * Cada borrado queda anotado en private.admin_borrados (quién, qué,
--     cuándo), sin guardar los datos borrados.
--   * No se puede borrar la cuenta de un administrador (ni la propia).
--   * Un lote solo se borra si ninguna de sus tarjetas tiene dueño.
-- =====================================================================

create table private.admin_borrados (
  id         bigint generated always as identity primary key,
  admin_id   uuid,
  que        text not null check (que in ('tarjeta', 'lote', 'venta', 'cliente')),
  detalle    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table private.admin_borrados is
  'Registro de borrados hechos desde el panel: quién, qué y cuándo. No guarda los datos borrados.';

alter table private.admin_borrados enable row level security;
revoke all on private.admin_borrados from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Rutas de archivos de un conjunto de tarjetas, y borrado de sus datos.
-- Uso interno: no se puede llamar desde la app.
-- ---------------------------------------------------------------------
create function private.borrar_tags(p_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rutas jsonb;
begin
  select coalesce(jsonb_agg(r), '[]'::jsonb) into v_rutas
    from (
      select jsonb_build_object('bucket', 'avatars', 'path', c.avatar_path) as r
        from public.card_profiles c
       where c.tag_id = any (p_ids) and c.avatar_path is not null
      union all
      select jsonb_build_object('bucket', 'avatars', 'path', p.foto_path)
        from public.pet_profiles p
       where p.tag_id = any (p_ids) and p.foto_path is not null
      union all
      select jsonb_build_object('bucket', 'vehicle-documents', 'path', d.storage_path)
        from public.vehicle_documents d
        join public.vehicles v on v.id = d.vehicle_id
       where v.tag_id = any (p_ids)
      union all
      select jsonb_build_object('bucket', 'memories', 'path', i.storage_path)
        from public.memory_items i
        join public.memories m on m.id = i.memory_id
       where m.tag_id = any (p_ids) and i.storage_path is not null
    ) x;

  -- Los recuerdos no se borran solos con la tarjeta (tag_id queda nulo):
  -- se borran aquí, con sus elementos.
  update public.memories set portada_item_id = null, foto_item_id = null where tag_id = any (p_ids);
  delete from public.memory_items where memory_id in (select m.id from public.memories m where m.tag_id = any (p_ids));
  delete from public.memories where tag_id = any (p_ids);

  -- El resto (páginas, contactos, vehículo, documentos, visitas) se borra
  -- en cascada; en las ventas la tarjeta queda sin asignar.
  delete from public.tags where id = any (p_ids);

  return v_rutas;
end;
$$;

revoke all on function private.borrar_tags(uuid[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Una tarjeta (con o sin dueño)
-- ---------------------------------------------------------------------
create function public.admin_borrar_tarjeta(p_tag_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tag public.tags;
  v_rutas jsonb;
begin
  perform private.exigir_admin();

  select * into v_tag from public.tags where id = p_tag_id;
  if not found then
    raise exception 'no_existe';
  end if;

  v_rutas := private.borrar_tags(array[p_tag_id]);

  insert into private.admin_borrados (admin_id, que, detalle)
  values (auth.uid(), 'tarjeta', jsonb_build_object(
    'slug', v_tag.slug, 'tipo', v_tag.tipo, 'lote', v_tag.lote, 'tenia_dueno', v_tag.owner_id is not null));

  return jsonb_build_object('rutas', v_rutas);
end;
$$;

-- ---------------------------------------------------------------------
-- Un lote completo (solo si ninguna tarjeta tiene dueño)
-- ---------------------------------------------------------------------
create function public.admin_borrar_lote(p_lote text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
  v_rutas jsonb;
begin
  perform private.exigir_admin();

  if p_lote is null or char_length(p_lote) not between 1 and 60 then
    raise exception 'lote_invalido';
  end if;
  if exists (select 1 from public.tags where lote = p_lote and owner_id is not null) then
    raise exception 'lote_con_duenos';
  end if;

  select coalesce(array_agg(id), '{}') into v_ids from public.tags where lote = p_lote;
  if cardinality(v_ids) = 0 then
    raise exception 'no_existe';
  end if;

  v_rutas := private.borrar_tags(v_ids);

  insert into private.admin_borrados (admin_id, que, detalle)
  values (auth.uid(), 'lote', jsonb_build_object('lote', p_lote, 'tarjetas', cardinality(v_ids)));

  return jsonb_build_object('rutas', v_rutas, 'tarjetas', cardinality(v_ids));
end;
$$;

-- ---------------------------------------------------------------------
-- Una venta: las tarjetas que nadie dejó lista vuelven a bodega; las que
-- ya funcionan siguen funcionando.
-- ---------------------------------------------------------------------
create function public.admin_borrar_venta(p_order_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_numero bigint;
begin
  perform private.exigir_admin();

  select numero into v_numero from public.orders where id = p_order_id;
  if not found then
    raise exception 'no_existe';
  end if;

  update public.tags t
     set estado = 'inventario'
    from public.order_items oi
   where oi.order_id = p_order_id
     and oi.tag_id = t.id
     and t.owner_id is null
     and t.estado = 'vendido';

  delete from public.payments where order_id = p_order_id;
  delete from public.orders where id = p_order_id;  -- sus productos se borran en cascada

  insert into private.admin_borrados (admin_id, que, detalle)
  values (auth.uid(), 'venta', jsonb_build_object('numero', v_numero));

  return 'ok';
end;
$$;

-- ---------------------------------------------------------------------
-- Cuentas de clientes
-- ---------------------------------------------------------------------
create function public.admin_listar_clientes(p_buscar text default null, p_limite integer default 50, p_desde integer default 0)
returns table (
  id uuid, email text, nombre text, creado timestamptz, ultimo_ingreso timestamptz,
  tarjetas bigint, es_admin boolean, total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_buscar text := nullif(btrim(left(coalesce(p_buscar, ''), 80)), '');
begin
  perform private.exigir_admin();

  return query
    select u.id,
           u.email::text,
           coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')::text,
           u.created_at,
           u.last_sign_in_at,
           (select count(*) from public.tags t where t.owner_id = u.id),
           exists (select 1 from public.admins a where a.user_id = u.id),
           count(*) over ()
      from auth.users u
     where v_buscar is null or u.email ilike '%' || v_buscar || '%'
     order by u.created_at desc
     limit least(greatest(coalesce(p_limite, 50), 1), 100)
    offset greatest(coalesce(p_desde, 0), 0);
end;
$$;

-- Borra la cuenta y TODO lo suyo: tarjetas (con sus páginas), recuerdos,
-- vehículos, consentimientos. Sus ventas quedan, sin la cuenta asociada.
-- Los archivos los borra después el servidor (carpeta "<id>/" de cada bucket).
create function public.admin_borrar_cliente(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  perform private.exigir_admin();

  if p_user_id = auth.uid() or exists (select 1 from public.admins where user_id = p_user_id) then
    raise exception 'es_admin';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'no_existe';
  end if;

  select coalesce(array_agg(id), '{}') into v_ids from public.tags where owner_id = p_user_id;
  perform private.borrar_tags(v_ids);

  update public.memories set portada_item_id = null, foto_item_id = null where owner_id = p_user_id;
  delete from public.memory_items where owner_id = p_user_id;
  delete from public.memories where owner_id = p_user_id;

  -- Lo demás que es suyo se borra en cascada con la cuenta.
  delete from auth.users where id = p_user_id;

  insert into private.admin_borrados (admin_id, que, detalle)
  values (auth.uid(), 'cliente', jsonb_build_object('tarjetas', cardinality(v_ids)));

  return jsonb_build_object('tarjetas', cardinality(v_ids));
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos: la app con sesión puede llamarlas; cada una rechaza a quien
-- no sea administrador.
-- ---------------------------------------------------------------------
revoke all on function public.admin_borrar_tarjeta(uuid) from public, anon;
revoke all on function public.admin_borrar_lote(text) from public, anon;
revoke all on function public.admin_borrar_venta(uuid) from public, anon;
revoke all on function public.admin_listar_clientes(text, integer, integer) from public, anon;
revoke all on function public.admin_borrar_cliente(uuid) from public, anon;

grant execute on function public.admin_borrar_tarjeta(uuid) to authenticated;
grant execute on function public.admin_borrar_lote(text) to authenticated;
grant execute on function public.admin_borrar_venta(uuid) to authenticated;
grant execute on function public.admin_listar_clientes(text, integer, integer) to authenticated;
grant execute on function public.admin_borrar_cliente(uuid) to authenticated;
