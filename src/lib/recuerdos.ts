/**
 * Recuerdos: fotos, audios, textos y chats de WhatsApp.
 *
 * Decisiones (diciembre de 2026):
 * - Sin video por ahora (pesa demasiado para el plan gratis de Supabase).
 * - Plan Básico: 100 MB, chats solo texto. Plan Premium: 250 MB, chats
 *   completos (fotos, stickers y notas de voz). Hasta 50 MB por archivo.
 * - 3 años incluidos desde que se deja lista la tarjeta. Después se renueva
 *   año a año por un monto simbólico (RENOVACION_ANUAL). Avisamos desde
 *   60 días antes; al vencer, la página deja de verse y los archivos se
 *   guardan 90 días más para renovar o descargar.
 */

import { assetPath } from "@/config/deploy";

/** Renovación por 1 año, después de los 3 incluidos (CLP). Cubre servidor y almacenamiento. */
export const RENOVACION_ANUAL = 9990;

export const planes = ["basico", "premium"] as const;
export type PlanRecuerdo = (typeof planes)[number];
export const planInfo: Record<PlanRecuerdo, { label: string; espacio: number; chatCompleto: boolean }> = {
  basico: { label: "Plan Básico", espacio: 100 * 1024 * 1024, chatCompleto: false },
  premium: { label: "Plan Premium", espacio: 250 * 1024 * 1024, chatCompleto: true },
};
/** Plan válido o Básico si viene cualquier otra cosa. */
export const leerPlan = (v: unknown): PlanRecuerdo => (v === "premium" ? "premium" : "basico");
export const ARCHIVO_MAX_BYTES = 50 * 1024 * 1024;
/** El .txt del chat (sin sus archivos). */
export const CHAT_MAX_BYTES = 5 * 1024 * 1024;
export const TEXTO_MAX = 5000;
export const TITULO_MAX = 120;
export const DIAS_AVISO_PLAZO = 60;
export const DIAS_GRACIA = 90;
/** Mensajes de un chat que se muestran como máximo. */
export const CHAT_MAX_MENSAJES = 10000;

export const visibilidades = ["privada", "pin", "publica"] as const;
export type Visibilidad = (typeof visibilidades)[number];
export const visibilidadInfo: Record<Visibilidad, { label: string; ayuda: string }> = {
  privada: { label: "Solo yo", ayuda: "Nadie más lo ve, aunque acerque su celular a la tarjeta." },
  pin: { label: "Con clave", ayuda: "Lo ve quien acerque su celular y escriba la clave que tú le des." },
  publica: { label: "Cualquiera con la tarjeta", ayuda: "Lo ve quien acerque su celular a la tarjeta, sin clave." },
};

export type TipoElemento = "imagen" | "audio" | "chat" | "texto";

// ---------------------------------------------------------------------
// Tipo real de los archivos (por sus primeros bytes, no por su nombre)
// ---------------------------------------------------------------------

export type ImagenMime = "image/jpeg" | "image/png" | "image/webp";
export type AudioMime = "audio/mpeg" | "audio/mp4" | "audio/aac" | "audio/ogg" | "audio/webm" | "audio/wav";

export const EXT: Record<ImagenMime | AudioMime | "text/plain", string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/wav": "wav",
  "text/plain": "txt",
};

const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.slice(from, to));

export function detectarImagen(b: Uint8Array): ImagenMime | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && ascii(b, 1, 4) === "PNG") return "image/png";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Audios de celular: notas de voz de WhatsApp (.opus/.ogg), grabadora (.m4a), mp3, wav, webm, aac. */
export function detectarAudio(b: Uint8Array): AudioMime | null {
  if (ascii(b, 0, 3) === "ID3") return "audio/mpeg";
  if (b[0] === 0xff && (b[1]! & 0xf6) === 0xf0) return "audio/aac";
  if (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0) return "audio/mpeg";
  if (ascii(b, 4, 8) === "ftyp" && ["M4A ", "M4B ", "mp42", "isom", "3gp4", "3gp5"].includes(ascii(b, 8, 12))) return "audio/mp4";
  if (ascii(b, 0, 4) === "OggS") return "audio/ogg";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WAVE") return "audio/wav";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "audio/webm";
  return null;
}

// ---------------------------------------------------------------------
// Plazo
// ---------------------------------------------------------------------

export type EstadoPlazo =
  | { estado: "vigente"; dias: number }
  | { estado: "por_vencer"; dias: number }
  /** Venció: la página no se ve, pero los archivos siguen (días que quedan para descargar). */
  | { estado: "vencido"; diasGracia: number };

export function estadoPlazo(venceAt: string | null | undefined, ahora = Date.now()): EstadoPlazo | null {
  if (!venceAt) return null;
  const t = Date.parse(venceAt);
  if (Number.isNaN(t)) return null;
  const dias = Math.ceil((t - ahora) / 86_400_000);
  if (t <= ahora) return { estado: "vencido", diasGracia: Math.max(0, DIAS_GRACIA + dias) };
  if (dias <= DIAS_AVISO_PLAZO) return { estado: "por_vencer", dias };
  return { estado: "vigente", dias };
}

export function estaVencido(venceAt: string | null | undefined, ahora = Date.now()): boolean {
  return estadoPlazo(venceAt, ahora)?.estado === "vencido";
}

const fechaLarga = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long" });
export const formatearFechaHora = (iso: string) => fechaLarga.format(new Date(iso));

/** 34.2 MB, 850 KB. */
export function formatearBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toLocaleString("es-CL", { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(n / 1024)).toLocaleString("es-CL")} KB`;
}

// ---------------------------------------------------------------------
// Chats de WhatsApp ("Exportar chat" → "Sin archivos": un .txt)
// ---------------------------------------------------------------------

/** adjunto: nombre del archivo que WhatsApp menciona en el mensaje (foto, audio, sticker, video…). */
export type MensajeChat = { autor: string | null; fecha: string; hora: string; texto: string; adjunto?: string };
export type Chat = { participantes: string[]; mensajes: MensajeChat[]; recortado: boolean };

// Android: "10/12/23, 14:05 - Ana: Hola"   iPhone: "[10/12/23, 14:05:33] Ana: Hola"
const LINEA =
  /^[‎‏‪-‮]*\[?(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[aApP]\.?\s?[mM]\.?)?)\]?\s*(?:[-–]\s*)?(.*)$/;
const AUTOR = /^([^:\n]{1,60}?):\s([\s\S]*)$/;
const INVISIBLES = /[‎‏‪-‮⁦-⁩]/g;

/** Convierte el .txt exportado de WhatsApp en mensajes. Devuelve null si no parece un chat. */
export function leerChatWhatsApp(texto: string, max = CHAT_MAX_MENSAJES): Chat | null {
  let mensajes: MensajeChat[] = [];
  let recortado = false;
  for (const linea of texto.replace(/\r\n?/g, "\n").split("\n")) {
    const m = LINEA.exec(linea);
    if (m) {
      const resto = m[3]!.replace(INVISIBLES, "");
      const a = AUTOR.exec(resto);
      const { adjunto, texto: cuerpo } = a ? separarAdjunto(a[2]!) : { adjunto: undefined, texto: resto };
      mensajes.push({
        autor: a ? a[1]!.trim() : null,
        fecha: m[1]!,
        hora: m[2]!.replace(/^(\d{1,2}:\d{2}):\d{2}/, "$1"),
        texto: adjunto ? cuerpo.slice(0, 4000) : limpiarMensaje(cuerpo),
        ...(adjunto ? { adjunto } : {}),
      });
    } else if (mensajes.length > 0 && linea.trim() !== "") {
      // Continuación de un mensaje de varias líneas.
      const ultimo = mensajes[mensajes.length - 1]!;
      ultimo.texto = `${ultimo.texto}\n${linea.replace(INVISIBLES, "")}`.slice(0, 4000);
    }
  }
  // Si es muy largo, se guardan los más recientes (el chat se abre por el final, como WhatsApp).
  if (mensajes.length > max) {
    mensajes = mensajes.slice(-max);
    recortado = true;
  }
  const conAutor = mensajes.filter((x) => x.autor);
  if (conAutor.length === 0) return null;
  const participantes = [...new Set(conAutor.map((x) => x.autor!))].slice(0, 50);
  return { participantes, mensajes, recortado };
}

// Android: "IMG-20240312-WA0003.jpg (archivo adjunto)"   iPhone: "<adjunto: 00000012-PHOTO-2024-03-12-09-15-33.jpg>"
const ADJUNTO_ANDROID = /^([^\n/\\]{1,120}?\.[A-Za-z0-9]{2,5})\s+\((?:archivo adjunto|file attached|arquivo anexado|fichier joint)\)\s*/i;
const ADJUNTO_IPHONE = /<(?:adjunto|attached|anexo|anexado|pi[eè]ce jointe):\s*([^>\n/\\]{1,120})>\s*/i;

/** Separa el nombre del archivo adjunto del texto que lo acompaña (si lo hay). */
function separarAdjunto(t: string): { adjunto?: string; texto: string } {
  const s = t.replace(INVISIBLES, "");
  const android = ADJUNTO_ANDROID.exec(s);
  if (android) return { adjunto: android[1]!.trim(), texto: s.slice(android[0].length).trim() };
  const iphone = ADJUNTO_IPHONE.exec(s);
  if (iphone) return { adjunto: iphone[1]!.trim(), texto: s.replace(iphone[0], "").trim() };
  return { texto: s };
}

export type TipoAdjunto = "foto" | "sticker" | "audio" | "video" | "otro";

/** Qué es un archivo del chat, por su nombre (así lo nombra WhatsApp). */
export function tipoAdjunto(nombre: string): TipoAdjunto {
  const ext = nombre.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "webp" && /(^STK-|-STICKER-)/i.test(nombre)) return "sticker";
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) return "foto";
  if (["opus", "ogg", "m4a", "mp3", "aac", "wav"].includes(ext)) return "audio";
  if (["mp4", "3gp", "mov", "m4v", "avi", "mkv"].includes(ext)) return "video";
  return "otro";
}

/** Nombres de los archivos que menciona el chat, en orden y sin repetir. */
export function adjuntosDelChat(chat: Chat): string[] {
  return [...new Set(chat.mensajes.flatMap((m) => (m.adjunto ? [m.adjunto] : [])))];
}

function limpiarMensaje(t: string): string {
  const s = t.replace(INVISIBLES, "").trim();
  if (/^<(Multimedia omitido|Media omitted|Archivo omitido)>$/i.test(s) || (/(omitid[oa]|omitted)$/i.test(s) && s.length < 40)) {
    return "📎 (foto, audio o archivo no incluido)";
  }
  return s.slice(0, 4000);
}

// ---------------------------------------------------------------------
// Lo que se muestra al abrir un recuerdo
// ---------------------------------------------------------------------

export type ElementoAbierto =
  | { id: string; tipo: "imagen"; titulo: string | null; url: string }
  | { id: string; tipo: "audio"; titulo: string | null; url: string; mime: string }
  | { id: string; tipo: "chat"; titulo: string | null; chat: Chat; adjuntos: Record<string, AdjuntoAbierto> }
  | { id: string; tipo: "texto"; titulo: string | null; texto: string };

/** Un archivo guardado de un chat, por su nombre original. url vacía = marcador del ejemplo. */
export type AdjuntoAbierto = { tipo: "imagen" | "audio"; url: string; mime: string };

export type RecuerdoAbierto = {
  titulo: string;
  descripcion: string | null;
  /** Fotos elegidas como portada y como foto principal (ids de elementos tipo imagen). */
  portadaId: string | null;
  fotoId: string | null;
  elementos: ElementoAbierto[];
};

/** Datos ficticios para el ejemplo (clave: 123456). Fotos de uso libre (Unsplash) en /public/ejemplos; los audios son marcadores. */
export const DEMO_CLAVE_RECUERDO = "123456";
export const demoRecuerdo: RecuerdoAbierto = {
  titulo: "Los recuerdos de la abuela Rosa",
  descripcion: "Su risa, sus recetas y los saludos de cumpleaños. Para que los nietos los tengan siempre a mano.",
  portadaId: "d1",
  fotoId: "d3",
  elementos: [
    { id: "d1", tipo: "imagen", titulo: "Navidad en familia", url: assetPath("/ejemplos/recuerdo-navidad.webp") },
    { id: "d2", tipo: "imagen", titulo: "El jardín", url: assetPath("/ejemplos/recuerdo-jardin.webp") },
    { id: "d3", tipo: "imagen", titulo: "Su cumpleaños 80", url: assetPath("/ejemplos/recuerdo-cumpleanos.webp") },
    { id: "d7", tipo: "imagen", titulo: "Paseo a la playa", url: assetPath("/ejemplos/recuerdo-playa.webp") },
    { id: "d8", tipo: "imagen", titulo: "Con sus nietos", url: assetPath("/ejemplos/recuerdo-nietos.webp") },
    { id: "d9", tipo: "imagen", titulo: "Su casa en Talca", url: assetPath("/ejemplos/recuerdo-casa.webp") },
    { id: "d4", tipo: "audio", titulo: "La abuela cantando", url: "", mime: "audio/mpeg" },
    { id: "d10", tipo: "audio", titulo: "Saludo de cumpleaños", url: "", mime: "audio/mpeg" },
    {
      id: "d5",
      tipo: "texto",
      titulo: "Su receta de sopaipillas",
      texto: "Zapallo cocido, harina, una pizca de sal y mucho cariño. Se fríen en aceite bien caliente.",
    },
    {
      id: "d6",
      tipo: "chat",
      titulo: "Chat con la abuela",
      chat: {
        participantes: ["Abuela Rosa", "Camila"],
        recortado: false,
        mensajes: [
          { autor: "Abuela Rosa", fecha: "12/03/24", hora: "09:15", texto: "Buenos días mi niña ☀️ ¿Vienes el domingo?" },
          { autor: "Camila", fecha: "12/03/24", hora: "09:20", texto: "¡Sí abuela! Llevo el pan 🥖" },
          { autor: "Abuela Rosa", fecha: "12/03/24", hora: "09:21", texto: "Te espero con sopaipillas. Te quiero mucho." },
          { autor: "Abuela Rosa", fecha: "12/03/24", hora: "09:22", texto: "Mira cómo quedaron", adjunto: "IMG-20240312-WA0001.jpg" },
          { autor: "Camila", fecha: "12/03/24", hora: "09:25", texto: "", adjunto: "STK-20240312-WA0002.webp" },
          { autor: "Abuela Rosa", fecha: "12/03/24", hora: "09:30", texto: "", adjunto: "PTT-20240312-WA0003.opus" },
          { autor: "Camila", fecha: "12/03/24", hora: "09:31", texto: "", adjunto: "VID-20240312-WA0004.mp4" },
        ],
      },
      adjuntos: {
        "IMG-20240312-WA0001.jpg": { tipo: "imagen", url: assetPath("/ejemplos/recuerdo-chat-sopaipillas.webp"), mime: "image/jpeg" },
        "STK-20240312-WA0002.webp": { tipo: "imagen", url: "", mime: "image/webp" },
        "PTT-20240312-WA0003.opus": { tipo: "audio", url: "", mime: "audio/ogg" },
      },
    },
  ],
};
