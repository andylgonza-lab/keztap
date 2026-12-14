-- =====================================================================
-- 0002 · Catálogo de productos y chips (tags)
-- =====================================================================

-- ---------------------------------------------------------------------
-- products: catálogo que se vende. Lectura pública, escritura solo
-- desde el servidor (clave secreta) o el futuro panel de administración.
-- ---------------------------------------------------------------------
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  sku          text not null unique check (sku ~ '^[a-z0-9-]{3,40}$'),
  tipo         public.tag_tipo not null,
  nombre       text not null check (char_length(nombre) between 1 and 120),
  descripcion  text check (char_length(descripcion) <= 2000),
  -- null = precio por definir (no se puede comprar todavía)
  precio_clp   integer check (precio_clp >= 0),
  activo       boolean not null default true,
  orden        smallint not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.products is 'Catálogo. Público: sku, tipo, nombre, descripcion, precio_clp, orden (solo productos activos).';
comment on column public.products.precio_clp is 'Precio en pesos chilenos (entero). Null = por definir.';

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

create policy "Cualquiera ve los productos activos"
  on public.products for select
  to anon, authenticated
  using (activo);

-- ---------------------------------------------------------------------
-- tags: cada chip NFC/QR físico. La URL grabada es /c/[slug].
-- ---------------------------------------------------------------------
create table public.tags (
  id                      uuid primary key default gen_random_uuid(),
  -- Aleatorio y criptográficamente seguro (ver src/lib/slug.ts).
  slug                    text not null unique check (slug ~ '^[A-Za-z0-9]{12,32}$'),
  tipo                    public.tag_tipo not null,
  estado                  public.tag_estado not null default 'inventario',
  owner_id                uuid references auth.users (id) on delete set null,
  -- Hash bcrypt del código que viene impreso en el empaque. Se borra al activar.
  codigo_activacion_hash  text,
  activacion_intentos     smallint not null default 0,
  activacion_bloqueada_hasta timestamptz,
  lote                    text check (char_length(lote) <= 60),
  product_id              uuid references public.products (id) on delete set null,
  activada_at             timestamptz,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),

  constraint tags_estado_con_dueno check (
    estado in ('inventario', 'vendido') or owner_id is not null
  )
);

comment on table public.tags is 'Chips físicos. Nunca se listan públicamente: el acceso público es solo por slug y mediante funciones que devuelven campos explícitos.';
comment on column public.tags.slug is 'Identificador aleatorio de mínimo 12 caracteres. No secuencial, no adivinable.';
comment on column public.tags.owner_id is 'Nulo hasta que un cliente activa el chip.';
comment on column public.tags.codigo_activacion_hash is 'Hash bcrypt. El cliente nunca puede leer esta columna.';

create index tags_owner_idx on public.tags (owner_id);

create trigger tags_updated_at before update on public.tags
  for each row execute function public.set_updated_at();

alter table public.tags enable row level security;

create policy "El dueño ve sus chips"
  on public.tags for select
  to authenticated
  using (owner_id = (select auth.uid()));

-- El dueño solo puede marcar su chip como perdido o reactivarlo.
-- (Qué columnas puede tocar lo limita además el GRANT en la migración 0007.)
create policy "El dueño marca su chip como perdido o activo"
  on public.tags for update
  to authenticated
  using (owner_id = (select auth.uid()) and estado in ('activa', 'perdida'))
  with check (owner_id = (select auth.uid()) and estado in ('activa', 'perdida'));

-- ---------------------------------------------------------------------
-- Activación: el cliente escribe el código impreso en el empaque.
-- Devuelve un estado en vez de lanzar error para que el contador de
-- intentos fallidos sí quede guardado (un error desharía el UPDATE).
-- ---------------------------------------------------------------------
create function public.activar_tag(p_slug text, p_codigo text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_tag public.tags;
begin
  if v_uid is null then
    return 'no_autenticado';
  end if;

  select * into v_tag from public.tags where slug = p_slug for update;

  if not found
     or v_tag.owner_id is not null
     or v_tag.estado not in ('inventario', 'vendido')
     or v_tag.codigo_activacion_hash is null then
    return 'invalido';
  end if;

  if v_tag.activacion_bloqueada_hasta is not null
     and v_tag.activacion_bloqueada_hasta > now() then
    return 'bloqueado';
  end if;

  if not private.secreto_coincide(p_codigo, v_tag.codigo_activacion_hash) then
    -- 5 intentos fallidos → bloqueo de 30 minutos.
    update public.tags
       set activacion_intentos = case when activacion_intentos + 1 >= 5 then 0 else activacion_intentos + 1 end,
           activacion_bloqueada_hasta = case when activacion_intentos + 1 >= 5 then now() + interval '30 minutes' end
     where id = v_tag.id;
    return 'invalido';
  end if;

  update public.tags
     set owner_id = v_uid,
         estado = 'activa',
         activada_at = now(),
         codigo_activacion_hash = null,   -- un solo uso
         activacion_intentos = 0,
         activacion_bloqueada_hasta = null
   where id = v_tag.id;

  return 'ok';
end;
$$;

comment on function public.activar_tag(text, text) is
  'Asigna un chip al usuario autenticado si el código coincide. Respuestas: ok | invalido | bloqueado | no_autenticado. 5 fallos = 30 min de bloqueo.';
