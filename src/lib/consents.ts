import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { legalVersions } from "@/config/legal";

const REQUIRED = ["terminos", "privacidad"] as const;

/**
 * Registra que la persona aceptó los términos y la política de privacidad
 * vigentes. La fecha la pone la base de datos. Si ya estaba registrado,
 * no hace nada.
 */
export async function recordAccountConsents(supabase: SupabaseClient, userId: string) {
  const rows = REQUIRED.map((tipo) => ({ user_id: userId, tipo, version: legalVersions[tipo] }));
  const { error } = await supabase
    .from("consents")
    .upsert(rows, { onConflict: "user_id,tipo,version", ignoreDuplicates: true });
  if (error) console.error("[consents] no se pudo registrar", error.code);
  return !error;
}

/** true si la persona ya aceptó las versiones vigentes (y no las revocó). */
export async function hasAccountConsents(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("consents")
    .select("tipo, version")
    .eq("user_id", userId)
    .is("revocado_at", null)
    .in("tipo", [...REQUIRED]);
  if (error || !data) return false;
  return REQUIRED.every((tipo) => data.some((r) => r.tipo === tipo && r.version === legalVersions[tipo]));
}
