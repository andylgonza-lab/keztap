/**
 * Recuerdos: fotos, audios, textos y chats de WhatsApp.
 *
 * Decisiones (diciembre de 2026):
 * - Sin video por ahora (pesa demasiado para el plan gratis de Supabase).
 * - 100 MB por recuerdo; hasta 50 MB por archivo (límite del plan gratis).
 * - 3 años desde que se deja lista la tarjeta, renovables. Avisamos desde
 *   60 días antes; al vencer, la página deja de verse y los archivos se
 *   guardan 90 días más para renovar o descargar.
 */

export const ESPACIO_BYTES = 100 * 1024 * 1024;
export const ARCHIVO_MAX_BYTES = 50 * 1024 * 1024;
export const CHAT_MAX_BYTES = 2 * 1024 * 1024;
export const TEXTO_MAX = 5000;
export const TITULO_MAX = 120;
export const DIAS_AVISO_PLAZO = 60;
export const DIAS_GRACIA = 90;
/** Mensajes de un chat que se muestran como máximo. */
export const CHAT_MAX_MENSAJES = 3000;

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

export type MensajeChat = { autor: string | null; fecha: string; hora: string; texto: string };
export type Chat = { participantes: string[]; mensajes: MensajeChat[]; recortado: boolean };

// Android: "10/12/23, 14:05 - Ana: Hola"   iPhone: "[10/12/23, 14:05:33] Ana: Hola"
const LINEA =
  /^[‎‏‪-‮]*\[?(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[aApP]\.?\s?[mM]\.?)?)\]?\s*(?:[-–]\s*)?(.*)$/;
const AUTOR = /^([^:\n]{1,60}?):\s([\s\S]*)$/;
const INVISIBLES = /[‎‏‪-‮⁦-⁩]/g;

/** Convierte el .txt exportado de WhatsApp en mensajes. Devuelve null si no parece un chat. */
export function leerChatWhatsApp(texto: string, max = CHAT_MAX_MENSAJES): Chat | null {
  const mensajes: MensajeChat[] = [];
  let recortado = false;
  for (const linea of texto.replace(/\r\n?/g, "\n").split("\n")) {
    const m = LINEA.exec(linea);
    if (m) {
      if (mensajes.length >= max) {
        recortado = true;
        break;
      }
      const resto = m[3]!.replace(INVISIBLES, "");
      const a = AUTOR.exec(resto);
      mensajes.push({
        autor: a ? a[1]!.trim() : null,
        fecha: m[1]!,
        hora: m[2]!.replace(/^(\d{1,2}:\d{2}):\d{2}/, "$1"),
        texto: limpiarMensaje(a ? a[2]! : resto),
      });
    } else if (mensajes.length > 0 && linea.trim() !== "") {
      // Continuación de un mensaje de varias líneas.
      const ultimo = mensajes[mensajes.length - 1]!;
      ultimo.texto = `${ultimo.texto}\n${linea.replace(INVISIBLES, "")}`.slice(0, 4000);
    }
  }
  const conAutor = mensajes.filter((x) => x.autor);
  if (conAutor.length === 0) return null;
  const participantes = [...new Set(conAutor.map((x) => x.autor!))].slice(0, 50);
  return { participantes, mensajes, recortado };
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
  | { id: string; tipo: "chat"; titulo: string | null; chat: Chat }
  | { id: string; tipo: "texto"; titulo: string | null; texto: string };

export type RecuerdoAbierto = {
  titulo: string;
  descripcion: string | null;
  /** Fotos elegidas como portada y como foto principal (ids de elementos tipo imagen). */
  portadaId: string | null;
  fotoId: string | null;
  elementos: ElementoAbierto[];
};

/** Datos ficticios para el ejemplo (clave: 123456). Las fotos son marcadores, no fotos reales. */
export const DEMO_CLAVE_RECUERDO = "123456";
export const demoRecuerdo: RecuerdoAbierto = {
  titulo: "Los recuerdos de la abuela Rosa",
  descripcion: "Su risa, sus recetas y los saludos de cumpleaños. Para que los nietos los tengan siempre a mano.",
  portadaId: "d1",
  fotoId: "d3",
  elementos: [
    { id: "d1", tipo: "imagen", titulo: "Navidad en familia", url: "" },
    { id: "d2", tipo: "imagen", titulo: "El jardín", url: "" },
    { id: "d3", tipo: "imagen", titulo: "Su cumpleaños 80", url: "" },
    { id: "d7", tipo: "imagen", titulo: "Paseo a la playa", url: "" },
    { id: "d8", tipo: "imagen", titulo: "Con sus nietos", url: "" },
    { id: "d9", tipo: "imagen", titulo: "Su casa en Talca", url: "" },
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
        ],
      },
    },
  ],
};
