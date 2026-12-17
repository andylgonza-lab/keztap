import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Field";
import { requireAdmin } from "@/lib/admin";
import { getChipBaseUrl, hasSupabaseEnv } from "@/lib/env";
import { LoteForm } from "./LoteForm";

export const metadata: Metadata = { title: "Crear lote" };

export default function NuevoLotePage() {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <NuevoLote />
      </Suspense>
    </div>
  );
}

async function NuevoLote() {
  if (!hasSupabaseEnv()) return <Notice>El panel necesita la conexión con Supabase (.env.local).</Notice>;
  await requireAdmin("/admin/lotes/nuevo");
  const today = todayInChile();
  return (
    <AdminPage
      active="lote"
      title="Crear lote"
      description={`Genera los enlaces que se graban en los chips. El código para dejarla lista se crea después, en la venta. Los enlaces apuntarán a ${getChipBaseUrl()}.`}
    >
      <LoteForm today={today} />
    </AdminPage>
  );
}

/** Fecha de hoy en Chile (AAAA-MM-DD), para sugerir el nombre del lote. */
function todayInChile() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago" }).format(Date.now());
}
