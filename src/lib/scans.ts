import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

type ScanOrigen = "nfc" | "qr" | "enlace" | "desconocido";

export function parseOrigen(value: unknown): ScanOrigen {
  return value === "nfc" || value === "qr" || value === "enlace" ? value : "desconocido";
}

/**
 * Registra una visita a /c/[slug]. Solo guarda: chip, fecha, origen y la IP
 * como hash (nunca la IP real). Si la misma persona (mismo hash) vuelve en
 * menos de 30 minutos, no se cuenta de nuevo.
 * Nunca lanza errores: si algo falla, la página pública sigue funcionando.
 */
export async function recordScan(slug: string, origen: ScanOrigen, ipHash: string | null) {
  if (!process.env.SUPABASE_SECRET_KEY) return;
  try {
    const admin = createAdminClient();
    const { data: tag } = await admin
      .from("tags")
      .select("id")
      .eq("slug", slug)
      .eq("estado", "activa")
      .maybeSingle();
    if (!tag) return;

    if (ipHash) {
      const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const { data: recent } = await admin
        .from("scan_events")
        .select("id")
        .eq("tag_id", tag.id)
        .eq("ip_hash", ipHash)
        .gte("escaneado_at", since)
        .limit(1);
      if (recent && recent.length > 0) return;
    }

    const { error } = await admin.from("scan_events").insert({ tag_id: tag.id, origen, ip_hash: ipHash });
    if (error) console.error("[scan] insert", error.code);
  } catch (err) {
    console.error("[scan] error", err instanceof Error ? err.message : "desconocido");
  }
}
