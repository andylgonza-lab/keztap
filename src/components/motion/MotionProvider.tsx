"use client";

import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";
import type { ReactNode } from "react";

/**
 * - LazyMotion + domAnimation: carga solo lo necesario de Framer Motion
 *   (menos JavaScript → mejor puntaje en Lighthouse).
 * - reducedMotion="user": si la persona activó "reducir movimiento" en su
 *   sistema, se desactivan desplazamientos y escalas automáticamente.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
