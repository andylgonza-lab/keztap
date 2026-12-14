-- =====================================================================
-- 0005 · Escaneos, pedidos y pagos
-- =====================================================================

-- ---------------------------------------------------------------------
-- scan_events: estadística mínima de escaneos.
-- Minimización de datos: solo fecha, chip, origen y un hash de la IP
-- (HMAC-SHA256 con una sal secreta del servidor, SCAN_IP_SALT).
-- No se guarda la IP real, ni el navegador, ni la ubicación.
-- Solo el servidor (service_role) inserta filas.
-- ---------------------------------------------------------------------
create table public.scan_events (
  id            bigint generated always as identity primary key,
  tag_id        uuid not null references public.tags (id) on delete cascade,
  escaneado_at  timestamptz not null default now(),
  origen        public.scan_origen not null default 'desconocido',
  ip_hash       text check (ip_hash ~ '^[0-9a-f]{64}$')
);

comment on table public.scan_events is
  'Escaneos. Sin datos innecesarios: la IP solo como hash. Recomendado: borrar registros de más de 12 meses (purgar_escaneos_antiguos).';
comment on column public.scan_events.ip_hash is 'HMAC-SHA256 de la IP con sal secreta. Sirve para contar visitas únicas y frenar abusos, no para identificar personas.';

create index scan_events_tag_idx on public.scan_events (tag_id, escaneado_at desc);

alter table public.scan_events enable row level security;

create policy "Dueño: ver escaneos de sus chips" on public.scan_events
  for select to authenticated
  using (exists (select 1 from public.tags t
                 where t.id = tag_id and t.owner_id = (select auth.uid())));

-- Retención: se puede programar con pg_cron más adelante.
create function public.purgar_escaneos_antiguos(p_meses integer default 12)
returns integer
language sql
security definer
set search_path = ''
as $$
  with borrados as (
    delete from public.scan_events
     where escaneado_at < now() - make_interval(months => p_meses)
    returning 1
  )
  select count(*)::integer from borrados;
$$;

-- ---------------------------------------------------------------------
-- orders: pedidos. Los crea SOLO el servidor, que toma los precios de
-- la tabla products (nunca confía en el precio que envía el navegador).
-- ---------------------------------------------------------------------
create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  -- Número visible para el cliente. No da acceso a nada por sí solo.
  numero         bigint generated always as identity (start with 1001) unique,
  -- Nulo si compró sin cuenta.
  user_id        uuid references auth.users (id) on delete set null,
  estado         public.order_estado not null default 'pendiente',
  email          text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  nombre         text not null check (char_length(nombre) between 1 and 120),
  telefono       text check (telefono ~ '^\+?[0-9 ]{8,16}$'),
  region         text check (char_length(region) <= 60),
  comuna         text check (char_length(comuna) <= 60),
  direccion      text check (char_length(direccion) <= 200),
  notas_envio    text check (char_length(notas_envio) <= 500),
  subtotal_clp   integer not null check (subtotal_clp >= 0),
  envio_clp      integer not null default 0 check (envio_clp >= 0),
  total_clp      integer generated always as (subtotal_clp + envio_clp) stored,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.orders is 'Pedidos. Escritura solo desde el servidor. El cliente con cuenta puede ver los suyos.';

create index orders_user_idx on public.orders (user_id);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;

create policy "Cliente: ver sus pedidos" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- order_items
-- ---------------------------------------------------------------------
create table public.order_items (
  id                   uuid primary key default gen_random_uuid(),
  order_id             uuid not null references public.orders (id) on delete cascade,
  product_id           uuid not null references public.products (id) on delete restrict,
  cantidad             integer not null check (cantidad between 1 and 100),
  -- Precio congelado al momento de la compra.
  precio_unitario_clp  integer not null check (precio_unitario_clp >= 0),
  -- Personalización (nombre impreso, color, etc.). Máx. ~4 KB.
  personalizacion      jsonb not null default '{}'::jsonb
                       check (jsonb_typeof(personalizacion) = 'object' and pg_column_size(personalizacion) <= 4096),
  -- Chip asignado al preparar el envío.
  tag_id               uuid references public.tags (id) on delete set null,
  created_at           timestamptz not null default now()
);

create index order_items_order_idx on public.order_items (order_id);

alter table public.order_items enable row level security;

create policy "Cliente: ver ítems de sus pedidos" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = (select auth.uid())));

-- ---------------------------------------------------------------------
-- payments: pagos con Flow (Etapa 5). Los escribe solo el servidor
-- tras confirmar con la API de Flow. Nunca se guardan datos de tarjeta.
-- ---------------------------------------------------------------------
create table public.payments (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete restrict,
  proveedor         text not null default 'flow' check (proveedor in ('flow')),
  flow_token        text unique check (char_length(flow_token) <= 200),
  flow_order        bigint unique,
  estado            public.payment_estado not null default 'pendiente',
  monto_clp         integer not null check (monto_clp >= 0),
  medio_pago        text check (char_length(medio_pago) <= 40),
  pagado_at         timestamptz,
  -- Respuesta del proveedor para auditoría (sin datos de tarjeta).
  datos_proveedor   jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on table public.payments is 'Pagos. Escritura solo desde el servidor. El cliente ve estado, monto, medio y fecha de sus pagos.';

create index payments_order_idx on public.payments (order_id);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

alter table public.payments enable row level security;

create policy "Cliente: ver pagos de sus pedidos" on public.payments
  for select to authenticated
  using (exists (select 1 from public.orders o
                 where o.id = order_id and o.user_id = (select auth.uid())));
