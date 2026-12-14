import type { SocialLink } from "./social";

/** Datos que muestra una tarjeta de presentación (pública o de ejemplo). */
export type CardData = {
  nombre: string;
  cargo?: string | null;
  empresa?: string | null;
  bio?: string | null;
  /** Formato internacional, p. ej. +56912345678 */
  telefono?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  sitioWeb?: string | null;
  redes: SocialLink[];
  avatarUrl?: string | null;
};

export function initials(nombre: string): string {
  const parts = nombre.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]![0] : "";
  return (first + last).toUpperCase();
}
