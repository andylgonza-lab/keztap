import type { NextRequest } from "next/server";
import { adminEstadoLabel } from "@/lib/admin";
import { chipUrl, hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { tagTipoLabel, type TagEstado } from "@/lib/tags";
import type { ProductKind } from "@/config/design-tokens";

/**
 * Planilla con los enlaces de las tarjetas filtradas (para grabarlas otra vez
 * o imprimir sus QR). NO incluye códigos del empaque (no se pueden leer) ni
 * datos personales de los dueños.
 */
export async function GET(request: NextRequest) {
  if (!hasSupabaseEnv()) return new Response("No disponible", { status: 503 });
  const supabase = await createClient();
  const { data: esAdmin } = await supabase.rpc("soy_admin");
  if (esAdmin !== true) return new Response("No encontrado", { status: 404 });

  const sp = request.nextUrl.searchParams;
  const tipos = ["presentacion", "sos", "mascota", "conductor", "recuerdo"];
  const estados = ["inventario", "vendido", "activa", "suspendida", "perdida"];
  const tipo = tipos.includes(sp.get("tipo") ?? "") ? sp.get("tipo") : null;
  const estado = estados.includes(sp.get("estado") ?? "") ? sp.get("estado") : null;
  const lote = (sp.get("lote") ?? "").slice(0, 60) || null;
  const q = (sp.get("q") ?? "").trim().slice(0, 80) || null;

  const res = await supabase.rpc("admin_listar_tags", { p_tipo: tipo, p_estado: estado, p_lote: lote, p_buscar: q, p_limite: 500, p_desde: 0 });
  const data = res.data as { slug: string; tipo: ProductKind; estado: TagEstado; lote: string | null }[] | null;
  const error = res.error;
  if (error) return new Response("Algo no salió bien de nuestro lado.", { status: 500 });

  const cell = (v: string) => (/[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const header = ["Tipo", "Estado", "Lote", "Enlace para grabar en el chip", "Enlace del código QR"];
  const rows = (data ?? []).map((t) => [tagTipoLabel[t.tipo], adminEstadoLabel[t.estado], t.lote ?? "", chipUrl(t.slug, "nfc"), chipUrl(t.slug, "qr")]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="keztap-tarjetas.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
