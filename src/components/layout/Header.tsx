"use client";

import { MapPin, Menu, UserRound, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { brand } from "@/config/brand";
import { isStaticDemo } from "@/config/deploy";
import { ThemeControls, ThemeMenu } from "@/components/theme/ThemeControls";
import { ButtonLink } from "@/components/ui/Button";

const nav = [
  { href: "/#productos", label: "Productos" },
  { href: "/#como-funciona", label: "Cómo funciona" },
  { href: "/#privacidad", label: "Privacidad" },
  { href: "/#precios", label: "Precios" },
  { href: "/#faq", label: "Preguntas" },
];

export function Header() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/60 bg-bg/75 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <div className="border-b border-border/60 bg-surface/60">
        <p className="container-page flex h-7 items-center justify-center gap-1.5 text-xs text-text-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Emprendimiento de {brand.ciudad}
            <span className="hidden sm:inline"> · Entrega en mano en {brand.zonaEntrega}</span>
          </span>
        </p>
      </div>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label={`${brand.name}, ir al inicio`} className="rounded-lg">
          <Logo />
        </Link>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="whitespace-nowrap rounded-full px-3 py-2 text-sm text-text-muted transition-colors hover:text-text"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/* Selector de paleta y fondo: compacto en escritorio, panel en pantallas chicas */}
          <ThemeControls variant="compact" className="hidden xl:flex" />
          <ThemeMenu className="xl:hidden" />
          {!isStaticDemo && (
            <Link
              href="/mi-espacio"
              aria-label="Tu espacio"
              title="Tu espacio"
              className="hidden h-11 w-11 place-items-center rounded-full border border-border text-sm font-medium text-text-muted transition-colors hover:text-text lg:grid"
            >
              <UserRound className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
          <span className="hidden sm:contents">
            <ButtonLink href="/demo/tarjeta" variant="secondary" className="whitespace-nowrap">
              Ver ejemplo
            </ButtonLink>
          </span>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-border lg:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav
        id="menu-movil"
        aria-label="Menú móvil"
        className={`border-t border-border bg-bg lg:hidden ${open ? "block" : "hidden"}`}
      >
        <ul className="container-page flex flex-col py-3">
          {[
            ...nav,
            { href: "/demo/tarjeta", label: "Ver ejemplo" },
            ...(isStaticDemo ? [] : [{ href: "/mi-espacio", label: "Tu espacio" }]),
          ].map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-3 text-base text-text-muted hover:bg-surface hover:text-text"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
