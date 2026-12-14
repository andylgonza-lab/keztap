import type { Metadata } from "next";
import { DemoShell } from "@/components/profile/DemoShell";
import { SosProfileView } from "@/components/profile/SosProfileView";

export const metadata: Metadata = {
  title: "Demo: pulsera SOS",
  description: "Así se ve una pulsera SOS al escanearla en una emergencia. Perfil de ejemplo con datos ficticios.",
  alternates: { canonical: "/demo/sos" },
};

export default function DemoSosPage() {
  return (
    <DemoShell>
      <h1 className="sr-only">Demo de pulsera SOS</h1>
      <SosProfileView />
      <p className="px-6 pb-8 text-xs text-text-muted">
        En una emergencia real, llama primero al 131 (SAMU). Esta información complementa, no
        reemplaza, la atención de emergencia.
      </p>
    </DemoShell>
  );
}
