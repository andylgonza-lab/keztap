/**
 * Tokens de diseño en TypeScript.
 *
 * La fuente de verdad del sitio son las variables CSS de
 * `src/app/globals.css` (cambian según data-pal y data-mode en <html>).
 * Este archivo repite los valores para usarlos donde no hay CSS:
 * imagen para redes sociales (OG), themeColor del navegador, etc.
 * Si cambias un color aquí, cámbialo también allá.
 */

type ThemeTokens = {
  bg: string;
  bg2: string;
  fg: string;
  mut: string;
  cta: string;
  ctafg: string;
  /** Tríos RGB para las partículas. */
  pc1: string;
  pc2: string;
  /** Degradado de cabeceras y tarjeta NFC. */
  hd: [string, string];
};

/** Las 4 combinaciones: paleta A (menta, negro, blanco) / B (azul, negro, menta) × claro / oscuro. */
export const themes = {
  aLight: {
    bg: "#FFFFFF", bg2: "#E6FFF5", fg: "#0A0A0A", mut: "#4B5563",
    cta: "#2FE0A8", ctafg: "#0A0A0A", pc1: "10,10,10", pc2: "16,185,140",
    hd: ["#2FE0A8", "#0A0A0A"],
  },
  aDark: {
    bg: "#0A0A0A", bg2: "#0E211B", fg: "#FFFFFF", mut: "#A9B4B0",
    cta: "#2FE0A8", ctafg: "#0A0A0A", pc1: "255,255,255", pc2: "47,224,168",
    hd: ["#2FE0A8", "#0A0A0A"],
  },
  bLight: {
    bg: "#FFFFFF", bg2: "#E8F0FF", fg: "#0A0A0A", mut: "#4B5563",
    cta: "#2563EB", ctafg: "#FFFFFF", pc1: "37,99,235", pc2: "16,185,140",
    hd: ["#2563EB", "#2FE0A8"],
  },
  bDark: {
    bg: "#05070D", bg2: "#0B1A3D", fg: "#FFFFFF", mut: "#A9B6D6",
    cta: "#2FE0A8", ctafg: "#0A0A0A", pc1: "96,165,250", pc2: "47,224,168",
    hd: ["#2563EB", "#2FE0A8"],
  },
} as const satisfies Record<string, ThemeTokens>;

/** Color propio de cada producto (fijo en las 4 combinaciones). */
export const productColors = {
  presentacion: "#2FE0A8",
  /** El rojo se usa solo en contexto de emergencia. */
  sos: "#EF4444",
  conductor: "#F59E0B",
  recuerdo: "#3B82F6",
  /** Violeta claro: texto ink encima con contraste AA. */
  mascota: "#A78BFA",
} as const;

export type ProductKind = keyof typeof productColors;

/** Texto sobre los colores de producto (contraste AA en los 4). */
export const inkColor = "#0A0A0A";
