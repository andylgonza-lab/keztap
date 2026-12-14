-- =====================================================================
-- 0006 · Documentos legales y consentimientos (Ley 21.719)
-- =====================================================================
-- Estructura para demostrar QUÉ aceptó cada persona y CUÁNDO:
--   legal_documents: versiones publicadas de términos, privacidad y
--                    consentimiento de datos de salud.
--   consents:        aceptaciones y revocaciones por usuario.
-- =====================================================================

create table public.legal_documents (
  id             uuid primary key default gen_random_uuid(),
  tipo           text not null check (tipo in ('terminos', 'privacidad', 'consentimiento_salud')),
  version        text not null check (version ~ '^[A-Za-z0-9._-]{1,20}$'),
  url            text not null check (char_length(url) <= 300),
  vigente_desde  timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  unique (tipo, version)
);

comment on table public.legal_documents is 'Versiones de los textos legales. Lectura pública.';

alter table public.legal_documents enable row level security;

create policy "Cualquiera ve los documentos legales" on public.legal_documents
  for select to anon, authenticated
  using (true);

create table public.consents (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  tipo          text not null check (tipo in ('terminos', 'privacidad', 'consentimiento_salud')),
  version       text not null check (version ~ '^[A-Za-z0-9._-]{1,20}$'),
  -- La fecha la pone la base de datos (el cliente no puede elegirla; ver 0007).
  aceptado_at   timestamptz not null default now(),
  revocado_at   timestamptz,
  unique (user_id, tipo, version)
);

comment on table public.consents is 'Registro de consentimientos por usuario: qué versión aceptó, cuándo, y si lo revocó.';

create index consents_user_idx on public.consents (user_id);

alter table public.consents enable row level security;

create policy "Usuario: ver sus consentimientos" on public.consents
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Usuario: registrar su consentimiento" on public.consents
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Revocar: la fecha la pone la base de datos (no hay UPDATE directo).
create function public.revocar_consentimiento(p_tipo text)
returns integer
language sql
security definer
set search_path = ''
as $$
  with revocados as (
    update public.consents
       set revocado_at = now()
     where user_id = auth.uid()
       and tipo = p_tipo
       and revocado_at is null
    returning 1
  )
  select count(*)::integer from revocados;
$$;

comment on function public.revocar_consentimiento(text) is
  'Revoca los consentimientos vigentes de un tipo. Para datos de salud usar revocar_consentimiento_sos (además borra los datos).';
