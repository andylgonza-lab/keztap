-- =====================================================================
-- 0010 · Etapa 3: panel de administración
-- =====================================================================
-- Quién administra: la tabla public.admins. Nadie la puede leer ni
-- escribir desde la app (sin políticas ni permisos): el primer
-- administrador se agrega desde el SQL Editor de Supabase
-- (supabase/dev/hacerme_admin.sql).
--
-- Cómo administra: SOLO mediante funciones admin_* (SECURITY DEFINER)
-- que comprueban, en la base de datos, que quien llama es administrador.
-- Aunque alguien encontrara la ruta /admin o llamara a la API a mano,
-- sin estar en public.admins recibe "no_autorizado".
--
-- Códigos de activación: los genera el servidor de la app, se muestran
-- UNA sola vez al crear el lote y aquí solo se guarda su hash bcrypt.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Administradores
-- ---------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  nota       text check (char_length(nota) <= 200),
  created_at timestamptz not null default now()
);

comment on table public.admins is
  'Personas con acceso al panel /admin. Sin políticas RLS ni permisos: solo se modifica desde el SQL Editor (rol postgres).';

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create function private.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

create function private.exigir_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.es_admin() then
    raise exception 'no_autorizado' using errcode = '42501';
  end if;
end;
$$;

-- La app pregunta "¿esta persona es administradora?" para mostrar o no el panel.
create function public.soy_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.es_admin();
$$;

comment on function public.soy_admin() is 'true si la persona con sesión está en public.admins.';

-- Hash de códigos de activación. bcrypt con coste 8 (más liviano que el
-- de los PIN) para poder crear lotes de hasta 100 dentro del tiempo
-- máximo de una consulta. Los códigos tienen 8 caracteres al azar y el
-- intento de activación se bloquea tras 5 fallos.
create function private.hash_codigo(p_codigo text)
returns text
language sql
volatile
set search_path = ''
as $$
  select extensions.crypt(p_codigo, extensions.gen_salt('bf', 8));
$$;

-- ---------------------------------------------------------------------
-- Pedidos: se registran también ventas hechas por WhatsApp o en persona,
-- donde el correo puede no existir.
-- ---------------------------------------------------------------------
alter table public.orders alter column email drop not null;
alter table public.orders
  add column canal text not null default 'web'
    check (canal in ('web', 'whatsapp', 'presencial', 'otro')),
  add column creado_por uuid references auth.users (id) on delete set null;

comment on column public.orders.canal is 'Por dónde llegó la venta: web (checkout, Etapa 5), whatsapp, presencial u otro.';
comment on column public.orders.creado_por is 'Administrador que registró la venta a mano (nulo si vino del checkout).';

create index tags_lote_idx on public.tags (lote);
create index tags_estado_idx on public.tags (estado);
create index orders_created_idx on public.orders (created_at desc);
create index order_items_tag_idx on public.order_items (tag_id);

-- ---------------------------------------------------------------------
-- Lotes de chips
-- ---------------------------------------------------------------------
create function public.admin_crear_lote(
  p_tipo    public.tag_tipo,
  p_lote    text,
  p_slugs   text[],
  p_codigos text[]
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lote text := btrim(p_lote);
  v_n integer := coalesce(array_length(p_slugs, 1), 0);
  v_producto uuid;
  v_insertados integer;
begin
  perform private.exigir_admin();

  if v_n < 1 or v_n > 100 or v_n <> coalesce(array_length(p_codigos, 1), 0) then
    raise exception 'cantidad_invalida';
  end if;
  if v_lote is null or char_length(v_lote) not between 1 and 60 then
    raise exception 'lote_invalido';
  end if;
  if exists (select 1 from unnest(p_slugs) s where s is null or s !~ '^[A-Za-z0-9]{12,32}$')
     or exists (select 1 from unnest(p_codigos) c where c is null or c !~ '^[A-Z0-9]{6,16}$') then
    raise exception 'datos_invalidos';
  end if;

  select p.id into v_producto
    from public.products p
   where p.tipo = p_tipo
   order by p.activo desc, p.orden
   limit 1;

  insert into public.tags (slug, tipo, estado, codigo_activacion_hash, lote, product_id)
  select u.slug, p_tipo, 'inventario', private.hash_codigo(u.codigo), v_lote, v_producto
    from unnest(p_slugs, p_codigos) as u(slug, codigo);

  get diagnostics v_insertados = row_count;
  return v_insertados;
end;
$$;

comment on function public.admin_crear_lote(public.tag_tipo, text, text[], text[]) is
  'Admin: crea hasta 100 chips en inventario. Recibe slugs y códigos generados por el servidor; guarda solo el hash del código.';

create function public.admin_lotes()
returns table (lote text, tipo public.tag_tipo, cantidad bigint, sin_dejar_lista bigint, funcionando bigint, creado_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.exigir_admin();
  return query
    select t.lote, t.tipo, count(*),
           count(*) filter (where t.estado in ('inventario', 'vendido')),
           count(*) filter (where t.estado = 'activa'),
           min(t.created_at)
      from public.tags t
     group by t.lote, t.tipo
     order by min(t.created_at) desc
     limit 200;
end;
$$;

-- ---------------------------------------------------------------------
-- Inventario
-- ---------------------------------------------------------------------
create function public.admin_listar_tags(
  p_tipo   public.tag_tipo default null,
  p_estado public.tag_estado default null,
  p_lote   text default null,
  p_buscar text default null,
  p_limite integer default 50,
  p_desde  integer default 0
)
returns table (
  id uuid, slug text, tipo public.tag_tipo, estado public.tag_estado, lote text,
  dueno_email text, tiene_codigo boolean, bloqueada boolean,
  activada_at timestamptz, created_at timestamptz, visitas_30d bigint, venta_numero bigint,
  total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_buscar text := nullif(btrim(p_buscar), '');
begin
  perform private.exigir_admin();
  if v_buscar is not null then
    v_buscar := '%' || replace(replace(replace(left(v_buscar, 80), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  return query
    select t.id, t.slug, t.tipo, t.estado, t.lote,
           u.email::text,
           t.codigo_activacion_hash is not null,
           coalesce(t.activacion_bloqueada_hasta > now(), false),
           t.activada_at, t.created_at,
           (select count(*) from public.scan_events s
             where s.tag_id = t.id and s.escaneado_at > now() - interval '30 days'),
           (select o.numero from public.order_items oi join public.orders o on o.id = oi.order_id
             where oi.tag_id = t.id order by o.created_at desc limit 1),
           count(*) over ()
      from public.tags t
      left join auth.users u on u.id = t.owner_id
     where (p_tipo is null or t.tipo = p_tipo)
       and (p_estado is null or t.estado = p_estado)
       and (p_lote is null or t.lote = p_lote)
       and (v_buscar is null or t.slug ilike v_buscar or u.email ilike v_buscar)
     order by t.created_at desc, t.slug
     limit least(greatest(coalesce(p_limite, 50), 1), 500)
    offset greatest(coalesce(p_desde, 0), 0);
end;
$$;

comment on function public.admin_listar_tags(public.tag_tipo, public.tag_estado, text, text, integer, integer) is
  'Admin: inventario con filtros. Nunca devuelve el hash del código, solo si existe.';

-- Cambios de estado permitidos:
--   sin dueño:  inventario ↔ vendido
--   con dueño:  activa / perdida → suspendida (pausa) ; suspendida / perdida → activa
create function public.admin_cambiar_estado_tag(p_tag_id uuid, p_estado public.tag_estado)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tag public.tags;
begin
  perform private.exigir_admin();

  select * into v_tag from public.tags where id = p_tag_id for update;
  if not found then
    return 'no_existe';
  end if;
  if v_tag.estado = p_estado then
    return 'ok';
  end if;

  if v_tag.owner_id is null then
    if p_estado not in ('inventario', 'vendido') then
      return 'no_permitido';
    end if;
  else
    if not (
      (p_estado = 'suspendida' and v_tag.estado in ('activa', 'perdida'))
      or (p_estado = 'activa' and v_tag.estado in ('suspendida', 'perdida'))
    ) then
      return 'no_permitido';
    end if;
  end if;

  update public.tags set estado = p_estado where id = p_tag_id;
  return 'ok';
end;
$$;

-- Código nuevo para un chip que aún no tiene dueño (por ejemplo, si se
-- perdió el empaque). El código anterior deja de servir.
create function public.admin_nuevo_codigo(p_tag_id uuid, p_codigo text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.exigir_admin();
  if p_codigo is null or p_codigo !~ '^[A-Z0-9]{6,16}$' then
    raise exception 'datos_invalidos';
  end if;

  update public.tags
     set codigo_activacion_hash = private.hash_codigo(p_codigo),
         activacion_intentos = 0,
         activacion_bloqueada_hasta = null
   where id = p_tag_id
     and owner_id is null
     and estado in ('inventario', 'vendido');

  return case when found then 'ok' else 'no_permitido' end;
end;
$$;

-- ---------------------------------------------------------------------
-- Resumen
-- ---------------------------------------------------------------------
create function public.admin_resumen()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_inicio_mes timestamptz := date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago';
begin
  perform private.exigir_admin();
  return jsonb_build_object(
    'tags', coalesce((
      select jsonb_agg(jsonb_build_object('tipo', x.tipo, 'estado', x.estado, 'n', x.n))
        from (select t.tipo, t.estado, count(*) as n from public.tags t group by t.tipo, t.estado) x
    ), '[]'::jsonb),
    'ventas_mes', (
      select jsonb_build_object('cantidad', count(*), 'total_clp', coalesce(sum(o.total_clp), 0))
        from public.orders o
       where o.created_at >= v_inicio_mes
         and o.estado not in ('cancelada', 'reembolsada', 'pendiente')
    ),
    'ventas_por_despachar', (
      select count(*) from public.orders o where o.estado in ('pagada', 'preparando')
    ),
    'visitas_30d', (
      select count(*) from public.scan_events s where s.escaneado_at > now() - interval '30 days'
    )
  );
end;
$$;

-- ---------------------------------------------------------------------
-- Ventas registradas a mano
-- ---------------------------------------------------------------------
-- p_cliente: {nombre, email?, telefono?, region?, comuna?, direccion?, notas?}
-- p_items:   [{product_id, cantidad}]  (el precio SIEMPRE sale de products)
-- p_slugs:   chips que se entregan en esta venta (opcional)
create function public.admin_registrar_venta(
  p_cliente  jsonb,
  p_items    jsonb,
  p_envio    integer,
  p_estado   public.order_estado,
  p_canal    text,
  p_slugs    text[] default '{}'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
  v_subtotal integer := 0;
  v_linea record;
  v_tag record;
  v_item uuid;
begin
  perform private.exigir_admin();

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'items_invalidos';
  end if;
  if p_canal not in ('whatsapp', 'presencial', 'otro') then
    raise exception 'datos_invalidos';
  end if;
  if coalesce(array_length(p_slugs, 1), 0) > 100 then
    raise exception 'datos_invalidos';
  end if;

  -- Validar productos y calcular el total con los precios de la base.
  for v_linea in
    select (e->>'product_id')::uuid as product_id, (e->>'cantidad')::integer as cantidad
      from jsonb_array_elements(p_items) e
  loop
    if v_linea.cantidad is null or v_linea.cantidad not between 1 and 100 then
      raise exception 'items_invalidos';
    end if;
    if not exists (select 1 from public.products p where p.id = v_linea.product_id and p.precio_clp is not null) then
      raise exception 'precio_pendiente';
    end if;
    v_subtotal := v_subtotal + v_linea.cantidad *
      (select p.precio_clp from public.products p where p.id = v_linea.product_id);
  end loop;

  insert into public.orders (estado, email, nombre, telefono, region, comuna, direccion, notas_envio,
                             subtotal_clp, envio_clp, canal, creado_por)
  values (p_estado,
          nullif(btrim(p_cliente->>'email'), ''),
          btrim(p_cliente->>'nombre'),
          nullif(btrim(p_cliente->>'telefono'), ''),
          nullif(btrim(p_cliente->>'region'), ''),
          nullif(btrim(p_cliente->>'comuna'), ''),
          nullif(btrim(p_cliente->>'direccion'), ''),
          nullif(btrim(p_cliente->>'notas'), ''),
          v_subtotal, greatest(coalesce(p_envio, 0), 0), p_canal, auth.uid())
  returning * into v_order;

  -- Una fila por unidad, para poder asignar un chip a cada una.
  insert into public.order_items (order_id, product_id, cantidad, precio_unitario_clp)
  select v_order.id, l.product_id, 1, p.precio_clp
    from (select (e->>'product_id')::uuid as product_id, (e->>'cantidad')::integer as cantidad
            from jsonb_array_elements(p_items) e) l
    join public.products p on p.id = l.product_id
    cross join lateral generate_series(1, l.cantidad);

  -- Asignar chips: deben existir, no tener dueño ni otra venta, y coincidir en tipo.
  for v_tag in
    select t.id, t.tipo, t.estado, t.owner_id
      from public.tags t
     where t.slug = any (p_slugs)
       for update
  loop
    if v_tag.owner_id is not null or v_tag.estado not in ('inventario', 'vendido')
       or exists (select 1 from public.order_items oi
                    join public.orders o on o.id = oi.order_id
                   where oi.tag_id = v_tag.id and o.estado not in ('cancelada', 'reembolsada')) then
      raise exception 'tarjeta_no_disponible';
    end if;

    select oi.id into v_item
      from public.order_items oi
      join public.products p on p.id = oi.product_id
     where oi.order_id = v_order.id and oi.tag_id is null and p.tipo = v_tag.tipo
     order by oi.created_at, oi.id
     limit 1;
    if v_item is null then
      raise exception 'tarjeta_no_coincide';
    end if;

    update public.order_items set tag_id = v_tag.id where id = v_item;
    update public.tags set estado = 'vendido' where id = v_tag.id and estado = 'inventario';
  end loop;

  if (select count(*) from public.tags t where t.slug = any (p_slugs))
     <> coalesce(array_length(p_slugs, 1), 0) then
    raise exception 'tarjeta_no_existe';
  end if;

  return jsonb_build_object('id', v_order.id, 'numero', v_order.numero, 'total_clp', v_order.total_clp);
end;
$$;

create function public.admin_listar_ventas(
  p_estado public.order_estado default null,
  p_buscar text default null,
  p_limite integer default 50,
  p_desde  integer default 0
)
returns table (
  id uuid, numero bigint, created_at timestamptz, nombre text, email text, telefono text,
  comuna text, canal text, estado public.order_estado, total_clp integer,
  detalle text, tarjetas text[], total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_buscar text := nullif(btrim(p_buscar), '');
  v_patron text;
begin
  perform private.exigir_admin();
  if v_buscar is not null then
    v_patron := '%' || replace(replace(replace(left(v_buscar, 80), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  return query
    select o.id, o.numero, o.created_at, o.nombre, o.email, o.telefono, o.comuna, o.canal, o.estado,
           o.total_clp,
           (select string_agg(x.n || ' × ' || x.nombre, ', ' order by x.nombre)
              from (select p.nombre, sum(oi.cantidad) as n
                      from public.order_items oi join public.products p on p.id = oi.product_id
                     where oi.order_id = o.id group by p.nombre) x),
           coalesce((select array_agg(t.slug order by t.slug)
                       from public.order_items oi join public.tags t on t.id = oi.tag_id
                      where oi.order_id = o.id), '{}'),
           count(*) over ()
      from public.orders o
     where (p_estado is null or o.estado = p_estado)
       and (v_buscar is null
            or o.numero::text = v_buscar
            or o.nombre ilike v_patron
            or o.email ilike v_patron
            or o.telefono ilike v_patron)
     order by o.created_at desc
     limit least(greatest(coalesce(p_limite, 50), 1), 200)
    offset greatest(coalesce(p_desde, 0), 0);
end;
$$;

-- Al cancelar o reembolsar, los chips asignados que nadie dejó lista
-- vuelven al inventario.
create function public.admin_cambiar_estado_venta(p_order_id uuid, p_estado public.order_estado)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.exigir_admin();

  update public.orders set estado = p_estado where id = p_order_id;
  if not found then
    return 'no_existe';
  end if;

  if p_estado in ('cancelada', 'reembolsada') then
    update public.tags t
       set estado = 'inventario'
      from public.order_items oi
     where oi.order_id = p_order_id
       and oi.tag_id = t.id
       and t.owner_id is null
       and t.estado = 'vendido';
    update public.order_items set tag_id = null
     where order_id = p_order_id
       and tag_id in (select t.id from public.tags t where t.owner_id is null);
  end if;

  return 'ok';
end;
$$;

-- ---------------------------------------------------------------------
-- Permisos: la app (con sesión) puede LLAMAR a estas funciones, pero
-- cada una rechaza a quien no esté en public.admins.
-- ---------------------------------------------------------------------
revoke all on function private.es_admin()          from public, anon, authenticated;
revoke all on function private.exigir_admin()      from public, anon, authenticated;
revoke all on function private.hash_codigo(text)   from public, anon, authenticated;

-- Postgres deja las funciones nuevas ejecutables por PUBLIC (y Supabase
-- además por anon): se quita explícitamente y se da solo a authenticated.
revoke all on function public.soy_admin() from public, anon;
revoke all on function public.admin_crear_lote(public.tag_tipo, text, text[], text[]) from public, anon;
revoke all on function public.admin_lotes() from public, anon;
revoke all on function public.admin_listar_tags(public.tag_tipo, public.tag_estado, text, text, integer, integer) from public, anon;
revoke all on function public.admin_cambiar_estado_tag(uuid, public.tag_estado) from public, anon;
revoke all on function public.admin_nuevo_codigo(uuid, text) from public, anon;
revoke all on function public.admin_resumen() from public, anon;
revoke all on function public.admin_registrar_venta(jsonb, jsonb, integer, public.order_estado, text, text[]) from public, anon;
revoke all on function public.admin_listar_ventas(public.order_estado, text, integer, integer) from public, anon;
revoke all on function public.admin_cambiar_estado_venta(uuid, public.order_estado) from public, anon;

grant execute on function public.soy_admin() to authenticated;
grant execute on function public.admin_crear_lote(public.tag_tipo, text, text[], text[]) to authenticated;
grant execute on function public.admin_lotes() to authenticated;
grant execute on function public.admin_listar_tags(public.tag_tipo, public.tag_estado, text, text, integer, integer) to authenticated;
grant execute on function public.admin_cambiar_estado_tag(uuid, public.tag_estado) to authenticated;
grant execute on function public.admin_nuevo_codigo(uuid, text) to authenticated;
grant execute on function public.admin_resumen() to authenticated;
grant execute on function public.admin_registrar_venta(jsonb, jsonb, integer, public.order_estado, text, text[]) to authenticated;
grant execute on function public.admin_listar_ventas(public.order_estado, text, integer, integer) to authenticated;
grant execute on function public.admin_cambiar_estado_venta(uuid, public.order_estado) to authenticated;
