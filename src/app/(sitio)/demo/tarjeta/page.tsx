import type { Metadata } from "next";
import { CardProfileView } from "@/components/profile/CardProfileView";
import { DemoShell } from "@/components/profile/DemoShell";

export const metadata: Metadata = {
  title: "Demo: tarjeta de presentación",
  description: "Así se ve una tarjeta de presentación digital al escanearla. Perfil de ejemplo con datos ficticios.",
  alternates: { canonical: "/demo/tarjeta" },
};

export default function DemoTarjetaPage() {
  return (
    <DemoShell>
      <h1 className="sr-only">Demo de tarjeta de presentación digital</h1>
      <CardProfileView />
    </DemoShell>
  );
}
