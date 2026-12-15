"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Package, PencilLine, RefreshCw, Smartphone } from "lucide-react";
import { useRef } from "react";
import { Reveal } from "@/components/motion/Reveal";

const steps = [
  {
    icon: Package,
    title: "Elige la tuya",
    text: "Tarjeta, pulsera o placa, según a quién quieras cuidar o qué quieras compartir.",
  },
  {
    icon: PencilLine,
    title: "Completa tus datos",
    text: "Entras a tu espacio y llenas una ficha, como cualquier formulario. Tú eliges qué se muestra y qué no.",
  },
  {
    icon: Smartphone,
    title: "Acércala a un celular",
    text: "Quien la acerque a su celular, o le pase la cámara, ve tu página al instante. No tiene que instalar nada.",
  },
  {
    icon: RefreshCw,
    title: "Cámbialo cuando quieras",
    text: "Si cambias de número o de dirección, lo actualizas tú. Tu tarjeta sigue funcionando, no hay que comprar otra.",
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
          className="h-full w-full origin-top bg-[linear-gradient(to_bottom,var(--acc),rgb(var(--pc2)))]"
          style={reduce ? undefined : { scaleY }}
        />
      </div>
      {steps.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 0.1} className="relative flex gap-6">
          <span className="relative z-10 grid h-13 w-13 shrink-0 place-items-center rounded-2xl border border-border bg-bg text-acc">
            <s.icon className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="pt-1">
            <p className="text-sm font-semibold text-acc">Paso {i + 1}</p>
            <h3 className="mt-1 font-display text-xl font-bold">{s.title}</h3>
            <p className="mt-2 leading-relaxed text-text-muted">{s.text}</p>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
