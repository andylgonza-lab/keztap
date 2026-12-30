"use client";

/* eslint-disable @next/next/no-img-element -- fotos privadas con enlace firmado que expira */
import { ChevronLeft, ChevronRight, ImageIcon, X } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

/** url vacía: marcador del ejemplo. */
export type FotoVisor = { id: string; titulo: string | null; url: string };

/** Visor accesible (diálogo nativo): flechas, deslizar con el dedo y Esc para cerrar. */
export function VisorFotos({
  fotos,
  indice,
  onCambiar,
  onCerrar,
}: {
  fotos: FotoVisor[];
  indice: number;
  /** Ya no cambia nada: el ejemplo trae fotos reales de uso libre. */
  demo?: boolean;
  onCambiar: (i: number) => void;
  onCerrar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const inicioX = useRef<number | null>(null);
  const foto = fotos[indice]!;
  const total = fotos.length;
  const ir = (paso: number) => onCambiar((indice + paso + total) % total);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const html = document.documentElement;
    const antes = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = antes;
    };
  }, []);

  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (total < 2) return;
    if (e.key === "ArrowRight") ir(1);
    if (e.key === "ArrowLeft") ir(-1);
  }
  const onPointerDown = (e: PointerEvent) => {
    inicioX.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (inicioX.current === null || total < 2) return;
    const dx = e.clientX - inicioX.current;
    inicioX.current = null;
    if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1);
  };

  return (
    <dialog
      ref={ref}
      aria-label="Fotos del recuerdo"
      onClose={onCerrar}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-ink p-0 text-white backdrop:bg-ink"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <p className="text-sm" aria-live="polite">
            {indice + 1} de {total}
          </p>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"
          >
            <X className="h-6 w-6" aria-hidden="true" />
            <span className="sr-only">Cerrar</span>
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-2" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
          {!foto.url ? (
            <div className="grid aspect-square w-full max-w-md place-items-center rounded-2xl bg-gradient-to-br from-recuerdo/35 to-surface-2 text-text-muted">
              <span className="flex flex-col items-center gap-1 text-xs">
                <ImageIcon className="h-6 w-6" aria-hidden="true" />
                Foto de ejemplo
              </span>
            </div>
          ) : (
            <img src={foto.url} alt={foto.titulo ?? `Foto ${indice + 1}`} className="max-h-full max-w-full rounded-lg object-contain select-none" draggable={false} />
          )}
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={() => ir(-1)}
                className="absolute left-2 grid h-11 w-11 place-items-center rounded-full bg-ink/60 hover:bg-ink/80"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                <span className="sr-only">Foto anterior</span>
              </button>
              <button
                type="button"
                onClick={() => ir(1)}
                className="absolute right-2 grid h-11 w-11 place-items-center rounded-full bg-ink/60 hover:bg-ink/80"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
                <span className="sr-only">Foto siguiente</span>
              </button>
            </>
          )}
        </div>

        <p className="min-h-12 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm">{foto.titulo ?? ""}</p>
      </div>
    </dialog>
  );
}
