import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { ParticlesBackground } from "@/components/theme/ParticlesBackground";
import { ThemeSync } from "@/components/theme/ThemeSync";
import { brand, siteUrl } from "@/config/brand";
import { isStaticDemo } from "@/config/deploy";
import { themes } from "@/config/design-tokens";
import { organizationJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { themeInitScript } from "@/lib/theme";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themes.bLight.bg },
    { media: "(prefers-color-scheme: dark)", color: themes.bDark.bg },
  ],
  colorScheme: "light dark",
  // Permite usar env(safe-area-inset-*) para no quedar bajo el notch del iPhone.
  viewportFit: "cover",
};

/**
 * Layout raíz: común a TODAS las páginas (incluidas, a futuro, /c/[slug]).
 * - Script inline en <head>: aplica paleta y fondo guardados antes de pintar.
 * - Fondo degradado del tema + partículas NFC detrás del contenido.
 * Header, footer y botones flotantes viven en app/(sitio)/layout.tsx.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: el script cambia data-pal/data-mode antes de que React hidrate.
    <html lang="es-CL" className={sora.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd()) }}
        />
        {/* Degradado de fondo del tema (fijo, detrás de todo) */}
        <div
          className="pointer-events-none fixed inset-0 -z-10 bg-[linear-gradient(135deg,var(--bg),var(--bg2))]"
          aria-hidden="true"
        />
        <ParticlesBackground />
        <ThemeSync />
        <div className="relative z-[1] flex min-h-dvh flex-col">
          <MotionProvider>{children}</MotionProvider>
        </div>
      </body>
    </html>
  );
}
