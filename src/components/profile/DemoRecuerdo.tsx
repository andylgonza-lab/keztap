"use client";

import { DEMO_CLAVE_RECUERDO, demoRecuerdo } from "@/lib/recuerdos";
import { RecuerdoGate, type RecuerdoState } from "./RecuerdoGate";

/** Ejemplo de Recuerdos: se abre con la clave 123456, sin servidor. */
async function abrirEjemplo(_prev: RecuerdoState, formData: FormData): Promise<RecuerdoState> {
  await new Promise((r) => setTimeout(r, 400));
  if (String(formData.get("clave") ?? "").trim() !== DEMO_CLAVE_RECUERDO) {
    return { error: `Esa clave no es correcta. En este ejemplo, la clave es ${DEMO_CLAVE_RECUERDO}.` };
  }
  return { datos: demoRecuerdo };
}

export function DemoRecuerdo() {
  return <RecuerdoGate slug="ejemplo" action={abrirEjemplo} demo />;
}
