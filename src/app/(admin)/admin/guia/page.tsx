import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { BotonImprimir } from "@/components/admin/BotonImprimir";
import { GuiaHoja } from "@/components/admin/GuiaHoja";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Guía del proceso" };

export default function GuiaPage() {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16 print:p-0">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <Guia />
      </Suspense>
    </div>
  );
}

async function Guia() {
  await requireAdmin("/admin/guia");
  return (
    <AdminPage
      active="guia"
      title="Guía del proceso"
      description="Del lote a la entrega, paso a paso. Imprímela en una hoja A4 y tenla a mano."
      actions={<BotonImprimir />}
    >
      <GuiaHoja />
    </AdminPage>
  );
}
