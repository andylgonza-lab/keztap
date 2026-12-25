import "server-only";

import { notFound } from "next/navigation";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export { adminEstadoLabel, canalLabel, orderEstadoLabel, orderEstados, type OrderEstado } from "@/lib/admin-labels";

/**
 * Exige que la persona con sesión sea administradora.
 * - Sin sesión → a /ingresar (y de vuelta a `next`).
 * - Con sesión pero sin permiso → 404: el panel "no existe" para el resto.
 * La base de datos vuelve a comprobarlo en cada función admin_*.
 */
export async function requireAdmin(next = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(next);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("soy_admin");
  if (error || data !== true) notFound();
  return user;
}

/** Traduce los códigos de error de las funciones admin_* a frases claras. */
export function adminErrorMessage(message: string | undefined): string {
  switch (message) {
    case "no_autorizado":
      return "Tu cuenta no tiene permiso para hacer esto.";
    case "cantidad_invalida":
      return "La cantidad debe ser entre 1 y 100.";
    case "lote_invalido":
      return "Ponle un nombre al lote (máximo 60 caracteres).";
    case "items_invalidos":
      return "Revisa los productos: cada cantidad debe ser entre 1 y 100.";
    case "precio_pendiente":
      return "Uno de los productos todavía no tiene precio. Defínelo antes de registrar la venta.";
    case "tarjeta_no_disponible":
      return "Una de las tarjetas ya tiene dueño o ya está asignada a otra venta.";
    case "tarjeta_no_coincide":
      return "Una de las tarjetas no corresponde a los productos de la venta (o sobran tarjetas).";
    case "tarjeta_no_existe":
      return "Una de las tarjetas no existe. Revisa los enlaces.";
    case "no_existe":
      return "Eso ya no existe. Puede que alguien lo haya borrado antes.";
    case "lote_con_duenos":
      return "Ese lote tiene tarjetas que un cliente ya dejó lista. Bórralas una por una desde la lista.";
    case "es_admin":
      return "No se puede borrar la cuenta de un administrador.";
    default:
      return "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";
  }
}
