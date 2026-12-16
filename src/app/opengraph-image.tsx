import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";
import { themes } from "@/config/design-tokens";

/** La imagen para redes usa la paleta por defecto (B) en fondo oscuro. */
const t = themes.bDark;
/** Colores del logotipo en la paleta B (--lg1 / --lg2 en globals.css). */
const LOGO = ["#2563EB", "#2FE0A8"] as const;
const INK = "#0A0A0A";

export const alt = `${brand.name}: ${brand.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Imagen para compartir en redes (WhatsApp, Instagram, etc.): el mismo
 * logotipo provisorio del sitio, centrado para que también se vea bien
 * cuando WhatsApp la recorta en cuadrado.
 */
export default async function OpengraphImage() {
  // Sora, la misma letra del sitio (licencia OFL, archivos en src/assets/fonts).
  const [sora400, sora800] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/fonts/sora-latin-400.woff")),
    readFile(join(process.cwd(), "src/assets/fonts/sora-latin-800.woff")),
  ]);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: `radial-gradient(circle at 50% 30%, ${t.hd[0]}55, transparent 60%), linear-gradient(135deg, ${t.bg}, ${t.bg2})`,
          color: t.fg,
          fontFamily: "Sora",
        }}
      >
        <svg width="220" height="220" viewBox="0 0 32 32">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={LOGO[0]} />
              <stop offset="1" stopColor={LOGO[1]} />
            </linearGradient>
          </defs>
          <rect width="32" height="32" rx="9" fill="url(#g)" />
          <circle cx="10" cy="16" r="2.4" fill={INK} />
          <path d="M14 11.5a6.4 6.4 0 0 1 0 9" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M18 8a11 11 0 0 1 0 16" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M22 5a15.5 15.5 0 0 1 0 22" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.55" />
        </svg>
        <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -3, marginTop: 28 }}>{brand.name.toLowerCase()}</div>
        <div style={{ fontSize: 40, color: t.mut, marginTop: 8 }}>{brand.tagline}</div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Sora", data: sora400, weight: 400, style: "normal" },
        { name: "Sora", data: sora800, weight: 800, style: "normal" },
      ],
    },
  );
}
