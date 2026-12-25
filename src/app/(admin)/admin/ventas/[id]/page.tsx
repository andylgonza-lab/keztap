import { ArrowLeft, CircleCheck, CircleDashed, CircleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { BorrarBoton } from "@/components/admin/BorrarBoton";
import { Notice } from "@/components/ui/Field";
import { productColors } from "@/config/design-tokens";
import { canalLabel, requireAdmin } from "@/lib/admin";
import { hasSupabaseEnv } from "@/lib/env";
import { formatCLP } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";
import { borrarVenta } from "../../borrar/actions";
import type { VentaDetalle } from "../actions";
import { EstadoVenta } from "../EstadoVenta";
import { InstructivoPanel } from "./InstructivoPanel";

export const metadata: Metadata = { title: "Venta" };

const fecha = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long", timeStyle: "short" });

export default function VentaPage({ params, searchParams }: PageProps<"/admin/ventas/[id]">) {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16 print:p-0">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <Venta params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Venta({ params, searchParams }: PageProps<"/admin/ventas/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!hasSupabaseEnv()) return <Notice>El panel necesita la conexión con Supabase (.env.local).</Notice>;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireAdmin(`/admin/ventas/${id}`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_venta", { p_order_id: id });
  if (error) {
    console.error("[admin] venta", error.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }
  if (!data) notFound();
  const v = data as VentaDetalle;
  const conTarjeta = v.items.filter((i) => i.slug);
  const pendientes = conTarjeta.filter((i) => !i.lista).length;
  const sinTarjeta = v.items.length - conTarjeta.length;

  return (
    <AdminPage
      active="ventas"
      title={`Venta N° ${v.numero}`}
      description={`${fecha.format(new Date(v.created_at))} · ${canalLabel[v.canal] ?? v.canal}`}
      actions={
        <Link href="/admin/ventas" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Todas las ventas
        </Link>
      }
    >
      <div className="space-y-8">
        {sp.nueva === "1" && (
          <div className="print:hidden">
            <Notice tone="ok">
              Listo, la venta quedó registrada. Ahora crea el instructivo para entregárselo a {v.nombre.split(" ")[0]}.
            </Notice>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] print:hidden">
          <section aria-labelledby="cliente" className="rounded-2xl border border-border bg-surface p-5">
            <h2 id="cliente" className="font-display text-lg font-bold">Cliente</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <Dato label="Nombre" valor={v.nombre} />
              {v.telefono && <Dato label="Celular" valor={formatPhone(v.telefono)} />}
              {v.email && <Dato label="Correo" valor={v.email} />}
              {(v.comuna || v.region) && <Dato label="Comuna" valor={[v.comuna, v.region].filter(Boolean).join(", ")} />}
              {v.direccion && <Dato label="Entrega" valor={v.direccion} />}
              {v.notas && <Dato label="Notas" valor={v.notas} />}
            </dl>
            <div className="mt-5 border-t border-border pt-4">
              <p className="mb-1.5 text-sm font-semibold">Estado de la venta</p>
              <EstadoVenta detalle id={v.id} numero={v.numero} estado={v.estado} />
            </div>
          </section>

          <section aria-labelledby="productos" className="rounded-2xl border border-border bg-surface p-5">
            <h2 id="productos" className="font-display text-lg font-bold">Productos y tarjetas</h2>
            <ul className="mt-3 divide-y divide-border text-sm">
              {v.items.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: productColors[i.tipo] }} />
                    <span className="font-medium">{i.producto}</span>
                    {i.slug && (
                      <Link href={`/admin/tarjetas?q=${i.slug}`} className="truncate font-mono text-xs text-text-muted underline underline-offset-2">
                        {i.slug}
                      </Link>
                    )}
                  </span>
                  <span className="flex items-center gap-3">
                    <EstadoTarjeta slug={i.slug} lista={i.lista} />
                    <span className="tabular-nums text-text-muted">{formatCLP(i.precio_clp)}</span>
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-text-muted">Envío</dt><dd className="tabular-nums">{formatCLP(v.envio_clp)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatCLP(v.total_clp)}</dd></div>
            </dl>
            {sinTarjeta > 0 && (
              <p className="mt-3 text-sm text-text-muted">
                {sinTarjeta === 1 ? "Un producto no tiene" : `${sinTarjeta} productos no tienen`} tarjeta asignada: no
                entran en el instructivo.
              </p>
            )}
          </section>
        </div>

        <section aria-labelledby="instructivo" className="space-y-3">
          <div className="print:hidden">
            <h2 id="instructivo" className="font-display text-xl font-bold">Instructivo para el cliente</h2>
            <p className="mt-1 max-w-2xl text-sm text-text-muted">
              Los pasos para que deje lista su tarjeta, con su código. Lo puedes imprimir, guardar en PDF o mandar por
              WhatsApp.
            </p>
          </div>
          {conTarjeta.length > 0 ? (
            <InstructivoPanel id={v.id} pendientes={pendientes} />
          ) : (
            <Notice>Esta venta no tiene tarjetas asignadas, así que no hay instructivo que crear.</Notice>
          )}
        </section>

        <section aria-labelledby="borrar-venta" className="border-t border-border pt-6 print:hidden">
          <h2 id="borrar-venta" className="text-sm font-semibold">Borrar esta venta</h2>
          <p className="mt-1 mb-3 max-w-2xl text-sm text-text-muted">
            Para ventas de prueba o registradas por error. Si la venta no se concretó, mejor usa Cancelar venta: queda en
            tu historial.
          </p>
          <BorrarBoton
            action={borrarVenta}
            campos={{ id: v.id }}
            etiqueta="Borrar venta"
            grande
            titulo={`¿Borrar la venta N° ${v.numero}?`}
            aviso={
              <>
                <p>Se borran la venta, sus productos y pagos.</p>
                <p>Las tarjetas que nadie dejó lista vuelven a bodega. Las que ya funcionan siguen funcionando.</p>
              </>
            }
          />
        </section>
      </div>
    </AdminPage>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2">
      <dt className="text-text-muted">{label}</dt>
      <dd className="break-words">{valor}</dd>
    </div>
  );
}

function EstadoTarjeta({ slug, lista }: { slug: string | null; lista: boolean | null }) {
  if (!slug) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-text-muted">
        <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" /> Sin tarjeta
      </span>
    );
  }
  return lista ? (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--st-ok-fg)]">
      <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" /> Lista
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs text-text-muted">
      <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" /> Falta dejarla lista
    </span>
  );
}
