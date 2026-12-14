import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/env";

/**
 * Cliente SIN sesión (rol "anon") para páginas públicas como /c/[slug].
 * No lee cookies: así la página pública nunca depende de quién la visita,
 * y solo puede usar las funciones públicas con campos explícitos.
 */
export function createPublicClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createSupabaseClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
