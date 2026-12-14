"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "@/lib/env";

/**
 * Cliente de Supabase para el navegador. Usa solo la clave pública:
 * lo que puede leer o escribir lo decide RLS en la base de datos.
 */
export function createClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient(url, publishableKey);
}
