import type { Metadata } from "next";
import { DemoConductor } from "@/components/profile/DemoConductor";
import { DemoShell } from "@/components/profile/DemoShell";
import { DEMO_CLAVE } from "@/lib/conductor";

export const metadata: Metadata = {
  title: "Demo: tarjeta de conductor",
  description: "Así se abren los documentos del auto con tu clave. Ejemplo con datos ficticios.",
  alternates: { canonical: "/demo/conductor" },
};

export default function DemoConductorPage() {
  return (
    <DemoShell nota={`Esta es una página de ejemplo con datos inventados. Para abrir los documentos, escribe la clave ${DEMO_CLAVE}.`}>
      <DemoConductor />
    </DemoShell>
  );
}
