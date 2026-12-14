import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/env";

/**
 * Cliente con la clave secreta (service role). SALTA el RLS.
 *
 * Usar solo en el servidor y solo para tareas que no pertenecen a un
 * usuario: registrar escaneos, generar URLs firmadas tras validar un PIN,
 * confirmar pagos. Nunca importarlo desde un componente cliente
 * ("server-only" hace fallar el build si alguien lo intenta).
 */
export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error("Falta SUPABASE_SECRET_KEY en las variables de entorno.");
  }
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
