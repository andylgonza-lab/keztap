import { z } from "zod";
import { normalizePhone } from "./phone";
import { socialNetworks, toSocialUrl, type SocialLink } from "./social";

/** Quita caracteres de control invisibles y espacios sobrantes. */
export function cleanText(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, max);
}

export type CardFormValues = {
  nombre: string;
  cargo: string;
  empresa: string;
  bio: string;
  telefono: string;
  whatsapp: string;
  email: string;
  sitio_web: string;
  publicado: boolean;
  redes: Record<string, string>;
};

export type CardFieldErrors = Partial<Record<string, string>>;

export type CardRow = {
  nombre: string;
  cargo: string | null;
  empresa: string | null;
  bio: string | null;
  telefono: string | null;
  whatsapp: string | null;
  email: string | null;
  sitio_web: string | null;
  redes: SocialLink[];
  publicado: boolean;
};

function toWebsite(value: string): string | null | "invalido" {
  if (!value) return null;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname)) return "invalido";
    url.protocol = "https:";
    const out = url.toString();
    return out.length <= 200 ? out : "invalido";
  } catch {
    return "invalido";
  }
}

const emailSchema = z.email().max(254);

/**
 * Lee y valida el formulario de la tarjeta. Devuelve la fila lista para
 * guardar o los errores por campo, con mensajes en lenguaje simple.
 */
export function parseCardForm(formData: FormData):
  | { ok: true; row: CardRow; values: CardFormValues }
  | { ok: false; errors: CardFieldErrors; values: CardFormValues } {
  const values: CardFormValues = {
    nombre: cleanText(formData.get("nombre"), 80),
    cargo: cleanText(formData.get("cargo"), 80),
    empresa: cleanText(formData.get("empresa"), 80),
    bio: cleanText(formData.get("bio"), 300),
    telefono: cleanText(formData.get("telefono"), 30),
    whatsapp: cleanText(formData.get("whatsapp"), 30),
    email: cleanText(formData.get("email"), 254).toLowerCase(),
    sitio_web: cleanText(formData.get("sitio_web"), 200),
    publicado: formData.get("publicado") === "on",
    redes: Object.fromEntries(socialNetworks.map((n) => [n.id, cleanText(formData.get(`red_${n.id}`), 200)])),
  };

  const errors: CardFieldErrors = {};
  if (!values.nombre) errors.nombre = "Falta tu nombre. Agrégalo para continuar.";

  const telefono = values.telefono ? normalizePhone(values.telefono) : null;
  if (values.telefono && !telefono) errors.telefono = "Ese número no parece correcto. Escríbelo así: 9 1234 5678.";
  const whatsapp = values.whatsapp ? normalizePhone(values.whatsapp) : null;
  if (values.whatsapp && !whatsapp) errors.whatsapp = "Ese número no parece correcto. Escríbelo así: 9 1234 5678.";

  if (values.email && !emailSchema.safeParse(values.email).success) {
    errors.email = "Ese correo no parece correcto. Revísalo.";
  }

  const web = toWebsite(values.sitio_web);
  if (web === "invalido") errors.sitio_web = "Esa dirección no parece correcta. Escríbela así: misitio.cl";

  const redes: SocialLink[] = [];
  for (const n of socialNetworks) {
    const url = toSocialUrl(n.id, values.redes[n.id] ?? "");
    if (url === "invalido") {
      errors[`red_${n.id}`] = `No pudimos entender ese ${n.label}. Escribe solo tu usuario (por ejemplo @tunombre) o pega el enlace.`;
    } else if (url) {
      redes.push({ red: n.id, url });
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors, values };

  return {
    ok: true,
    values,
    row: {
      nombre: values.nombre,
      cargo: values.cargo || null,
      empresa: values.empresa || null,
      bio: values.bio || null,
      telefono,
      whatsapp,
      email: values.email || null,
      sitio_web: web === "invalido" ? null : web,
      redes,
      publicado: values.publicado,
    },
  };
}

/** Revisa que la foto sea realmente JPG, PNG o WebP (mirando sus primeros bytes). */
export function detectImageType(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
}

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
