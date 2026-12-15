-- =====================================================================
-- 0016 · Recuerdos: chat de WhatsApp completo (con fotos, audios y stickers)
-- =====================================================================
-- El chat exportado "con archivos" trae un .txt y sus fotos, audios y
-- stickers. Cada archivo se guarda como un elemento más del recuerdo, pero
-- colgando de su chat (chat_id): solo se ve dentro de la conversación, no en
-- las pestañas Fotos y Audios. Cuentan para los 100 MB del recuerdo (el
-- control de espacio de la 0015 ya suma todos los elementos).
-- Los videos no se guardan. Se puede correr más de una vez.
-- =====================================================================

alter table public.memory_items
  add column if not exists chat_id uuid references public.memory_items (id) on delete cascade;

create index if not exists memory_items_chat_id_idx on public.memory_items (chat_id);

comment on column public.memory_items.chat_id is
  'Si es un archivo de un chat de WhatsApp: el chat al que pertenece (titulo = nombre original del archivo).';

-- Solo fotos (incluye stickers) y audios pueden ir dentro de un chat.
alter table public.memory_items drop constraint if exists memory_items_adjunto_tipo;
alter table public.memory_items add constraint memory_items_adjunto_tipo
  check (chat_id is null or tipo in ('imagen', 'audio'));

-- El chat debe ser del mismo recuerdo y ser de verdad un chat.
create or replace function private.validar_adjunto_chat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.chat_id is not null and not exists (
    select 1 from public.memory_items c
     where c.id = new.chat_id
       and c.memory_id = new.memory_id
       and c.tipo = 'chat'
       and c.chat_id is null
  ) then
    raise exception 'chat_invalido' using errcode = '22023';
  end if;
  return new;
end;
$$;

drop trigger if exists memory_items_adjunto on public.memory_items;
create trigger memory_items_adjunto before insert or update of chat_id, memory_id on public.memory_items
  for each row execute function private.validar_adjunto_chat();

-- Se elige al crear; después no se puede mover a otro chat (sin grant de update).
grant insert (chat_id) on public.memory_items to authenticated;
grant select (chat_id) on public.memory_items to authenticated;

-- Portada y foto principal: solo fotos sueltas, no las que vienen en un chat.
create or replace function private.validar_fotos_recuerdo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Solo se revisa la columna que cambia: al borrar una foto, la base pone
  -- en null una columna a la vez y la otra todavía apunta a la foto borrada.
  if new.portada_item_id is not null
     and (tg_op = 'INSERT' or new.portada_item_id is distinct from old.portada_item_id)
     and not exists (
    select 1 from public.memory_items i
     where i.id = new.portada_item_id and i.memory_id = new.id and i.tipo = 'imagen' and i.chat_id is null
  ) then
    raise exception 'foto_invalida' using errcode = '22023';
  end if;
  if new.foto_item_id is not null
     and (tg_op = 'INSERT' or new.foto_item_id is distinct from old.foto_item_id)
     and not exists (
    select 1 from public.memory_items i
     where i.id = new.foto_item_id and i.memory_id = new.id and i.tipo = 'imagen' and i.chat_id is null
  ) then
    raise exception 'foto_invalida' using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke all on function private.validar_adjunto_chat() from public, anon, authenticated;
revoke all on function private.validar_fotos_recuerdo() from public, anon, authenticated;
