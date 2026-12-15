"use client";

import type { RecuerdoAbierto } from "@/lib/recuerdos";
import { MemoryView } from "./MemoryView";
import { PinGate, type PinState } from "./PinGate";

export type RecuerdoState = PinState<RecuerdoAbierto>;

type Props = {
  slug: string;
  action: (prev: RecuerdoState, formData: FormData) => Promise<RecuerdoState>;
  minutos?: number;
  demo?: boolean;
};

/** Recuerdo con clave: sin ella no se ve nada, ni el título. */
export function RecuerdoGate({ slug, action, minutos = 60, demo = false }: Props) {
  return (
    <PinGate
      slug={slug}
      action={action}
      minutos={minutos}
      colorIcono="bg-recuerdo"
      textos={{
        titulo: "Un recuerdo guardado con cariño",
        subtitulo: "Está protegido. Escribe la clave que te dieron para verlo.",
        boton: "Abrir el recuerdo",
        cerrar: "Cerrar el recuerdo",
        cierre: `Se cierra solo en ${minutos} minutos.`,
        cerradoPorTiempo: "El recuerdo se cerró. Escribe la clave otra vez para verlo.",
      }}
    >
      {(recuerdo) => <MemoryView data={recuerdo} demo={demo} />}
    </PinGate>
  );
}
