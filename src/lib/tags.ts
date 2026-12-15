import type { ProductKind } from "@/config/design-tokens";
import { SLUG_PATTERN } from "@/lib/slug";

export type TagEstado = "inventario" | "vendido" | "activa" | "suspendida" | "perdida";

export const tagTipoLabel: Record<ProductKind, string> = {
  presentacion: "Tarjeta de presentación",
  sos: "Pulsera SOS",
  conductor: "Tarjeta de conductor",
  recuerdo: "Recuerdos",
  mascota: "Placa para mascotas",
};

export const tagEstadoLabel: Record<TagEstado, string> = {
  inventario: "Sin dejar lista",
  vendido: "Sin dejar lista",
  activa: "Funcionando",
  suspendida: "En pausa",
  perdida: "Reportada como perdida",
};

/**
 * Saca el identificador de la tarjeta de lo que pegue la persona:
 * el enlace completo (https://keztap.cl/c/AbC123...) o solo las letras.
 */
export function parseSlugInput(input: string): string | null {
  const value = input.trim();
  const fromUrl = value.match(/\/c\/([A-Za-z0-9]{12,32})(?:[/?#]|$)/);
  const slug = fromUrl ? fromUrl[1]! : value;
  return SLUG_PATTERN.test(slug) ? slug : null;
}

/** Código del empaque: sin espacios ni guiones, en mayúsculas. */
export function normalizeActivationCode(input: string): string | null {
  const code = input.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z0-9]{4,32}$/.test(code) ? code : null;
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
