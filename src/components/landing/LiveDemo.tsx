"use client";

import { AnimatePresence, m } from "framer-motion";
import { ExternalLink } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { PhoneFrame } from "@/components/mockups/PhoneFrame";
import { CardProfileView } from "@/components/profile/CardProfileView";
import { PetProfileView } from "@/components/profile/PetProfileView";
import { SosProfileView } from "@/components/profile/SosProfileView";
import { MemoryView } from "@/components/profile/MemoryView";
import { VehicleDocsView } from "@/components/profile/VehicleDocsView";
import { ButtonLink } from "@/components/ui/Button";
import { demoVehiculo } from "@/lib/conductor";
import { demoRecuerdo } from "@/lib/recuerdos";

const tabs = [
  {
    key: "tarjeta",
    label: "Tarjeta de presentación",
    href: "/demo/tarjeta",
    text: "Esto ve quien acerca su celular a tu tarjeta. Puede llamarte, escribirte por WhatsApp o guardarte en sus contactos con un toque.",
  },
  {
    key: "sos",
    label: "Pulsera SOS",
    href: "/demo/sos",
    text: "Esto ve quien te ayuda en una emergencia. Solo aparece lo que tú elegiste mostrar, y puede llamar a los tuyos con un toque.",
  },
  {
    key: "mascota",
    label: "Mascota",
    href: "/demo/mascota",
    text: "Esto ve quien encuentra a tu mascota. Sabe cómo se llama, cómo tratarla y puede escribirte por WhatsApp con su ubicación.",
  },
  {
    key: "conductor",
    label: "Conductor",
    href: "/demo/conductor",
    text: "Esto ves tú al abrir los papeles de tu auto con tu clave. Sin la clave, quien acerque el celular no ve nada.",
  },
  {
    key: "recuerdo",
    label: "Recuerdos",
    href: "/demo/recuerdo",
    text: "Esto ve tu familia al acercar el celular: fotos, audios y conversaciones que no quieres olvidar. Tú eliges si se abre con clave.",
  },
] as const;

type TabKey = (typeof tabs)[number]["key"];

/** Pestañas accesibles (patrón WAI-ARIA: flechas izquierda/derecha). */
export function LiveDemo() {
  const [active, setActive] = useState<TabKey>("tarjeta");
  const baseId = useId();
  const current = tabs.find((t) => t.key === active)!;

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const idx = tabs.findIndex((t) => t.key === active);
    const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    setActive(next.key);
    document.getElementById(`${baseId}-tab-${next.key}`)?.focus();
  }

  return (
    <div className="mt-12 grid items-center gap-10 lg:grid-cols-2">
      <div>
        <div role="tablist" aria-label="Elige un ejemplo" className="grid grid-cols-2 gap-1 rounded-3xl border border-border bg-surface p-1 sm:inline-flex sm:rounded-full">
          {tabs.map((t) => {
            const selected = t.key === active;
            return (
              <button
                key={t.key}
                id={`${baseId}-tab-${t.key}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(t.key)}
                onKeyDown={onKeyDown}
                className={`rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                  tabs.length % 2 === 1 && t.key === tabs[tabs.length - 1].key ? "col-span-2 sm:col-span-auto " : ""
                }${
                  selected ? "bg-surface-2 text-text" : "text-text-muted hover:text-text"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`}>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-text-muted">{current.text}</p>
          <p className="mt-3 text-sm text-text-muted">
            <span className="rounded-md bg-surface-2 px-1.5 py-0.5 font-medium text-text">Ejemplo</span>{" "}
            Los nombres y datos son inventados.
          </p>
          <ButtonLink href={current.href} variant="secondary" className="mt-8">
            Abrir el ejemplo completo <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </div>

      <div className="flex justify-center">
        <PhoneFrame
          label={`Vista previa del ejemplo: ${current.label}, con datos inventados.`}
          className="w-[16rem] sm:w-[17rem]"
        >
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={active}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              aria-hidden="true"
            >
              {active === "tarjeta" ? (
                <CardProfileView compact />
              ) : active === "sos" ? (
                <SosProfileView compact />
              ) : active === "mascota" ? (
                <PetProfileView compact />
              ) : active === "conductor" ? (
                <VehicleDocsView data={demoVehiculo()} demo compact />
              ) : (
                <MemoryView data={demoRecuerdo} demo compact />
              )}
            </m.div>
          </AnimatePresence>
        </PhoneFrame>
      </div>
    </div>
  );
}
