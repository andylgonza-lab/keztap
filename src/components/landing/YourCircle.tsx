"use client";

import { Briefcase, Car, Heart, LifeBuoy, PawPrint, Users, type LucideIcon } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { productColors } from "@/config/design-tokens";

/*
 * "Tu círculo" (CLAUDE.md §5.7): tú al centro y, alrededor, lo que te conecta.
 * Líneas luminosas como las del fondo de partículas (--pc2).
 * Al pasar el cursor, tocar o enfocar con el teclado un nodo, se ilumina y
 * muestra una frase corta (anunciada a lectores de pantalla).
 * Con "reducir movimiento" todo queda quieto (regla global en globals.css).
 */

type CircleNode = {
  key: string;
  label: string;
  phrase: string;
  icon: LucideIcon;
  /** Color del nodo. null = degradado del tema (--hd). */
  color: string | null;
};

const nodes: CircleNode[] = [
  {
    key: "familia",
    label: "Familia",
    phrase: "Quien te encuentre sabrá cómo llegar a tu familia.",
    icon: Users,
    color: null,
  },
  {
    key: "clientes",
    label: "Clientes",
    phrase: "Te guardan en su celular con un toque, sin tarjetas de papel.",
    icon: Briefcase,
    color: productColors.presentacion,
  },
  {
    key: "emergencias",
    label: "Emergencias",
    phrase: "Si no puedes hablar, tu pulsera cuenta lo importante por ti.",
    icon: LifeBuoy,
    color: productColors.sos,
  },
  {
    key: "mascota",
    label: "Tu mascota",
    phrase: "Si se pierde, quien la encuentre sabrá a quién llamar para que vuelva a casa.",
    icon: PawPrint,
    color: productColors.mascota,
  },
  {
    key: "auto",
    label: "Tu auto",
    phrase: "Los papeles del auto a mano, protegidos con tu clave.",
    icon: Car,
    color: productColors.conductor,
  },
  {
    key: "recuerdos",
    label: "Tus recuerdos",
    phrase: "Esas voces y fotos que quieres guardar, cerca de los tuyos.",
    icon: Heart,
    color: productColors.recuerdo,
  },
];

/** Posición de cada nodo en un círculo (en % del contenedor), empezando arriba. */
const RADIUS = 37;
const positions = nodes.map((_, i) => {
  const angle = (-90 + (360 / nodes.length) * i) * (Math.PI / 180);
  return { x: 50 + RADIUS * Math.cos(angle), y: 50 + RADIUS * Math.sin(angle) };
});

export function YourCircle() {
  const [active, setActive] = useState<string | null>(null);
  const current = nodes.find((n) => n.key === active);

  return (
    <div className="mx-auto mt-12 max-w-xl">
      <div className="relative mx-auto aspect-square w-full max-w-[32rem]">
        {/* Líneas: del centro a cada nodo y entre nodos vecinos */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <g fill="none" strokeLinecap="round">
            {positions.map((p, i) => {
              const q = positions[(i + 1) % positions.length];
              return (
                <line
                  key={`ring-${i}`}
                  x1={p.x}
                  y1={p.y}
                  x2={q.x}
                  y2={q.y}
                  style={{ stroke: "rgb(var(--pc1))" }}
                  strokeOpacity="0.18"
                  strokeWidth="0.3"
                />
              );
            })}
            {positions.map((p, i) => {
              const n = nodes[i];
              const on = active === n.key;
              return (
                <g key={`spoke-${n.key}`}>
                  {/* Halo luminoso */}
                  <line
                    x1="50"
                    y1="50"
                    x2={p.x}
                    y2={p.y}
                    style={{ stroke: "rgb(var(--pc2))" }}
                    strokeOpacity={on ? 0.55 : 0.18}
                    strokeWidth={on ? 2.4 : 1.4}
                    className="blur-[2px] transition-[stroke-opacity,stroke-width] duration-300"
                  />
                  {/* Línea que fluye hacia el nodo */}
                  <line
                    x1="50"
                    y1="50"
                    x2={p.x}
                    y2={p.y}
                    style={{ stroke: "rgb(var(--pc2))" }}
                    strokeOpacity={on ? 1 : 0.6}
                    strokeWidth={on ? 0.9 : 0.5}
                    strokeDasharray="4 2"
                    className="animate-circle-flow transition-[stroke-opacity,stroke-width] duration-300"
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Tú, al centro */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
          {[0, 0.8, 1.6].map((delay) => (
            <i
              key={delay}
              className="absolute inset-0 rounded-full border-2 border-[rgb(var(--pc2))] opacity-0 animate-nfc-ring [animation-duration:3.2s]"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
          <span className="relative grid h-20 w-20 place-items-center rounded-full border-4 border-bg bg-hd font-display text-xl font-extrabold text-hd-text shadow-[0_0_0_1px_var(--line),0_12px_32px_-10px_rgb(var(--pc2))] sm:h-24 sm:w-24 sm:text-2xl">
            Tú
          </span>
        </div>

        {/* Nodos */}
        <ul className="absolute inset-0">
          {nodes.map((n, i) => {
            const on = active === n.key;
            const p = positions[i];
            return (
              <li
                key={n.key}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              >
                <button
                  type="button"
                  aria-pressed={on}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(n.key)}
                  onFocus={() => setActive(n.key)}
                  onClick={() => setActive(n.key)}
                  className="group flex flex-col items-center gap-1.5 rounded-2xl p-1 animate-circle-float"
                  style={{ animationDelay: `${-i * 0.9}s`, "--c": n.color ?? "rgb(var(--pc2))" } as CSSProperties}
                >
                  <span
                    className={`grid h-13 w-13 place-items-center rounded-full border-4 border-bg transition-[transform,box-shadow] duration-300 sm:h-16 sm:w-16 ${
                      n.color ? "bg-[var(--c)] text-ink" : "bg-hd text-hd-text"
                    } ${
                      on
                        ? "scale-110 shadow-[0_0_0_2px_var(--c),0_0_28px_4px_var(--c)]"
                        : "shadow-[0_0_0_1px_var(--line),0_8px_20px_-10px_var(--c)] group-hover:scale-105"
                    }`}
                  >
                    <n.icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                  </span>
                  <span
                    className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold backdrop-blur transition-colors sm:text-sm ${
                      on ? "border-text bg-bg text-text" : "border-border bg-surface text-text-muted"
                    }`}
                  >
                    {n.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Frase del nodo activo */}
      <p
        aria-live="polite"
        className="mx-auto mt-8 min-h-[4.5rem] max-w-md rounded-2xl border border-border bg-surface px-5 py-4 text-center text-lg leading-snug backdrop-blur"
      >
        {current ? (
          <>
            <span className="font-semibold">{current.label}: </span>
            <span className="text-text-muted">{current.phrase}</span>
          </>
        ) : (
          <span className="text-text-muted">Toca un círculo para ver cómo te conecta.</span>
        )}
      </p>
    </div>
  );
}
