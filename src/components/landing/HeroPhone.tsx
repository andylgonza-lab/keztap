"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { NfcCard } from "@/components/mockups/NfcCard";
import { PhoneFrame } from "@/components/mockups/PhoneFrame";

const CYCLE = 6; // segundos por vuelta del loop
const loop = { duration: CYCLE, repeat: Infinity, ease: "easeInOut" } as const;

/**
 * Hero: una tarjeta se acerca al celular, aparecen ondas NFC y se abre
 * el perfil. Con "reducir movimiento" se muestra el estado final, quieto.
 */
export function HeroPhone({ idle, profile }: { idle: ReactNode; profile: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const parallax = useTransform(scrollYProgress, [0, 1], [0, -60]);

  return (
    <div
      ref={ref}
      className="relative mx-auto flex w-full max-w-sm justify-center pt-6 pb-10 sm:pb-16"
    >
      {/* Brillo de fondo */}
      <div
        className="pointer-events-none absolute inset-x-0 top-10 mx-auto h-72 w-72 rounded-full bg-hd opacity-[var(--bo)] blur-3xl"
        aria-hidden="true"
      />

      <m.div style={reduce ? undefined : { y: parallax }} className="relative w-[16rem] sm:w-[17rem]">
        <PhoneFrame className="animate-bob" label="Ilustración: al acercar una tarjeta a un celular, se abre la página de su dueña.">
          {/* Pantalla en reposo */}
          <div className="absolute inset-0">{idle}</div>
          {/* Perfil que aparece tras el toque */}
          <m.div
            className="absolute inset-0 bg-bg"
            initial={{ opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { opacity: [0, 0, 1, 1, 0] }}
            transition={reduce ? undefined : { ...loop, times: [0, 0.3, 0.36, 0.88, 0.95] }}
          >
            {profile}
          </m.div>
        </PhoneFrame>

        {/* Ondas NFC en el punto de contacto (parte superior del celular) */}
        <div className="pointer-events-none absolute right-6 top-16" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <m.span
              key={i}
              className="absolute -left-8 -top-8 h-16 w-16 rounded-full border-2 border-[rgb(var(--pc2))]"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={
                reduce
                  ? { opacity: 0.25 + i * 0.1, scale: 1 + i * 0.35 }
                  : { opacity: [0, 0, 0.9, 0, 0], scale: [0.4, 0.4, 0.9, 1.9, 1.9] }
              }
              transition={
                reduce
                  ? undefined
                  : {
                      ...loop,
                      ease: "easeOut",
                      times: [0, 0.2 + i * 0.05, 0.25 + i * 0.05, 0.45 + i * 0.05, 1],
                    }
              }
            />
          ))}
        </div>

        {/* Tarjeta que se acerca */}
        <m.div
          className="absolute -right-16 -top-10 sm:top-4 sm:-right-24"
          initial={{ x: 140, y: 60, rotate: 10, opacity: 0 }}
          animate={
            reduce
              ? { x: 0, y: 0, rotate: -8, opacity: 1 }
              : {
                  x: [140, 0, 0, 140],
                  y: [60, 0, 0, 60],
                  rotate: [10, -8, -8, 10],
                  opacity: [0, 1, 1, 0],
                }
          }
          transition={reduce ? undefined : { ...loop, times: [0, 0.22, 0.8, 0.95] }}
        >
          <NfcCard />
        </m.div>
      </m.div>
    </div>
  );
}
