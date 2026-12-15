import type { Metadata } from "next";
import { DemoShell } from "@/components/profile/DemoShell";
import { PetProfileView } from "@/components/profile/PetProfileView";

export const metadata: Metadata = {
  title: "Demo: placa para mascotas",
  description: "Así se ve la placa de una mascota al escanearla. Perfil de ejemplo con datos ficticios.",
  alternates: { canonical: "/demo/mascota" },
};

export default function DemoMascotaPage() {
  return (
    <DemoShell>
      <h1 className="sr-only">Demo de placa para mascotas</h1>
      <PetProfileView />
    </DemoShell>
  );
}
