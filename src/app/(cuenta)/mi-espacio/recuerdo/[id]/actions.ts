"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { CLAVE_PATTERN } from "@/lib/conductor";
import { rateLimit } from "@/lib/rate-limit";
import {
  ARCHIVO_MAX_BYTES,
  CHAT_MAX_BYTES,
  detectarAudio,
  detectarImagen,
  EXT,
  leerChatWhatsApp,
  leerPlan,
  planInfo,
  TEXTO_MAX,
  TITULO_MAX,
  visibilidades,
  type Visibilidad,
} from "@/lib/recuerdos";
import { BUCKET_RECUERDOS, revisarArchivo } from "@/lib/recuerdos-server";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";
const MUCHOS = "Hiciste muchos cambios seguidos. Espera unos minutos y vuelve a intentar.";
const SIN_ESPACIO = "Ya no queda espacio en este recuerdo. Borra algo o elige archivos más livianos.";
const SOLO_PREMIUM =
  "Tu plan Básico guarda el texto de los chats. Las fotos, stickers y notas de voz del chat son del plan Premium.";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** La tarjeta de recuerdo del usuario y su recuerdo (si ya existe). RLS: solo lo suyo. */
async function cargar(supabase: Supabase, userId: string, tagId: string) {
  const { data: tag } = await supabase.from("tags").select("id, tipo, plan").eq("id", tagId).eq("owner_id", userId).maybeSingle();
  if (!tag || tag.tipo !== "recuerdo") return null;
  const { data: mem } = await supabase.from("memories").select("id, tiene_pin").eq("tag_id", tagId).maybeSingle();
  return {
    memoryId: (mem?.id as string | undefined) ?? null,
    tienePin: mem?.tiene_pin === true,
    plan: leerPlan(tag.plan),
  };
}

function refrescar(tagId: string) {
  revalidatePath("/mi-espacio");
  revalidatePath(`/mi-espacio/recuerdo/${tagId}`);
}

const limpiar = (s: unknown, max: number) =>
  String(s ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, max);

// ---------------------------------------------------------------------
// Datos del recuerdo: título, texto y quién lo ve
// ---------------------------------------------------------------------

export type RecuerdoFormValues = { titulo: string; descripcion: string; visibilidad: Visibilidad };
export type RecuerdoFormState = {
  ok?: boolean;
  message?: string;
  errors?: Partial<Record<"titulo" | "descripcion" | "clave" | "confirmar", string>>;
  values?: RecuerdoFormValues;
};

export async function guardarRecuerdo(prev: RecuerdoFormState, formData: FormData): Promise<RecuerdoFormState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { ...prev, ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`recuerdo:${user.id}`, 30, 10 * 60 * 1000)) return { ...prev, ok: false, message: MUCHOS };

  const visRaw = String(formData.get("visibilidad") ?? "privada");
  const values: RecuerdoFormValues = {
    titulo: limpiar(formData.get("titulo"), TITULO_MAX).replace(/\s+/g, " "),
    descripcion: limpiar(formData.get("descripcion"), 1000),
    visibilidad: (visibilidades as readonly string[]).includes(visRaw) ? (visRaw as Visibilidad) : "privada",
  };
  const clave = String(formData.get("clave") ?? "").trim();
  const confirmar = String(formData.get("confirmar") ?? "").trim();

  const errors: RecuerdoFormState["errors"] = {};
  if (!values.titulo) errors.titulo = "Ponle un nombre a tu recuerdo.";
  if (clave || confirmar) {
    if (!CLAVE_PATTERN.test(clave)) errors.clave = "La clave debe tener entre 6 y 8 números.";
    else if (/^(\d)\1+$/.test(clave) || "0123456789".includes(clave) || "9876543210".includes(clave)) {
      errors.clave = "Esa clave es muy fácil de adivinar. Evita números repetidos o seguidos.";
    } else if (clave !== confirmar) errors.confirmar = "Las dos claves no coinciden.";
  }

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, tagId);
  if (!ctx) return { ok: false, values, message: GENERIC_ERROR };
  if (values.visibilidad === "pin" && !ctx.tienePin && !clave && !errors.clave) {
    errors.clave = "Crea una clave para que puedan abrirlo.";
  }
  if (Object.keys(errors).length > 0) return { ok: false, values, errors, message: "Revisa los campos marcados." };

  // 1. Crear o actualizar (con clave: primero se guarda la clave y después se elige "Con clave").
  let memoryId = ctx.memoryId;
  const visibilidadInicial: Visibilidad = values.visibilidad === "pin" && !ctx.tienePin ? "privada" : values.visibilidad;
  if (!memoryId) {
    const { data, error } = await supabase
      .from("memories")
      .insert({ tag_id: tagId, owner_id: user.id, titulo: values.titulo, descripcion: values.descripcion || null, visibilidad: visibilidadInicial })
      .select("id")
      .single();
    if (error || !data) {
      console.error("[recuerdo] crear", error?.code, error?.message);
      return { ok: false, values, message: GENERIC_ERROR };
    }
    memoryId = data.id as string;
  } else {
    const { error } = await supabase
      .from("memories")
      .update({ titulo: values.titulo, descripcion: values.descripcion || null, visibilidad: visibilidadInicial })
      .eq("id", memoryId);
    if (error) {
      console.error("[recuerdo] guardar", error.code, error.message);
      return { ok: false, values, message: GENERIC_ERROR };
    }
  }

  if (clave) {
    const { error } = await supabase.rpc("establecer_pin_recuerdo", { p_memory_id: memoryId, p_pin: clave });
    if (error) {
      console.error("[recuerdo] clave", error.code);
      return { ok: false, values, message: GENERIC_ERROR };
    }
    if (values.visibilidad === "pin" && visibilidadInicial !== "pin") {
      const { error: visErr } = await supabase.from("memories").update({ visibilidad: "pin" }).eq("id", memoryId);
      if (visErr) return { ok: false, values, message: GENERIC_ERROR };
    }
  }

  refrescar(tagId);
  const quien = {
    privada: "Por ahora solo tú puedes verlo.",
    pin: "Lo verá quien tenga la clave.",
    publica: "Lo verá quien acerque su celular a la tarjeta.",
  }[values.visibilidad];
  return {
    ok: true,
    values,
    message: clave ? `Listo, ya quedó guardado. Anota tu clave: nosotros no podemos verla. ${quien}` : `Listo, ya quedó guardado. ${quien}`,
  };
}

// ---------------------------------------------------------------------
// Elementos
// ---------------------------------------------------------------------

/** id: el elemento recién creado (el chat, para colgarle sus archivos). */
export type Resultado = { ok: boolean; message: string; id?: string };

async function siguienteOrden(supabase: Supabase, memoryId: string) {
  const { data } = await supabase
    .from("memory_items")
    .select("orden")
    .eq("memory_id", memoryId)
    .order("orden", { ascending: false })
    .limit(1)
    .maybeSingle();
  return ((data?.orden as number | undefined) ?? -1) + 1;
}

function mensajeError(error: { code?: string; message?: string } | null): string {
  if (error?.message?.includes("sin_espacio")) return SIN_ESPACIO;
  return GENERIC_ERROR;
}

/**
 * Registra un archivo que el navegador ya subió a la carpeta privada del recuerdo.
 * Se revisa que esté en la carpeta correcta, que sea de verdad lo que dice ser
 * y que no pase los límites. Si algo falla, el archivo se borra.
 */
export async function registrarElemento(input: {
  tagId: string;
  tipo: string;
  path: string;
  titulo?: string | null;
}): Promise<Resultado> {
  const user = await requireUser();
  const supabase = await createClient();
  const storage = supabase.storage.from(BUCKET_RECUERDOS);
  const descartar = async () => {
    if (typeof input.path === "string" && input.path.startsWith(`${user.id}/`)) await storage.remove([input.path]);
  };

  if (!UUID_PATTERN.test(input.tagId) || !["imagen", "audio", "chat"].includes(input.tipo)) {
    await descartar();
    return { ok: false, message: GENERIC_ERROR };
  }
  if (!rateLimit(`recuerdo-archivo:${user.id}`, 200, 10 * 60 * 1000)) {
    await descartar();
    return { ok: false, message: MUCHOS };
  }
  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.memoryId) {
    await descartar();
    return { ok: false, message: "Primero guarda el nombre de tu recuerdo." };
  }

  const ruta = new RegExp(`^${user.id}/${ctx.memoryId}/${input.tipo}-[0-9a-f-]{36}\\.(jpg|png|webp|mp3|m4a|aac|ogg|webm|wav|txt)$`);
  if (!ruta.test(input.path)) {
    await descartar();
    return { ok: false, message: GENERIC_ERROR };
  }

  const info = await revisarArchivo(supabase, input.path);
  if (!info) {
    await descartar();
    return { ok: false, message: GENERIC_ERROR };
  }

  let mime: string | null = null;
  if (input.tipo === "imagen") mime = detectarImagen(info.inicio);
  if (input.tipo === "audio") mime = detectarAudio(info.inicio);
  if (input.tipo === "chat") {
    if (info.tamano <= CHAT_MAX_BYTES) {
      const { data: blob } = await storage.download(input.path);
      const texto = blob ? await blob.text() : "";
      if (leerChatWhatsApp(texto, 50)) mime = "text/plain";
    }
    if (!mime) {
      await descartar();
      return {
        ok: false,
        message: "Ese archivo no parece un chat exportado de WhatsApp. Exporta el chat “Sin archivos” y sube el .txt.",
      };
    }
  }
  const ext = mime ? EXT[mime as keyof typeof EXT] : null;
  if (!mime || !input.path.endsWith(`.${ext}`) || info.tamano > ARCHIVO_MAX_BYTES) {
    await descartar();
    return {
      ok: false,
      message:
        input.tipo === "imagen"
          ? "Usa fotos en JPG, PNG o WebP."
          : "Usa un audio en MP3, M4A, OGG (notas de voz de WhatsApp), WAV o WebM, de hasta 50 MB.",
    };
  }

  const { data: nuevo, error } = await supabase
    .from("memory_items")
    .insert({
      memory_id: ctx.memoryId,
      owner_id: user.id,
      tipo: input.tipo,
      titulo: limpiar(input.titulo, TITULO_MAX) || null,
      storage_path: input.path,
      mime_type: mime,
      tamano_bytes: info.tamano,
      orden: await siguienteOrden(supabase, ctx.memoryId),
    })
    .select("id")
    .single();
  if (error || !nuevo) {
    console.error("[recuerdo] elemento", error?.code, error?.message);
    await descartar();
    return { ok: false, message: mensajeError(error) };
  }

  refrescar(input.tagId);
  return { ok: true, message: "Listo, ya quedó guardado.", id: nuevo.id as string };
}

export async function agregarTexto(input: { tagId: string; titulo: string; texto: string }): Promise<Resultado> {
  const user = await requireUser();
  if (!UUID_PATTERN.test(input.tagId)) return { ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`recuerdo:${user.id}`, 30, 10 * 60 * 1000)) return { ok: false, message: MUCHOS };
  const texto = limpiar(input.texto, TEXTO_MAX + 1);
  if (!texto) return { ok: false, message: "Escribe algo para guardar." };
  if (texto.length > TEXTO_MAX) return { ok: false, message: `Usa como máximo ${TEXTO_MAX.toLocaleString("es-CL")} caracteres.` };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.memoryId) return { ok: false, message: "Primero guarda el nombre de tu recuerdo." };

  const { error } = await supabase.from("memory_items").insert({
    memory_id: ctx.memoryId,
    owner_id: user.id,
    tipo: "texto",
    titulo: limpiar(input.titulo, TITULO_MAX) || null,
    contenido_texto: texto,
    orden: await siguienteOrden(supabase, ctx.memoryId),
  });
  if (error) {
    console.error("[recuerdo] texto", error.code, error.message);
    return { ok: false, message: mensajeError(error) };
  }
  refrescar(input.tagId);
  return { ok: true, message: "Listo, ya quedó guardado." };
}

/** Sube o baja un elemento una posición (vuelve a numerar todos). */
export async function moverElemento(input: { tagId: string; id: string; dir: "arriba" | "abajo" }): Promise<Resultado> {
  const user = await requireUser();
  if (!UUID_PATTERN.test(input.tagId) || !UUID_PATTERN.test(input.id)) return { ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`recuerdo-orden:${user.id}`, 120, 10 * 60 * 1000)) return { ok: false, message: MUCHOS };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.memoryId) return { ok: false, message: GENERIC_ERROR };

  const { data: items } = await supabase
    .from("memory_items")
    .select("id")
    .eq("memory_id", ctx.memoryId)
    .is("chat_id", null)
    .order("orden")
    .order("created_at");
  const ids = (items ?? []).map((i) => i.id as string);
  const i = ids.indexOf(input.id);
  const j = input.dir === "arriba" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return { ok: true, message: "" };
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];

  const results = await Promise.all(ids.map((id, orden) => supabase.from("memory_items").update({ orden }).eq("id", id)));
  if (results.some((r) => r.error)) return { ok: false, message: GENERIC_ERROR };
  refrescar(input.tagId);
  return { ok: true, message: "" };
}

export async function borrarElemento(input: { tagId: string; id: string }): Promise<Resultado> {
  const user = await requireUser();
  if (!UUID_PATTERN.test(input.tagId) || !UUID_PATTERN.test(input.id)) return { ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`recuerdo:${user.id}`, 60, 10 * 60 * 1000)) return { ok: false, message: MUCHOS };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.memoryId) return { ok: false, message: GENERIC_ERROR };

  // Si es un chat, sus archivos se borran con él (on delete cascade): se anotan antes.
  const { data: hijos } = await supabase.from("memory_items").select("storage_path").eq("chat_id", input.id);
  const { data: borrado, error } = await supabase
    .from("memory_items")
    .delete()
    .eq("id", input.id)
    .eq("memory_id", ctx.memoryId)
    .select("storage_path")
    .maybeSingle();
  if (error) {
    console.error("[recuerdo] borrar", error.code);
    return { ok: false, message: GENERIC_ERROR };
  }
  const rutas = [borrado?.storage_path, ...(hijos ?? []).map((h) => h.storage_path)].filter(
    (r): r is string => typeof r === "string" && r.startsWith(`${user.id}/`),
  );
  for (let n = 0; n < rutas.length; n += 500) {
    await supabase.storage.from(BUCKET_RECUERDOS).remove(rutas.slice(n, n + 500));
  }
  refrescar(input.tagId);
  return { ok: true, message: "Listo, se borró." };
}

// ---------------------------------------------------------------------
// Descargar todo
// ---------------------------------------------------------------------

export type Descarga =
  | { ok: true; titulo: string; archivos: { nombre: string; url: string }[]; textos: { nombre: string; contenido: string }[] }
  | { ok: false; message: string };

/** Enlaces (que expiran en 10 minutos) a todos los archivos, para armar el .zip en el navegador. */
export async function prepararDescarga(input: { tagId: string }): Promise<Descarga> {
  const user = await requireUser();
  if (!UUID_PATTERN.test(input.tagId)) return { ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`recuerdo-descarga:${user.id}`, 10, 10 * 60 * 1000)) return { ok: false, message: MUCHOS };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.memoryId) return { ok: false, message: "Todavía no hay nada para descargar." };

  const [{ data: mem }, { data: items }] = await Promise.all([
    supabase.from("memories").select("titulo, descripcion").eq("id", ctx.memoryId).single(),
    supabase
      .from("memory_items")
      .select("id, tipo, titulo, storage_path, contenido_texto, chat_id")
      .eq("memory_id", ctx.memoryId)
      .order("orden")
      .order("created_at"),
  ]);
  const todas = items ?? [];
  const filas = todas.filter((f) => !f.chat_id);
  const conArchivo = todas.filter((f) => f.storage_path);
  const urlPorRuta = new Map<string | null, string>();
  for (let n = 0; n < conArchivo.length; n += 300) {
    const { data: firmadas } = await supabase.storage.from(BUCKET_RECUERDOS).createSignedUrls(
      conArchivo.slice(n, n + 300).map((f) => f.storage_path as string),
      600,
    );
    for (const f of firmadas ?? []) if (!f.error && f.signedUrl) urlPorRuta.set(f.path, f.signedUrl);
  }

  const seguro = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim().slice(0, 60);
  const carpeta = { imagen: "Fotos", audio: "Audios", chat: "Chats", texto: "Textos" } as Record<string, string>;
  const archivos: { nombre: string; url: string }[] = [];
  const textos: { nombre: string; contenido: string }[] = [];
  filas.forEach((f, n) => {
    const num = String(n + 1).padStart(3, "0");
    const base = `${carpeta[f.tipo] ?? "Otros"}/${num}${f.titulo ? ` ${seguro(f.titulo)}` : ""}`;
    const hijos = f.tipo === "chat" ? todas.filter((h) => h.chat_id === f.id) : [];
    if (f.storage_path && hijos.length > 0) {
      // Chat con archivos: una carpeta con el chat y sus archivos con su nombre original, como lo exporta WhatsApp.
      const url = urlPorRuta.get(f.storage_path);
      if (url) archivos.push({ nombre: `${base}/chat.txt`, url });
      for (const h of hijos) {
        const u = h.storage_path ? urlPorRuta.get(h.storage_path) : undefined;
        const nombre = nombreArchivo(h.titulo) || h.storage_path?.split("/").pop();
        if (u && nombre) archivos.push({ nombre: `${base}/${nombre}`, url: u });
      }
    } else if (f.storage_path) {
      const url = urlPorRuta.get(f.storage_path);
      const ext = f.storage_path.split(".").pop();
      if (url) archivos.push({ nombre: `${base}.${ext}`, url });
    } else if (f.contenido_texto) {
      textos.push({ nombre: `${base}.txt`, contenido: f.contenido_texto });
    }
  });
  if (mem?.descripcion) textos.unshift({ nombre: "Descripción.txt", contenido: `${mem.titulo}\n\n${mem.descripcion}` });

  return { ok: true, titulo: seguro(mem?.titulo ?? "Recuerdo") || "Recuerdo", archivos, textos };
}

// ---------------------------------------------------------------------
// Portada y foto principal
// ---------------------------------------------------------------------

/** Elige (o quita, con itemId null) la portada o la foto principal. La base revisa que sea una foto de este recuerdo. */
export async function elegirFoto(input: { tagId: string; itemId: string | null; campo: "portada" | "foto" }): Promise<Resultado> {
  const user = await requireUser();
  if (!UUID_PATTERN.test(input.tagId) || (input.itemId !== null && !UUID_PATTERN.test(input.itemId))) {
    return { ok: false, message: GENERIC_ERROR };
  }
  if (input.campo !== "portada" && input.campo !== "foto") return { ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`recuerdo-orden:${user.id}`, 120, 10 * 60 * 1000)) return { ok: false, message: MUCHOS };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.memoryId) return { ok: false, message: GENERIC_ERROR };

  const columna = input.campo === "portada" ? "portada_item_id" : "foto_item_id";
  const { error } = await supabase
    .from("memories")
    .update({ [columna]: input.itemId })
    .eq("id", ctx.memoryId);
  if (error) {
    console.error("[recuerdo] elegir foto", error.code);
    return { ok: false, message: GENERIC_ERROR };
  }
  refrescar(input.tagId);
  const nombre = input.campo === "portada" ? "la portada" : "la foto principal";
  return { ok: true, message: input.itemId ? `Listo, quedó como ${nombre}.` : `Listo, se quitó ${nombre}.` };
}

// ---------------------------------------------------------------------
// Archivos de un chat de WhatsApp (exportado "con archivos")
// ---------------------------------------------------------------------

/** Nombre original del archivo, sin carpetas ni caracteres raros (así lo menciona el chat). */
function nombreArchivo(s: unknown): string {
  return String(s ?? "")
    .split(/[\\/]/)
    .pop()!
    .replace(/[:*?"<>|\u0000-\u001f]/g, "")
    .trim()
    .slice(0, 120);
}

/** guardadosNombres: los que quedaron guardados (nombre original), para reintentar el resto. */
export type ResultadoAdjuntos = {
  guardados: number;
  guardadosNombres: string[];
  fallidos: number;
  sinEspacio: boolean;
  error?: string;
};

/**
 * Registra una tanda (hasta 25) de fotos, stickers y audios de un chat que el
 * navegador ya subió a la carpeta del chat. Cada uno se revisa igual que un
 * archivo suelto; los que no pasan se borran.
 */
export async function registrarAdjuntos(input: {
  tagId: string;
  chatId: string;
  archivos: { path: string; nombre: string; tipo: string }[];
}): Promise<ResultadoAdjuntos> {
  const user = await requireUser();
  const supabase = await createClient();
  const storage = supabase.storage.from(BUCKET_RECUERDOS);
  const lista = Array.isArray(input.archivos) ? input.archivos.slice(0, 25) : [];
  const propias = lista.map((a) => a?.path).filter((r): r is string => typeof r === "string" && r.startsWith(`${user.id}/`));
  const fallar = async (error: string): Promise<ResultadoAdjuntos> => {
    if (propias.length) await storage.remove(propias);
    return { guardados: 0, guardadosNombres: [], fallidos: lista.length, sinEspacio: false, error };
  };

  if (!UUID_PATTERN.test(input.tagId) || !UUID_PATTERN.test(input.chatId) || lista.length === 0) return fallar(GENERIC_ERROR);
  if (!rateLimit(`recuerdo-adjuntos:${user.id}`, 300, 10 * 60 * 1000)) return fallar(MUCHOS);

  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.memoryId) return fallar(GENERIC_ERROR);
  if (!planInfo[ctx.plan].chatCompleto) return fallar(SOLO_PREMIUM);
  const { data: chat } = await supabase
    .from("memory_items")
    .select("id")
    .eq("id", input.chatId)
    .eq("memory_id", ctx.memoryId)
    .eq("tipo", "chat")
    .is("chat_id", null)
    .maybeSingle();
  if (!chat) return fallar(GENERIC_ERROR);

  const ruta = new RegExp(
    `^${user.id}/${ctx.memoryId}/chat-${input.chatId}/(imagen|audio)-[0-9a-f-]{36}\\.(jpg|png|webp|mp3|m4a|aac|ogg|webm|wav)$`,
  );

  // Revisión en paralelo (solo los primeros bytes de cada archivo).
  const revisados = await Promise.all(
    lista.map(async (a) => {
      const m = typeof a?.path === "string" ? ruta.exec(a.path) : null;
      const nombre = nombreArchivo(a?.nombre);
      if (!m || m[1] !== a.tipo || !nombre) {
        console.error("[recuerdo] adjunto: ruta no válida");
        return null;
      }
      const info = await revisarArchivo(supabase, a.path);
      if (!info || info.tamano > ARCHIVO_MAX_BYTES) {
        console.error("[recuerdo] adjunto: no se pudo revisar", Boolean(info));
        return null;
      }
      const mime = a.tipo === "imagen" ? detectarImagen(info.inicio) : detectarAudio(info.inicio);
      if (!mime || EXT[mime] !== m[2]) {
        console.error("[recuerdo] adjunto: tipo no coincide", mime, m[2]);
        return null;
      }
      return { path: a.path, nombre, tipo: a.tipo, mime, tamano: info.tamano };
    }),
  );

  let guardados = 0;
  const guardadosNombres: string[] = [];
  let sinEspacio = false;
  const descartar: string[] = [];
  for (const [n, r] of revisados.entries()) {
    const original = lista[n]!.path;
    if (!r || sinEspacio) {
      if (typeof original === "string" && original.startsWith(`${user.id}/`)) descartar.push(original);
      continue;
    }
    // Uno a uno: si se llena el espacio, se guarda todo lo que alcanzó a caber.
    const { error } = await supabase.from("memory_items").insert({
      memory_id: ctx.memoryId,
      owner_id: user.id,
      chat_id: input.chatId,
      tipo: r.tipo,
      titulo: r.nombre,
      storage_path: r.path,
      mime_type: r.mime,
      tamano_bytes: r.tamano,
      orden: 0,
    });
    if (error) {
      if (error.message?.includes("sin_espacio")) sinEspacio = true;
      else if (error.message?.includes("requiere_premium")) console.error("[recuerdo] adjunto sin plan premium");
      else console.error("[recuerdo] adjunto", error.code);
      descartar.push(r.path);
    } else {
      guardados++;
      guardadosNombres.push(r.nombre);
    }
  }
  if (descartar.length) await storage.remove(descartar);
  refrescar(input.tagId);
  return { guardados, guardadosNombres, fallidos: lista.length - guardados, sinEspacio };
}
