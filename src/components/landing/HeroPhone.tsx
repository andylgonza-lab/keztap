"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, useState, type ReactNode } from "react";
import { NfcCard, type NfcCardVariant } from "@/components/mockups/NfcCard";
import { PhoneFrame } from "@/components/mockups/PhoneFrame";

const CYCLE = 6; // segundos por vuelta
const once = { duration: CYCLE, ease: "easeInOut" } as const;

export type HeroSlide = { key: string; variant: NfcCardVariant; label: string; profile: ReactNode };

/**
 * Hero en carrusel: en cada vuelta un producto distinto (tarjeta, placa,
 * tarjeta de conductor) se acerca al celular, aparecen ondas NFC y se abre
 * su página. Cada vuelta dura CYCLE segundos y, al terminar, pasa a la
 * siguiente (las animaciones se reinician con la key).
 * Con "reducir movimiento" se muestra el primero, quieto.
 */
export function HeroPhone({ idle, slides }: { idle: ReactNode; slides: HeroSlide[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const parallax = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const [i, setI] = useState(0);
  const slide = slides[reduce ? 0 : i % slides.length]!;
  const vuelta = reduce ? "quieto" : `${slide.key}-${i}`;

  return (
    <div
      ref={ref}
      className="relative mx-auto flex w-full max-w-sm flex-col items-center pt-6 pb-10 sm:pb-16"
    >
      {/* Brillo de fondo */}
      <div
        className="pointer-events-none absolute inset-x-0 top-10 mx-auto h-72 w-72 rounded-full bg-hd opacity-[var(--bo)] blur-3xl"
        aria-hidden="true"
      />

      <m.div style={reduce ? undefined : { y: parallax }} className="relative w-[16rem] sm:w-[17rem]">
        <PhoneFrame
          className="animate-bob"
          label="Ilustración: al acercar una tarjeta, una placa o una tarjeta de conductor a un celular, se abre su página."
        >
          {/* Pantalla en reposo */}
          <div className="absolute inset-0">{idle}</div>
          {/* Página que aparece tras el toque */}
          <m.div
            key={vuelta}
            className="absolute inset-0 bg-bg"
            initial={{ opacity: reduce ? 1 : 0 }}
            animate={reduce ? { opacity: 1 } : { opacity: [0, 0, 1, 1, 0] }}
            transition={reduce ? undefined : { ...once, times: [0, 0.3, 0.36, 0.88, 0.95] }}
          >
            {slide.profile}
          </m.div>
        </PhoneFrame>

        {/* Ondas NFC en el punto de contacto (parte superior del celular) */}
        <div key={`ondas-${vuelta}`} className="pointer-events-none absolute right-6 top-16" aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <m.span
              key={n}
              className="absolute -left-8 -top-8 h-16 w-16 rounded-full border-2 border-[rgb(var(--pc2))]"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={
                reduce
                  ? { opacity: 0.25 + n * 0.1, scale: 1 + n * 0.35 }
                  : { opacity: [0, 0, 0.9, 0, 0], scale: [0.4, 0.4, 0.9, 1.9, 1.9] }
              }
              transition={
                reduce
                  ? undefined
                  : { ...once, ease: "easeOut", times: [0, 0.2 + n * 0.05, 0.25 + n * 0.05, 0.45 + n * 0.05, 1] }
              }
            />
          ))}
        </div>

        {/* Producto que se acerca; al terminar su vuelta, pasa al siguiente */}
        <m.div
          key={`producto-${vuelta}`}
          className="absolute -right-16 -top-10 sm:top-4 sm:-right-24"
          initial={{ x: 140, y: 60, rotate: 10, opacity: 0 }}
          animate={
            reduce
              ? { x: 0, y: 0, rotate: -8, opacity: 1 }
              : { x: [140, 0, 0, 140], y: [60, 0, 0, 60], rotate: [10, -8, -8, 10], opacity: [0, 1, 1, 0] }
          }
          transition={reduce ? undefined : { ...once, times: [0, 0.22, 0.8, 0.95] }}
          onAnimationComplete={reduce ? undefined : () => setI((n) => n + 1)}
        >
          <NfcCard variant={slide.variant} />
        </m.div>
      </m.div>

      {/* Qué producto se está mostrando */}
      {!reduce && (
        <ul className="relative mt-8 flex items-center gap-2" aria-hidden="true">
          {slides.map((s) => (
            <li
              key={s.key}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                s.key === slide.key ? "w-6 bg-text" : "w-1.5 bg-text-muted/40"
              }`}
            />
          ))}
        </ul>
      )}
      <p className="relative mt-3 text-xs font-medium text-text-muted" aria-hidden="true">
        {slide.label}
      </p>
    </div>
  );
}
