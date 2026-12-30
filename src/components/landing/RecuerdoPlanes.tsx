"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { whatsappLink } from "@/config/brand";
import { formatCLP } from "@/lib/format";

type Plan = "basico" | "premium";

/**
 * Precio de Recuerdos con un selector Básico / Premium: se ve un plan a la
 * vez, con su precio, su espacio y cómo guarda los chats (la gran diferencia).
 * Cantidades de fotos aproximadas: se guardan achicadas (~400 KB, ver lib/achicar-foto.ts).
 */
export function RecuerdoPlanes({
  name,
  color,
  price,
  premiumPrice,
  includes,
}: {
  name: string;
  color: string;
  price: number;
  premiumPrice: number;
  includes: string[];
}) {
  const [plan, setPlan] = useState<Plan>("basico");
  const info = {
    basico: {
      label: "Básico",
      precio: price,
      espacio: "100 MB, unas 200 fotos",
      chat: "Chats de WhatsApp solo con el texto de los mensajes",
    },
    premium: {
      label: "Premium",
      precio: premiumPrice,
      espacio: "250 MB, unas 500 fotos",
      chat: "Chats completos, como en WhatsApp: con fotos, stickers y notas de voz",
    },
  }[plan];

  return (
    <>
      <div role="group" aria-label="Elige un plan" className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-border bg-surface-2/60 p-1">
        {(["basico", "premium"] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={plan === p}
            onClick={() => setPlan(p)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
              plan === p ? "bg-text text-bg" : "text-text-muted hover:text-text"
            }`}
          >
            {p === "basico" ? "Básico" : "Premium"}
          </button>
        ))}
      </div>

      <p className="mt-4" aria-live="polite">
        <span className="sr-only">Plan {info.label}: </span>
        <span className="font-display text-3xl font-bold">{formatCLP(info.precio)}</span>
      </p>

      <ul className="mt-6 space-y-2.5 text-sm text-text-muted">
        {[info.chat, info.espacio, ...includes].map((f, i) => (
          <li key={f} className={`flex gap-2 ${i === 0 ? "font-medium text-text" : ""}`}>
            <span className="mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full" style={{ background: color }} aria-hidden="true">
              <Check className="h-3 w-3 text-ink" strokeWidth={3} />
            </span>
            {f}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-8">
        <ButtonLink
          href={whatsappLink(`Hola, me interesa: ${name} (plan ${info.label})`)}
          external
          className="w-full"
          aria-label={`Quiero ${name}, plan ${info.label} (abre WhatsApp)`}
        >
          La quiero
        </ButtonLink>
      </div>
    </>
  );
}
