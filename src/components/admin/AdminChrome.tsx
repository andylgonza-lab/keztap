import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { ThemeMenu } from "@/components/theme/ThemeControls";
import { brand } from "@/config/brand";

/**
 * Marco del panel de administración: más ancho que "tu espacio" (tablas),
 * sin botones flotantes (CLAUDE.md §5.5 y §5.6) y sin indexar.
 * El menú (AdminNav) lo muestra cada página DESPUÉS de comprobar el permiso.
 */
export function AdminChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border/60 bg-bg/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl print:hidden">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2"
        >
          Saltar al contenido
        </a>
        <div className="mx-auto flex h-16 w-full max-w-[96rem] items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label={`${brand.name}, ir al inicio del sitio`} className="rounded-lg">
              <Logo gradientId="logo-admin" />
            </Link>
            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold text-text-muted">
              Administración
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/mi-espacio"
              className="hidden rounded-full px-3 py-2 text-sm text-text-muted hover:text-text sm:inline-flex"
            >
              Tu espacio
            </Link>
            <ThemeMenu />
          </div>
        </div>
      </header>
      <main id="contenido" className="flex-1">
        {children}
      </main>
    </>
  );
}
