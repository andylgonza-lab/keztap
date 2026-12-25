import type { Metadata, Viewport } from "next";
import { UnSoloAudio } from "@/components/ui/UnSoloAudio";
import { Sora } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { brand, siteUrl } from "@/config/brand";
import { isStaticDemo } from "@/config/deploy";
import { themes } from "@/config/design-tokens";
import { organizationJsonLd, serializeJsonLd } from "@/lib/json-ld";
import "./globals.css";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
});

const title = `${brand.name} · Tarjetas y pulseras con chip NFC y QR en Chile`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: `%s · ${brand.name}`,
  },
  description: brand.description,
  applicationName: brand.name,
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: "/",
    siteName: brand.name,
    title,
    description: brand.description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: brand.description,
  },
  // La vitrina de GitHub Pages es una muestra: que los buscadores no la indexen.
  robots: isStaticDemo ? { index: false, follow: false } : { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: themes.bDark.bg,
  colorScheme: "dark",
  // Permite usar env(safe-area-inset-*) para no quedar bajo el notch del iPhone.
  viewportFit: "cover",
};

/**
 * Layout raíz: común a TODAS las páginas (incluidas, a futuro, /c/[slug]).
 * - Tema fijo: paleta B (azul, negro y menta), fondo oscuro y partículas
 *   (atributos en <html>; los colores salen de las variables de globals.css).
 * - Fondo degradado del tema detrás del contenido (las partículas se quitaron por rendimiento en celulares).
 * Header, footer y botones flotantes viven en app/(sitio)/layout.tsx.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-CL" className={sora.variable} data-scroll-behavior="smooth" data-pal="b" data-mode="d">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd()) }}
        />
        {/* Degradado de fondo del tema (fijo, detrás de todo) */}
        <div
          className="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(135deg,var(--bg),var(--bg2))] print:hidden"
          aria-hidden="true"
        />
        <div className="relative z-[1] flex min-h-dvh flex-col">
          <MotionProvider>{children}</MotionProvider>
          <UnSoloAudio />
        </div>
      </body>
    </html>
  );
}
