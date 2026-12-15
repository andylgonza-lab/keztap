"use client";

import type { VehiculoAbierto } from "@/lib/conductor";
import { PinGate, type PinState } from "./PinGate";
import { VehicleDocsView } from "./VehicleDocsView";

export type ClaveState = PinState<VehiculoAbierto>;

type Props = {
  slug: string;
  action: (prev: ClaveState, formData: FormData) => Promise<ClaveState>;
  minutos?: number;
  demo?: boolean;
};

/** Tarjeta de conductor: sin la clave no se ve nada (ni la patente). */
export function ClaveGate({ slug, action, minutos = 5, demo = false }: Props) {
  return (
    <PinGate
      slug={slug}
      action={action}
      minutos={minutos}
      colorIcono="bg-conductor"
      textos={{
        titulo: "Documentos del vehículo",
        subtitulo: "Están protegidos. Escribe la clave para abrirlos.",
        boton: "Abrir documentos",
        cerrar: "Cerrar los documentos",
        cierre: `Se cierran solos en ${minutos} minutos.`,
        cerradoPorTiempo: "Por seguridad, los documentos se cerraron. Escribe la clave otra vez para verlos.",
      }}
    >
      {(vehiculo) => <VehicleDocsView data={vehiculo} demo={demo} />}
    </PinGate>
  );
}
