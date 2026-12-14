-- =====================================================================
-- 0008 · Archivos (Supabase Storage)
-- =====================================================================
-- Regla: cada archivo vive en una carpeta con el id de su dueño:
--   <bucket>/<owner_id>/<archivo>
-- Las políticas solo permiten tocar la carpeta propia.
--
--   avatars            PÚBLICO  · fotos de la tarjeta de presentación
--                                 (la tarjeta es pública por naturaleza)
--   vehicle-documents  PRIVADO  · documentos del vehículo
--   memories           PRIVADO  · audios, fotos, chats y videos
--
-- Los buckets privados NUNCA se leen con URL pública: el servidor genera
-- URLs firmadas de corta duración (p. ej. 5 minutos) tras validar el PIN
-- o la visibilidad.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152,
    array['image/jpeg', 'image/png', 'image/webp']),
  ('vehicle-documents', 'vehicle-documents', false, 10485760,
    array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  ('memories', 'memories', false, 104857600,
    array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav',
          'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic',
          'video/mp4', 'video/webm', 'video/quicktime',
          'text/plain', 'application/zip'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Sin política SELECT para anon: nadie puede LISTAR los archivos.
-- (Las fotos de avatars se ven por su URL pública directa.)

create policy "Storage: el dueño ve sus archivos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id in ('avatars', 'vehicle-documents', 'memories')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Storage: el dueño sube a su carpeta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('avatars', 'vehicle-documents', 'memories')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Storage: el dueño reemplaza sus archivos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('avatars', 'vehicle-documents', 'memories')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('avatars', 'vehicle-documents', 'memories')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Storage: el dueño borra sus archivos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('avatars', 'vehicle-documents', 'memories')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
