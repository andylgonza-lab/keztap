import { SiteChrome } from "@/components/layout/SiteChrome";

/**
 * Layout de las páginas públicas del negocio (landing, demos y legales).
 * El grupo "(sitio)" no cambia las URL: solo agrupa las páginas que llevan
 * header, footer y botones flotantes.
 */
export default function SitioLayout({ children }: LayoutProps<"/">) {
  return <SiteChrome>{children}</SiteChrome>;
}
