import type { ReactNode } from "react";
import { FloatingActions } from "./FloatingActions";
import { Footer } from "./Footer";
import { Header } from "./Header";

/**
 * Marco de las páginas públicas del negocio: header, contenido, footer y
 * botones flotantes (WhatsApp y Volver al inicio).
 * Las páginas de clientes (/c/[slug]), el panel y la administración NO lo usan.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main id="contenido" className="flex-1 overflow-x-clip">
        {children}
      </main>
      <Footer />
      <FloatingActions />
    </>
  );
}
