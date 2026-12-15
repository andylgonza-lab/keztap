import { PackagePlus, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { EstadoDot } from "@/components/admin/EstadoChip";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { adminEstadoLabel, requireAdmin } from "@/lib/admin";
import { hasSupabaseEnv } from "@/lib/env";
import { formatCLP } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { tagTipoLabel, type TagEstado } from "@/lib/tags";

export const metadata: Metadata = { title: "Resumen" };

export default function AdminHome() {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <Resumen />
      </Suspense>
    </div>
  );
}

type Resumen = {
  tags: { tipo: ProductKind; estado: TagEstado; n: number }[];
  ventas_mes: { cantidad: number; total_clp: number };
  ventas_por_despachar: number;
  visitas_30d: number;
};

type Lote = { lote: string | null; tipo: ProductKind; cantidad: number; sin_dejar_lista: number; funcionando: number; creado_at: string };

const tipos: ProductKind[] = ["presentacion", "sos", "mascota", "conductor", "recuerdo"];
const estados: TagEstado[] = ["inventario", "vendido", "activa", "suspendida", "perdida"];

async function Resumen() {
  if (!hasSupabaseEnv()) return <Notice>El panel necesita la conexión con Supabase (.env.local).</Notice>;
  await requireAdmin("/admin");
  const supabase = await createClient();
  const [resumen, lotesRes] = await Promise.all([supabase.rpc("admin_resumen"), supabase.rpc("admin_lotes")]);
  const data = resumen.data as Resumen | null;
  const error = resumen.error;
  const lotes = lotesRes.data as Lote[] | null;
  if (error || !data) {
    console.error("[admin] resumen", error?.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }

  const count = (tipo: ProductKind, estado: TagEstado) =>
    data.tags.find((t) => t.tipo === tipo && t.estado === estado)?.n ?? 0;
  const totalTags = data.tags.reduce((s, t) => s + t.n, 0);

  return (
    <AdminPage
      active="resumen"
      title="Resumen"
      description="Cómo van tus tarjetas y tus ventas."
      aside={<UltimosLotes lotes={lotes ?? []} />}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/lotes/nuevo" className={buttonClasses("secondary", "md")}>
            <PackagePlus className="h-4 w-4" aria-hidden="true" /> Crear lote
          </Link>
          <Link href="/admin/ventas/nueva" className={buttonClasses("secondary", "md")}>
            <ShoppingBag className="h-4 w-4" aria-hidden="true" /> Registrar venta
          </Link>
        </div>
      }
    >
      <dl className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <Stat label="Ventas este mes" value={String(data.ventas_mes.cantidad)} />
        <Stat label="Vendido este mes" value={formatCLP(data.ventas_mes.total_clp)} />
        <Stat label="Por despachar" value={String(data.ventas_por_despachar)} />
        <Stat label="Visitas a tarjetas (30 días)" value={String(data.visitas_30d)} />
      </dl>

      <section aria-labelledby="inventario" className="mt-10">
        <h2 id="inventario" className="font-display text-xl font-bold">
          Tarjetas ({totalTags})
        </h2>
        {totalTags === 0 ? (
          <p className="mt-3 text-text-muted">
            Todavía no hay tarjetas. Crea tu primer lote para tener los enlaces y códigos listos para grabar.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full min-w-[640px] text-sm">
              <caption className="sr-only">Tarjetas por tipo y estado</caption>
              <thead>
                <tr className="border-b border-border text-left text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium whitespace-nowrap">Tipo</th>
                  {estados.map((e) => (
                    <th key={e} scope="col" className="px-4 py-3 text-right font-medium whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <EstadoDot estado={e} />
                        {adminEstadoLabel[e]}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tipos.map((tipo) => (
                  <tr key={tipo} className="border-b border-border last:border-0">
                    <th scope="row" className="px-4 py-3 text-left font-medium whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: productColors[tipo] }} />
                        {tagTipoLabel[tipo]}
                      </span>
                    </th>
                    {estados.map((estado) => {
                      const n = count(tipo, estado);
                      return (
                        <td key={estado} className="px-4 py-3 text-right tabular-nums">
                          {n > 0 ? (
                            <Link
                              href={`/admin/tarjetas?tipo=${tipo}&estado=${estado}`}
                              className="font-semibold underline-offset-4 hover:underline"
                            >
                              {n}
                            </Link>
                          ) : (
                            <span className="text-text-muted">0</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </AdminPage>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="mt-1 font-display text-2xl font-bold tabular-nums">{value}</dd>
    </div>
  );
}

/** Columna derecha: los lotes, del más nuevo al más antiguo. */
function UltimosLotes({ lotes }: { lotes: Lote[] }) {
  return (
    <section aria-labelledby="lotes">
      <h2 id="lotes" className="font-display text-xl font-bold">
        Últimos lotes
      </h2>
      {lotes.length === 0 ? (
        <p className="mt-3 text-sm text-text-muted">Todavía no hay lotes.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {lotes.slice(0, 8).map((l) => (
            <li
              key={`${l.lote}-${l.tipo}`}
              className="rounded-2xl border border-l-4 border-border bg-surface p-4"
              style={{ borderLeftColor: productColors[l.tipo] }}
            >
              <p className="font-semibold break-words">{l.lote ?? "Sin lote"}</p>
              <p className="mt-0.5 text-sm text-text-muted">{tagTipoLabel[l.tipo]}</p>
              <p className="mt-1 text-sm text-text-muted">
                {l.cantidad} en total · {l.funcionando} funcionando
              </p>
              <Link
                href={`/admin/tarjetas?lote=${encodeURIComponent(l.lote ?? "")}`}
                className="mt-2 inline-block text-sm font-semibold underline underline-offset-4"
              >
                Ver tarjetas del lote
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
