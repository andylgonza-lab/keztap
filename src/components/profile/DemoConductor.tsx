"use client";

import { DEMO_CLAVE, demoVehiculo } from "@/lib/conductor";
import { ClaveGate, type ClaveState } from "./ClaveGate";

/** Ejemplo de la tarjeta de conductor: se abre con la clave 123456, sin servidor. */
async function abrirEjemplo(_prev: ClaveState, formData: FormData): Promise<ClaveState> {
  await new Promise((r) => setTimeout(r, 400));
  if (String(formData.get("clave") ?? "").trim() !== DEMO_CLAVE) {
    return { error: `Esa clave no es correcta. En este ejemplo, la clave es ${DEMO_CLAVE}.` };
  }
  return { vehiculo: demoVehiculo() };
}

export function DemoConductor() {
  return <ClaveGate slug="ejemplo" action={abrirEjemplo} demo />;
}
