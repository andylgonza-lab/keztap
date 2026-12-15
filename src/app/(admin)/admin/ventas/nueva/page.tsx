import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Field";
import { requireAdmin } from "@/lib/admin";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { VentaForm, type ProductoVenta } from "./VentaForm";

export const metadata: Metadata = { title: "Registrar venta" };

export default function NuevaVentaPage() {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <NuevaVenta />
      </Suspense>
    </div>
  );
}

async function NuevaVenta() {
  if (!hasSupabaseEnv()) return <Notice>El panel necesita la conexión con Supabase (.env.local).</Notice>;
  await requireAdmin("/admin/ventas/nueva");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, nombre, precio_clp")
    .order("orden")
    .returns<ProductoVenta[]>();
  if (error) {
    console.error("[admin] productos", error.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }
  return (
    <AdminPage
      active="ventas"
      title="Registrar venta"
      description="Para ventas que cerraste por WhatsApp o en persona. Los pagos en línea llegarán solos más adelante."
    >
      <VentaForm productos={data ?? []} />
    </AdminPage>
  );
}
