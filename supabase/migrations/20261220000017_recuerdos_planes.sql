-- =====================================================================
-- 0017 · Recuerdos: planes Básico y Premium
-- =====================================================================
-- Básico  · 100 MB · chats de WhatsApp solo con su texto.
-- Premium · 250 MB · chats completos (fotos, stickers y notas de voz).
-- El plan va en la TARJETA (tags.plan): así se puede marcar al venderla,
-- antes de que la persona la deje lista. Solo un administrador lo cambia.
-- Se puede correr más de una vez.
-- =====================================================================

alter table public.tags
  add column if not exists plan text not null default 'basico';

alter table public.tags drop constraint if exists tags_plan_valido;
alter table public.tags add constraint tags_plan_valido check (plan in ('basico', 'premium'));

comment on column public.tags.plan is
  'Plan de Recuerdos: basico (100 MB, chats solo texto) o premium (250 MB, chats completos). Lo cambia solo administración.';

-- El dueño puede ver su plan (RLS: solo sus tarjetas), nunca cambiarlo.
grant select (plan) on public.tags to authenticated;

-- Espacio según el plan de la tarjeta del recuerdo.
create or replace function private.limite_recuerdo(p_memory_id uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select case t.plan when 'premium' then 262144000 else 104857600 end
       from public.memories m
       join public.tags t on t.id = m.tag_id
      where m.id = p_memory_id),
    104857600
  );
$$;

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
  if v_usado + new.tamano_bytes + coalesce(char_length(new.contenido_texto), 0)
     > private.limite_recuerdo(new.memory_id) then
    raise exception 'sin_espacio' using errcode = '53100';
  end if;
  return new;
end;
$$;

-- Los archivos de un chat (fotos, stickers, audios) son del plan Premium.
create or replace function private.validar_adjunto_chat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.chat_id is null then
    return new;
  end if;
  if not exists (
    select 1 from public.memory_items c
     where c.id = new.chat_id
       and c.memory_id = new.memory_id
       and c.tipo = 'chat'
       and c.chat_id is null
  ) then
    raise exception 'chat_invalido' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.memories m
      join public.tags t on t.id = m.tag_id
     where m.id = new.memory_id and t.plan = 'premium'
  ) then
    raise exception 'requiere_premium' using errcode = '42501';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Administración
-- ---------------------------------------------------------------------

-- Cambia el plan de una tarjeta de Recuerdos. Para volver a Básico, lo
-- guardado tiene que caber en 100 MB y no puede tener archivos de chats.
create or replace function public.cambiar_plan_recuerdo(p_tag_id uuid, p_plan text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tipo public.tag_tipo;
  v_usado bigint;
  v_adjuntos integer;
begin
  if not coalesce(public.soy_admin(), false) then
    raise exception 'Solo administración' using errcode = '42501';
  end if;
  if p_plan not in ('basico', 'premium') then
    raise exception 'Plan no válido' using errcode = '22023';
  end if;
  select tipo into v_tipo from public.tags where id = p_tag_id;
  if v_tipo is null or v_tipo <> 'recuerdo' then
    return 'no_es_recuerdo';
  end if;

  if p_plan = 'basico' then
    select coalesce(sum(i.tamano_bytes), 0) + coalesce(sum(coalesce(char_length(i.contenido_texto), 0)), 0),
           count(*) filter (where i.chat_id is not null)
      into v_usado, v_adjuntos
      from public.memory_items i
      join public.memories m on m.id = i.memory_id
     where m.tag_id = p_tag_id;
    if v_usado > 104857600 or v_adjuntos > 0 then
      return 'no_cabe';
    end if;
  end if;

  update public.tags set plan = p_plan where id = p_tag_id;
  return 'ok';
end;
$$;

-- Plan de varias tarjetas a la vez (para la lista de /admin/tarjetas).
create or replace function public.admin_planes(p_ids uuid[])
returns table (id uuid, plan text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not coalesce(public.soy_admin(), false) then
    raise exception 'Solo administración' using errcode = '42501';
  end if;
  return query select t.id, t.plan from public.tags t where t.id = any (p_ids);
end;
$$;

-- Producto para ponerle precio en Supabase (queda inactivo hasta que lo actives).
insert into public.products (sku, tipo, nombre, descripcion, precio_clp, activo, orden) values
  ('recuerdos-premium', 'recuerdo', 'Recuerdos Premium',
   'Recuerdos con 250 MB y chats de WhatsApp completos (fotos, stickers y notas de voz).', null, false, 6)
on conflict (sku) do nothing;

revoke all on function private.limite_recuerdo(uuid) from public, anon, authenticated;
revoke all on function private.controlar_espacio_recuerdo() from public, anon, authenticated;
revoke all on function private.validar_adjunto_chat() from public, anon, authenticated;
revoke all on function public.cambiar_plan_recuerdo(uuid, text) from public, anon;
grant execute on function public.cambiar_plan_recuerdo(uuid, text) to authenticated;
revoke all on function public.admin_planes(uuid[]) from public, anon;
grant execute on function public.admin_planes(uuid[]) to authenticated;
