"use client";

import { m, useReducedMotion } from "framer-motion";
import { Maximize2, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";

/**
 * Foto de producto que se puede ampliar: al hacer clic se abre en grande
 * (diálogo nativo: Esc, clic fuera o la X la cierran y el foco vuelve a la foto).
 */
export function FotoAmpliable({
  src,
  alt,
  sizes,
  position,
  etiqueta,
  claseEtiqueta,
}: {
  src: string;
  alt: string;
  sizes: string;
  position?: string;
  etiqueta?: string;
  claseEtiqueta: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const reducir = useReducedMotion();

  useEffect(() => {
    if (!abierta) return;
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const html = document.documentElement;
    const antes = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = antes;
    };
  }, [abierta]);

  // Clic en el fondo oscuro (fuera de la foto): cerrar.
  const alHacerClic = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) ref.current?.close();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierta(true)}
        aria-label={`Ver foto más grande: ${alt}`}
        className="group/foto relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-2xl"
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-500 group-hover/foto:scale-105 motion-reduce:transition-none motion-reduce:group-hover/foto:scale-100"
          style={position ? { objectPosition: position } : undefined}
        />
        {etiqueta && <span className={claseEtiqueta}>{etiqueta}</span>}
        <span
          aria-hidden="true"
          className="absolute right-2.5 bottom-2.5 grid h-8 w-8 place-items-center rounded-full border border-border bg-bg/85 text-text opacity-80 backdrop-blur transition-opacity group-hover/foto:opacity-100"
        >
          <Maximize2 className="h-4 w-4" />
        </span>
      </button>

      {abierta && (
        <dialog
          ref={ref}
          aria-label={alt}
          onClose={() => setAbierta(false)}
          onClick={alHacerClic}
          className="m-0 grid h-dvh max-h-none w-full max-w-none place-items-center bg-transparent p-4 backdrop:bg-ink/85 backdrop:backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" aria-hidden="true" />
            <span className="sr-only">Cerrar</span>
          </button>
          <m.figure
            initial={reducir ? false : { opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-4xl"
          >
            <div className="relative aspect-[4/3] max-h-[80dvh] w-full overflow-hidden rounded-2xl shadow-2xl">
              <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 56rem, 100vw" className="object-contain" />
            </div>
            <figcaption className="mt-3 text-center text-sm text-white">
              {alt}
              {etiqueta && <span className="text-white/70"> · {etiqueta}</span>}
            </figcaption>
          </m.figure>
        </dialog>
      )}
    </>
  );
}
