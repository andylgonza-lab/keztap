import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { FiltrosAuto } from "@/components/admin/FiltrosAuto";
import { buttonClasses } from "@/components/ui/Button";
import { inputClasses, Notice } from "@/components/ui/Field";
import { canalLabel, orderEstadoLabel, orderEstados, requireAdmin, type OrderEstado } from "@/lib/admin";
import { estadosFiltro } from "@/lib/admin-labels";
import { hasSupabaseEnv } from "@/lib/env";
import { formatCLP } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { EstadoVenta } from "./EstadoVenta";

export const metadata: Metadata = { title: "Ventas" };

const POR_PAGINA = 50;

type Venta = {
  id: string;
  numero: number;
  created_at: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  comuna: string | null;
  canal: string;
  estado: OrderEstado;
  total_clp: number;
  detalle: string | null;
  tarjetas: string[];
  total: number;
};

const fecha = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "medium", timeStyle: "short" });

export default function VentasPage({ searchParams }: PageProps<"/admin/ventas">) {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <Ventas searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Ventas({ searchParams }: Pick<PageProps<"/admin/ventas">, "searchParams">) {
  const sp = await searchParams;
  if (!hasSupabaseEnv()) return <Notice>El panel necesita la conexión con Supabase (.env.local).</Notice>;
  await requireAdmin("/admin/ventas");

  const estado = typeof sp.estado === "string" && (orderEstados as readonly string[]).includes(sp.estado) ? (sp.estado as OrderEstado) : undefined;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const pagina = Math.max(1, Math.min(10_000, Number.parseInt(String(sp.p ?? "1"), 10) || 1));
  const nueva = typeof sp.nueva === "string" && /^\d{1,10}$/.test(sp.nueva) ? sp.nueva : null;

  const supabase = await createClient();
  const res = await supabase
    .rpc("admin_listar_ventas", {
      p_estado: estado ?? null,
      p_buscar: q || null,
      p_limite: POR_PAGINA,
      p_desde: (pagina - 1) * POR_PAGINA,
    });
  const data = res.data as Venta[] | null;
  const error = res.error;
  if (error) {
    console.error("[admin] ventas", error.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }
  const rows = data ?? [];
  const total = rows[0]?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (p: number) => {
    const params = new URLSearchParams();
    if (estado) params.set("estado", estado);
    if (q) params.set("q", q);
    params.set("p", String(p));
    return `/admin/ventas?${params}`;
  };

  return (
    <AdminPage
      active="ventas"
      title="Ventas"
      description="Tus ventas y en qué paso va cada una: pago, preparación y entrega."
      actions={
        <Link href="/admin/ventas/nueva" className={buttonClasses("cta", "md")}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Registrar venta
        </Link>
      }
    >
      {sp.borrada === "1" && (
        <div className="mb-4">
          <Notice tone="ok">Listo, la venta quedó borrada.</Notice>
        </div>
      )}
      {nueva && (
        <div className="mb-4">
          <Notice tone="ok">Listo, la venta N° {nueva} quedó registrada.</Notice>
        </div>
      )}

      <FiltrosAuto className="mb-6 grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-[1fr_1fr_auto]">
        <div>
          <label htmlFor="estado" className="block text-sm font-semibold">
            Estado
          </label>
          <select id="estado" name="estado" defaultValue={estado ?? ""} className={`${inputClasses} mt-1.5 h-11`}>
            <option value="">Todos</option>
            {estadosFiltro.map((e) => (
              <option key={e} value={e}>
                {orderEstadoLabel[e]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="q" className="block text-sm font-semibold">
            Buscar
          </label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="N° de venta, nombre, correo o celular" maxLength={80} className={`${inputClasses} mt-1.5 h-11`} />
        </div>
      </FiltrosAuto>

      <p className="mb-3 text-sm text-text-muted">
        {total === 0 ? "Todavía no hay ventas con esos filtros." : `${total} ${total === 1 ? "venta" : "ventas"}`}
      </p>

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[960px] text-sm">
            <caption className="sr-only">Ventas</caption>
            <thead>
              <tr className="border-b border-border text-left text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">Venta</th>
                <th scope="col" className="px-4 py-3 font-medium">Cliente</th>
                <th scope="col" className="px-4 py-3 font-medium">Detalle</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Total</th>
                <th scope="col" className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} className="border-b border-border align-top last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/admin/ventas/${v.id}`} className="font-semibold underline underline-offset-2 hover:text-acc">
                      N° {v.numero}
                    </Link>
                    <span className="block text-xs text-text-muted">{fecha.format(new Date(v.created_at))}</span>
                    <span className="block text-xs text-text-muted">{canalLabel[v.canal] ?? v.canal}</span>
                  </td>
                  <td className="max-w-56 px-4 py-3 break-words">
                    <span className="font-medium">{v.nombre}</span>
                    {v.telefono && <span className="block text-xs text-text-muted">{v.telefono}</span>}
                    {v.email && <span className="block text-xs text-text-muted">{v.email}</span>}
                    {v.comuna && <span className="block text-xs text-text-muted">{v.comuna}</span>}
                  </td>
                  <td className="px-4 py-3">
                    {v.detalle ?? "—"}
                    {v.tarjetas.length > 0 && (
                      <span className="mt-1 block text-xs text-text-muted">
                        Tarjetas:{" "}
                        {v.tarjetas.map((s, i) => (
                          <span key={s}>
                            {i > 0 && ", "}
                            <Link href={`/admin/tarjetas?q=${s}`} className="font-mono underline underline-offset-2">
                              {s}
                            </Link>
                          </span>
                        ))}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCLP(v.total_clp)}</td>
                  <td className="px-4 py-3">
                    <EstadoVenta id={v.id} numero={v.numero} estado={v.estado} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3 text-sm">
          {pagina > 1 ? <Link href={link(pagina - 1)} className={buttonClasses("secondary", "md")}>Anterior</Link> : <span />}
          <span className="text-text-muted">Página {pagina} de {paginas}</span>
          {pagina < paginas ? <Link href={link(pagina + 1)} className={buttonClasses("secondary", "md")}>Siguiente</Link> : <span />}
        </nav>
      )}
    </AdminPage>
  );
}
