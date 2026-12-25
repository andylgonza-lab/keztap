import type { TagEstado } from "@/lib/tags";

/* Textos del panel de administración (se usan en el servidor y en el navegador). */

/** Nombres de estado para el panel (más precisos que los del cliente). */
export const adminEstadoLabel: Record<TagEstado, string> = {
  inventario: "En bodega",
  vendido: "Vendida",
  activa: "Funcionando",
  suspendida: "En pausa",
  perdida: "Perdida",
};

export const orderEstados = [
  "pendiente",
  "pagada",
  "preparando",
  "enviada",
  "entregada",
  "cancelada",
  "reembolsada",
] as const;
export type OrderEstado = (typeof orderEstados)[number];

export const orderEstadoLabel: Record<OrderEstado, string> = {
  pendiente: "Pago pendiente",
  pagada: "Pagada",
  preparando: "Lista para entregar",
  enviada: "Enviada",
  entregada: "Entregada",
  cancelada: "Cancelada",
  reembolsada: "Reembolsada",
};

/**
 * Pasos de una venta con entrega en mano. "enviada" queda solo para ventas
 * antiguas (no hacemos envíos); "reembolsada" se ve, pero no se elige aquí.
 */
export const flujoVenta = ["pendiente", "pagada", "preparando", "entregada"] as const satisfies readonly OrderEstado[];

/** Estados que se pueden filtrar en la lista de ventas. */
export const estadosFiltro: OrderEstado[] = [...flujoVenta, "cancelada"];

/** El paso que sigue (null si la venta ya terminó o se canceló). */
export function siguienteEstado(e: OrderEstado): OrderEstado | null {
  if (e === "enviada") return "entregada";
  const i = (flujoVenta as readonly OrderEstado[]).indexOf(e);
  return i >= 0 && i < flujoVenta.length - 1 ? flujoVenta[i + 1] : null;
}

/** Texto del botón para avanzar a ese estado. */
export const accionEstado: Partial<Record<OrderEstado, string>> = {
  pagada: "Marcar como pagada",
  preparando: "Marcar lista para entregar",
  entregada: "Marcar como entregada",
};

export const canalLabel: Record<string, string> = {
  web: "Sitio web",
  whatsapp: "WhatsApp",
  presencial: "En persona",
  otro: "Otro",
};

/** Resultado de un borrado desde el panel (botón BorrarBoton). */
export type BorrarState = { error?: string; ok?: string };
