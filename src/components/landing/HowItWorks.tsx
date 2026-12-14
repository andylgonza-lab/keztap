"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Package, PencilLine, Smartphone } from "lucide-react";
import { useRef } from "react";
import { Reveal } from "@/components/motion/Reveal";

const steps = [
  {
    icon: Package,
    title: "Elige y recibe",
    text: "Escoge tu producto y te lo enviamos a cualquier parte de Chile, listo para usar.",
  },
  {
    icon: PencilLine,
    title: "Actívalo y carga tus datos",
    text: "Con el código del empaque lo activas y completas tu perfil desde el navegador. Puedes cambiarlo cuando quieras.",
  },
  {
    icon: Smartphone,
    title: "Acércalo o escanéalo",
    text: "Quien acerque su celular al chip, o escanee el código QR, verá tu perfil al instante. Sin apps.",
  },
];

export function HowItWorksSteps() {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 60%"] });
  const scaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <ol ref={ref} className="relative mx-auto mt-14 max-w-2xl space-y-10">
      {/* Línea de progreso que se llena al hacer scroll */}
      <div className="absolute bottom-6 left-[1.6rem] top-6 w-px bg-border" aria-hidden="true">
        <m.div
          className="h-full w-full origin-top bg-gradient-to-b from-brand-from to-brand-to"
          style={reduce ? undefined : { scaleY }}
        />
      </div>
      {steps.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 0.1} className="relative flex gap-6">
          <span className="relative z-10 grid h-13 w-13 shrink-0 place-items-center rounded-2xl border border-border bg-surface text-brand-to">
            <s.icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="pt-1">
            <p className="text-sm font-semibold text-brand-to">Paso {i + 1}</p>
            <h3 className="mt-1 font-display text-xl font-bold">{s.title}</h3>
            <p className="mt-2 leading-relaxed text-text-muted">{s.text}</p>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
