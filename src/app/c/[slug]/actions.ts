"use server";

import type { ClaveState } from "@/components/profile/ClaveGate";
import type { RecuerdoState } from "@/components/profile/RecuerdoGate";
import { CLAVE_PATTERN } from "@/lib/conductor";
import { leerVehiculoAbierto } from "@/lib/conductor-server";
import { hasSupabaseEnv } from "@/lib/env";
import { leerRecuerdoAbierto } from "@/lib/recuerdos-server";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { SLUG_PATTERN } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";

/**
 * Abre los documentos de una tarjeta de conductor con su clave.
 *
 * - Límite de intentos por conexión y por tarjeta (además, la base de datos
 *   bloquea la tarjeta 15 minutos tras 5 claves incorrectas).
 * - La clave se compara con su hash dentro de la base (nunca sale de ahí).
 * - Solo con la clave correcta se leen los datos, y los archivos se
 *   entregan con enlaces firmados que expiran en 5 minutos.
 */
export async function abrirDocumentos(_prev: ClaveState, formData: FormData): Promise<ClaveState> {
  const slug = String(formData.get("slug") ?? "");
  const clave = String(formData.get("clave") ?? "").trim();
  if (!SLUG_PATTERN.test(slug)) return { error: GENERIC_ERROR };
  if (!CLAVE_PATTERN.test(clave)) return { error: "La clave tiene entre 6 y 8 números. Revísala y vuelve a intentar." };

  const ip = await getClientIp();
  if (!rateLimit(`clave-ip:${ip}`, 10, 15 * 60 * 1000) || !rateLimit(`clave-tag:${slug}`, 20, 15 * 60 * 1000)) {
    return { error: "Hubo muchos intentos seguidos. Espera unos minutos y vuelve a intentar." };
  }
  if (!hasSupabaseEnv()) return { error: GENERIC_ERROR };

  try {
    const admin = createAdminClient();
    const { data: r, error } = await admin.rpc("verificar_pin_vehiculo", { p_slug: slug, p_pin: clave });
    if (error) throw new Error(`verificar ${error.code}`);
    const res = r as { ok: boolean; motivo?: string; vehicle_id?: string };

    if (!res.ok) {
      if (res.motivo === "pin_incorrecto") return { error: "Esa clave no es correcta. Revísala y vuelve a intentar." };
      if (res.motivo === "bloqueado") {
        return { error: "Por seguridad, esta tarjeta quedó bloqueada unos minutos después de varios intentos. Prueba en 15 minutos." };
      }
      return { error: "Esta tarjeta todavía no tiene sus documentos listos." };
    }

    const vehiculo = await leerVehiculoAbierto(admin, res.vehicle_id!);
    if (!vehiculo) throw new Error("leer vehículo");
    return { datos: vehiculo };
  } catch (e) {
    console.error("[conductor] abrir", e instanceof Error ? e.message : "error");
    return { error: GENERIC_ERROR };
  }
}

/** Abre un recuerdo con clave. Mismas reglas que la tarjeta de conductor. */
export async function abrirRecuerdo(_prev: RecuerdoState, formData: FormData): Promise<RecuerdoState> {
  const slug = String(formData.get("slug") ?? "");
  const clave = String(formData.get("clave") ?? "").trim();
  if (!SLUG_PATTERN.test(slug)) return { error: GENERIC_ERROR };
  if (!CLAVE_PATTERN.test(clave)) return { error: "La clave tiene entre 6 y 8 números. Revísala y vuelve a intentar." };

  const ip = await getClientIp();
  if (!rateLimit(`clave-ip:${ip}`, 10, 15 * 60 * 1000) || !rateLimit(`clave-tag:${slug}`, 20, 15 * 60 * 1000)) {
    return { error: "Hubo muchos intentos seguidos. Espera unos minutos y vuelve a intentar." };
  }
  if (!hasSupabaseEnv()) return { error: GENERIC_ERROR };

  try {
    const admin = createAdminClient();
    const { data: r, error } = await admin.rpc("verificar_pin_recuerdo", { p_slug: slug, p_pin: clave });
    if (error) throw new Error(`verificar ${error.code}`);
    const res = r as { ok: boolean; motivo?: string; memory_id?: string };

    if (!res.ok) {
      if (res.motivo === "pin_incorrecto") return { error: "Esa clave no es correcta. Revísala y vuelve a intentar." };
      if (res.motivo === "bloqueado") {
        return { error: "Por seguridad, este recuerdo quedó bloqueado unos minutos después de varios intentos. Prueba en 15 minutos." };
      }
      return { error: "Este recuerdo no está disponible." };
    }

    const recuerdo = await leerRecuerdoAbierto(admin, res.memory_id!);
    if (!recuerdo) throw new Error("leer recuerdo");
    return { datos: recuerdo };
  } catch (e) {
    console.error("[recuerdo] abrir", e instanceof Error ? e.message : "error");
    return { error: GENERIC_ERROR };
  }
}
