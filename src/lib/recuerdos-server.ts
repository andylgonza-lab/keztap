import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CHAT_MAX_BYTES,
  leerChatWhatsApp,
  type AdjuntoAbierto,
  type ElementoAbierto,
  type RecuerdoAbierto,
} from "@/lib/recuerdos";

export const BUCKET_RECUERDOS = "memories";
/** Minutos que duran los enlaces a fotos y audios (alcanza para escuchar un audio largo). */
export const MINUTOS_ENLACE_RECUERDO = 60;

type Fila = {
  id: string;
  tipo: string;
  titulo: string | null;
  storage_path: string | null;
  contenido_texto: string | null;
  mime_type: string | null;
  tamano_bytes: number;
  chat_id: string | null;
};

/**
 * Un recuerdo con sus elementos, listo para mostrar.
 * Se llama solo cuando ya se sabe que quien mira tiene derecho (clave correcta,
 * recuerdo público o dueña con sesión). Los archivos van con enlaces que expiran.
 */
export async function leerRecuerdoAbierto(client: SupabaseClient, memoryId: string): Promise<RecuerdoAbierto | null> {
  const [{ data: mem, error: memErr }, { data: filas, error: filasErr }] = await Promise.all([
    client.from("memories").select("titulo, descripcion, portada_item_id, foto_item_id").eq("id", memoryId).maybeSingle(),
    client
      .from("memory_items")
      .select("id, tipo, titulo, storage_path, contenido_texto, mime_type, tamano_bytes, chat_id")
      .eq("memory_id", memoryId)
      .order("orden")
      .order("created_at")
      .returns<Fila[]>(),
  ]);
  if (memErr || filasErr || !mem) return null;

  const todas = filas ?? [];
  // Los archivos de un chat solo se muestran dentro de su conversación.
  const items = todas.filter((i) => !i.chat_id);
  const deChats = todas.filter((i) => i.chat_id && i.storage_path && i.titulo);
  const storage = client.storage.from(BUCKET_RECUERDOS);

  const conArchivo = [...items.filter((i) => (i.tipo === "imagen" || i.tipo === "audio") && i.storage_path), ...deChats];
  const urlPorRuta = new Map<string, string>();
  // En tandas: un chat puede traer cientos de archivos.
  for (let n = 0; n < conArchivo.length; n += 300) {
    const { data, error } = await storage.createSignedUrls(
      conArchivo.slice(n, n + 300).map((i) => i.storage_path!),
      MINUTOS_ENLACE_RECUERDO * 60,
    );
    if (error || !data) return null;
    for (const s of data) if (!s.error && s.path && s.signedUrl) urlPorRuta.set(s.path, s.signedUrl);
  }

  // Los chats se leen en el servidor y se envían ya convertidos en mensajes.
  const chats = new Map<string, ElementoAbierto>();
  await Promise.all(
    items
      .filter((i) => i.tipo === "chat" && i.storage_path && i.tamano_bytes <= CHAT_MAX_BYTES)
      .map(async (i) => {
        const { data: blob } = await storage.download(i.storage_path!);
        if (!blob) return;
        const chat = leerChatWhatsApp(await blob.text());
        if (!chat) return;
        const adjuntos: Record<string, AdjuntoAbierto> = {};
        for (const a of deChats) {
          const url = a.chat_id === i.id ? urlPorRuta.get(a.storage_path!) : undefined;
          if (url && (a.tipo === "imagen" || a.tipo === "audio")) {
            adjuntos[a.titulo!] = { tipo: a.tipo, url, mime: a.mime_type ?? "" };
          }
        }
        chats.set(i.id, { id: i.id, tipo: "chat", titulo: i.titulo, chat, adjuntos });
      }),
  );

  const elementos: ElementoAbierto[] = items.flatMap((i): ElementoAbierto[] => {
    if (i.tipo === "texto" && i.contenido_texto) return [{ id: i.id, tipo: "texto", titulo: i.titulo, texto: i.contenido_texto }];
    if (i.tipo === "chat") return chats.has(i.id) ? [chats.get(i.id)!] : [];
    const url = i.storage_path ? urlPorRuta.get(i.storage_path) : undefined;
    if (!url) return [];
    if (i.tipo === "imagen") return [{ id: i.id, tipo: "imagen", titulo: i.titulo, url }];
    if (i.tipo === "audio") return [{ id: i.id, tipo: "audio", titulo: i.titulo, url, mime: i.mime_type ?? "audio/mpeg" }];
    return [];
  });

  const esFoto = (id: string | null) => (id && elementos.some((e) => e.id === id && e.tipo === "imagen") ? id : null);
  return {
    titulo: mem.titulo,
    descripcion: mem.descripcion,
    portadaId: esFoto(mem.portada_item_id),
    fotoId: esFoto(mem.foto_item_id),
    elementos,
  };
}

/**
 * Revisa un archivo recién subido sin descargarlo entero: pide solo sus
 * primeros bytes (para saber qué es de verdad) y su tamaño total.
 */
export async function revisarArchivo(
  client: SupabaseClient,
  path: string,
): Promise<{ inicio: Uint8Array; tamano: number } | null> {
  const { data, error } = await client.storage.from(BUCKET_RECUERDOS).createSignedUrl(path, 60);
  if (error || !data) return null;
  const res = await fetch(data.signedUrl, { headers: { Range: "bytes=0-31" }, cache: "no-store" });
  if (!res.ok) return null;
  const inicio = new Uint8Array(await res.arrayBuffer()).slice(0, 32);
  const rango = res.headers.get("content-range"); // "bytes 0-31/123456"
  const total = rango ? Number(rango.split("/")[1]) : Number(res.headers.get("content-length"));
  if (!Number.isFinite(total) || total <= 0) return null;
  return { inicio, tamano: total };
}
