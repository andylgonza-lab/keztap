import type { Metadata } from "next";
import { DemoRecuerdo } from "@/components/profile/DemoRecuerdo";
import { DemoShell } from "@/components/profile/DemoShell";
import { DEMO_CLAVE_RECUERDO } from "@/lib/recuerdos";

export const metadata: Metadata = {
  title: "Demo: Recuerdos",
  description: "Así se ve un recuerdo guardado: fotos, audios, textos y un chat. Ejemplo con datos ficticios.",
  alternates: { canonical: "/demo/recuerdo" },
};

export default function DemoRecuerdoPage() {
  return (
    <DemoShell nota={`Esta es una página de ejemplo con datos inventados. Para abrir el recuerdo, escribe la clave ${DEMO_CLAVE_RECUERDO}.`}>
      <DemoRecuerdo />
    </DemoShell>
  );
}
