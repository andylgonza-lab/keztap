import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { ThemeMenu } from "@/components/theme/ThemeControls";
import { brand } from "@/config/brand";

/**
 * Marco de las páginas de la cuenta (ingresar y tu espacio).
 * Más sobrio que el sitio: sin menú de secciones ni botones flotantes
 * (CLAUDE.md §5.5 y §5.6), pero con el selector de colores.
 */
export function AccountChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/60 bg-bg/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2"
        >
          Saltar al contenido
        </a>
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label={`${brand.name}, ir al inicio del sitio`} className="rounded-lg">
            <Logo gradientId="logo-cuenta" />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm text-text-muted hover:text-text sm:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver al sitio
            </Link>
            <ThemeMenu />
          </div>
        </div>
      </header>
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <footer className="border-t border-border/60 bg-bg/70 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-text-muted">
          <p>
            © {brand.name}
          </p>
          <nav aria-label="Textos legales">
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              <li>
                <Link href="/terminos" className="hover:text-text">
                  Términos
                </Link>
              </li>
              <li>
                <Link href="/privacidad" className="hover:text-text">
                  Privacidad
                </Link>
              </li>
              <li>
                <a href={`mailto:${brand.email}`} className="hover:text-text">
                  {brand.email}
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
    </>
  );
}
