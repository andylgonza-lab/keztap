/**
 * Tokens de diseño.
 *
 * Fuente de verdad en TypeScript (para usarlos en JS: imágenes OG, SVG, etc.).
 * Los mismos valores están declarados como variables CSS en
 * `src/app/globals.css` dentro de `@theme`, que es la forma en que
 * Tailwind CSS v4 reemplaza al antiguo `tailwind.config`.
 * Si cambias un color aquí, cámbialo también allá.
 */
export const colors = {
  bg: "#0A0F1E",
  surface: "#121A2E",
  border: "#1F2A44",
  text: "#F5F7FB",
  textMuted: "#9AA7C0",
  brandFrom: "#6366F1",
  brandTo: "#22D3EE",
  /** Solo botones de compra y acción principal. */
  cta: "#FF7A45",
  ctaText: "#0A0F1E",
  success: "#22C55E",
  /** Solo contexto de emergencia / SOS. */
  danger: "#EF4444",
} as const;

/** Color propio de cada producto. */
export const productColors = {
  presentacion: "#22D3EE",
  sos: "#EF4444",
  conductor: "#F59E0B",
  recuerdo: "#A78BFA",
} as const;

export type ProductKind = keyof typeof productColors;
