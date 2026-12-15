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
  preparando: "Preparando",
  enviada: "Enviada",
  entregada: "Entregada",
  cancelada: "Cancelada",
  reembolsada: "Reembolsada",
};

export const canalLabel: Record<string, string> = {
  web: "Sitio web",
  whatsapp: "WhatsApp",
  presencial: "En persona",
  otro: "Otro",
};
