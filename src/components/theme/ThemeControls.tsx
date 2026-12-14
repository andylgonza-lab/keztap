"use client";

import { Moon, Palette as PaletteIcon, Sparkles, Sun, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  modeOptions,
  paletteOptions,
  setMode,
  setPalette,
  setParticles,
  type ThemeState,
} from "@/lib/theme";
import { useTheme } from "./useTheme";

/*
 * Selector de paleta y fondo (CLAUDE.md §5.1).
 *  - variant "full":    botones con texto (footer y panel móvil).
 *  - variant "compact": solo íconos y muestras (header en escritorio).
 * Cada botón usa aria-pressed. Todos leen y escriben el mismo estado global.
 */

const pressedRing = "aria-pressed:border-text aria-pressed:shadow-[0_0_0_1.5px_var(--fg)]";

function Swatch({ background, className = "h-3.5 w-3.5" }: { background: string; className?: string }) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full border border-border ${className}`}
      style={{ background }}
      aria-hidden="true"
    />
  );
}

function Pill({
  pressed,
  onClick,
  children,
  label,
}: {
  pressed: boolean | undefined;
  onClick: () => void;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed ?? false}
      aria-label={label}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-surface px-3.5 text-[13px] font-semibold text-text backdrop-blur transition-[border-color,box-shadow] hover:border-text/50 ${pressedRing}`}
    >
      {children}
    </button>
  );
}

function IconButton({
  pressed,
  onClick,
  label,
  children,
}: {
  pressed: boolean | undefined;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed ?? false}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid h-9 w-9 place-items-center rounded-full border border-transparent text-text-muted transition-[border-color,box-shadow,color] hover:text-text aria-pressed:text-text ${pressedRing}`}
    >
      {children}
    </button>
  );
}

export function ThemeControls({
  variant = "full",
  className = "",
}: {
  variant?: "full" | "compact";
  className?: string;
}) {
  const t = useTheme();

  if (variant === "compact") {
    return (
      <div role="group" aria-label="Apariencia del sitio" className={`flex items-center gap-0.5 ${className}`}>
        {paletteOptions.map((o) => (
          <IconButton
            key={o.value}
            pressed={t ? t.pal === o.value : undefined}
            onClick={() => setPalette(o.value)}
            label={`Paleta ${o.label.toLowerCase()}`}
          >
            <Swatch background={o.swatch} className="h-4 w-4" />
          </IconButton>
        ))}
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        <IconButton pressed={t ? t.mode === "l" : undefined} onClick={() => setMode("l")} label="Fondo claro">
          <Sun className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <IconButton pressed={t ? t.mode === "d" : undefined} onClick={() => setMode("d")} label="Fondo oscuro">
          <Moon className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        <IconButton pressed={t?.fx} onClick={() => setParticles(!t?.fx)} label="Partículas">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </IconButton>
      </div>
    );
  }

  return <FullControls t={t} className={className} />;
}

function FullControls({ t, className = "", stacked = false }: { t: ThemeState | null; className?: string; stacked?: boolean }) {
  const groupClass = stacked ? "flex flex-col gap-2" : "flex flex-wrap gap-2";
  return (
    <div role="group" aria-label="Apariencia del sitio" className={`flex flex-col gap-3 ${className}`}>
      <div role="group" aria-label="Paleta de colores" className={groupClass}>
        {paletteOptions.map((o) => (
          <Pill key={o.value} pressed={t ? t.pal === o.value : undefined} onClick={() => setPalette(o.value)}>
            <Swatch background={o.swatch} />
            {o.label}
          </Pill>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <div role="group" aria-label="Fondo" className="flex gap-2">
          {modeOptions.map((o) => (
            <Pill
              key={o.value}
              pressed={t ? t.mode === o.value : undefined}
              onClick={() => setMode(o.value)}
              label={`Fondo ${o.label.toLowerCase()}`}
            >
              {o.value === "l" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
              {o.label}
            </Pill>
          ))}
        </div>
        <Pill pressed={t?.fx} onClick={() => setParticles(!t?.fx)}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Partículas
        </Pill>
      </div>
    </div>
  );
}

/** Celular y pantallas medianas: ícono de paleta que abre un panel pequeño. */
export function ThemeMenu({ className = "" }: { className?: string }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    // En celular el panel se ancla al header (que es fixed), no al ícono: así nunca se sale de la pantalla.
    <div ref={wrapRef} className={`sm:relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Cambiar colores del sitio"
        onClick={() => setOpen((v) => !v)}
        className="grid h-11 w-11 place-items-center rounded-full border border-border"
      >
        <PaletteIcon className="h-5 w-5" aria-hidden="true" />
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute right-4 top-full z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] sm:right-0 rounded-3xl border border-border bg-bg p-4 shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold">Colores del sitio</p>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              buttonRef.current?.focus();
            }}
            className="grid h-8 w-8 place-items-center rounded-full text-text-muted hover:text-text"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <FullControls t={t} stacked />
      </div>
    </div>
  );
}
