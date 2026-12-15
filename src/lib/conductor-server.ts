import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { docTipos, type DocAbierto, type VehiculoAbierto } from "@/lib/conductor";

/** Minutos que duran los enlaces a los documentos. */
export const MINUTOS_ENLACE = 5;

/**
 * Datos del vehículo y enlaces firmados (que expiran) a sus documentos.
 *
 * Se llama solo cuando ya se sabe que quien mira tiene derecho:
 * - con el cliente de servidor, después de validar la clave;
 * - con el cliente de la persona, cuando es la dueña (RLS lo vuelve a comprobar).
 * Devuelve null si no se pudo leer.
 */
export async function leerVehiculoAbierto(client: SupabaseClient, vehicleId: string): Promise<VehiculoAbierto | null> {
  const [{ data: veh, error: vehErr }, { data: docs, error: docsErr }] = await Promise.all([
    client.from("vehicles").select("patente, marca, modelo, anio, color").eq("id", vehicleId).maybeSingle(),
    client
      .from("vehicle_documents")
      .select("tipo, storage_path, mime_type, fecha_vencimiento")
      .eq("vehicle_id", vehicleId)
      .in("tipo", [...docTipos]),
  ]);
  if (vehErr || docsErr || !veh) return null;

  const filas = (docs ?? []).filter((d) => (docTipos as readonly string[]).includes(d.tipo));
  const urlPorRuta = new Map<string, string>();
  if (filas.length > 0) {
    const { data, error } = await client.storage.from("vehicle-documents").createSignedUrls(
      filas.map((d) => d.storage_path as string),
      MINUTOS_ENLACE * 60,
    );
    if (error || !data) return null;
    for (const s of data) if (!s.error && s.path && s.signedUrl) urlPorRuta.set(s.path, s.signedUrl);
  }

  const documentos: DocAbierto[] = docTipos.flatMap((tipo) => {
    const d = filas.find((f) => f.tipo === tipo);
    const url = d ? urlPorRuta.get(d.storage_path) : undefined;
    if (!d || !url) return [];
    return [{ tipo, url, esPdf: d.mime_type === "application/pdf", vencimiento: d.fecha_vencimiento }];
  });

  return {
    patente: veh.patente,
    marca: veh.marca,
    modelo: veh.modelo,
    anio: veh.anio,
    color: veh.color,
    documentos,
  };
}
