import { z } from "zod";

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
