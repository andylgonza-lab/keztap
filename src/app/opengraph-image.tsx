import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";
import { themes } from "@/config/design-tokens";

/** La imagen para redes usa la paleta por defecto (B) en fondo oscuro. */
const t = themes.bDark;

export const alt = `${brand.name}: ${brand.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagen para compartir en redes (WhatsApp, Instagram, etc.). Generada con la marca. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: `radial-gradient(circle at 80% 0%, ${t.hd[0]}55, transparent 55%), linear-gradient(135deg, ${t.bg}, ${t.bg2})`,
          color: t.fg,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              background: `linear-gradient(135deg, ${t.hd[0]}, ${t.hd[1]})`,
            }}
          />
          <div style={{ fontSize: 56, fontWeight: 700 }}>{brand.name.toLowerCase()}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>{brand.tagline}</div>
          <div style={{ fontSize: 32, color: t.mut, marginTop: 24 }}>
            Tarjetas, pulseras SOS, conductor y recuerdos con chip NFC y QR · Chile
          </div>
        </div>
      </div>
    ),
    size,
  );
}
