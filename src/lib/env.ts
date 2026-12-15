import { z } from "zod";
import { brand } from "@/config/brand";

/**
 * Variables de entorno públicas (llegan al navegador).
 * Nunca pongas aquí claves secretas.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
});

function parsePublicEnv() {
  return publicSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}

/** true si Supabase está configurado (.env.local completo). */
export function hasSupabaseEnv(): boolean {
  return parsePublicEnv().success;
}

/**
 * Devuelve la configuración de Supabase validada, o lanza un error claro
 * si falta. La landing no la necesita; el login, tu espacio y /c/[slug] sí.
 */
export function getSupabasePublicEnv() {
  const parsed = parsePublicEnv();
  if (!parsed.success) {
    throw new Error("Faltan las variables de Supabase. Copia .env.example a .env.local y complétalas.");
  }
  return {
    url: parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

/** URL pública del sitio, sin "/" al final. */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

/** URL pública de una foto del bucket "avatars". */
export function avatarPublicUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const { url } = getSupabasePublicEnv();
  return `${url}/storage/v1/object/public/avatars/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Dirección base que se graba en los chips y en los códigos QR.
 * Por defecto el dominio de la marca (https://keztap.cl). Para probar
 * antes de tener el dominio, se puede cambiar con NEXT_PUBLIC_CHIP_BASE_URL.
 * Los chips guardan solo el slug: esta base se puede cambiar después,
 * pero los chips ya grabados conservan la dirección con que se grabaron.
 */
export function getChipBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_CHIP_BASE_URL || `https://${brand.domain}`;
  return raw.replace(/\/+$/, "");
}

/** Dirección de un chip. `origen` marca si la visita vino del chip o del QR. */
export function chipUrl(slug: string, origen?: "nfc" | "qr"): string {
  return `${getChipBaseUrl()}/c/${slug}${origen ? `?o=${origen}` : ""}`;
}
