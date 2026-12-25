import { Download, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { BorrarBoton } from "@/components/admin/BorrarBoton";
import { FiltrosAuto } from "@/components/admin/FiltrosAuto";
import { EstadoChip } from "@/components/admin/EstadoChip";
import { buttonClasses } from "@/components/ui/Button";
import { inputClasses, Notice } from "@/components/ui/Field";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { adminEstadoLabel, requireAdmin } from "@/lib/admin";
import { chipUrl, hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { tagTipoLabel, type TagEstado } from "@/lib/tags";
import { borrarLote } from "../borrar/actions";
import { TagActions } from "./TagActions";

export const metadata: Metadata = { title: "Tarjetas" };

const POR_PAGINA = 50;
const tipos: ProductKind[] = ["presentacion", "sos", "mascota", "conductor", "recuerdo"];
const estados: TagEstado[] = ["inventario", "vendido", "activa", "suspendida", "perdida"];

type Row = {
  id: string;
  slug: string;
  tipo: ProductKind;
  estado: TagEstado;
  lote: string | null;
  dueno_email: string | null;
  tiene_codigo: boolean;
  bloqueada: boolean;
  visitas_30d: number;
  venta_numero: number | null;
  total: number;
};

export default function TarjetasPage({ searchParams }: PageProps<"/admin/tarjetas">) {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <Tarjetas searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

async function Tarjetas({ searchParams }: Pick<PageProps<"/admin/tarjetas">, "searchParams">) {
  const sp = await searchParams;
  if (!hasSupabaseEnv()) return <Notice>El panel necesita la conexión con Supabase (.env.local).</Notice>;
  await requireAdmin("/admin/tarjetas");

  const filtros = {
    tipo: pick(sp.tipo, tipos),
    estado: pick(sp.estado, estados),
    lote: typeof sp.lote === "string" && sp.lote.length <= 60 ? sp.lote : undefined,
    q: typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "",
  };
  const pagina = Math.max(1, Math.min(10_000, Number.parseInt(String(sp.p ?? "1"), 10) || 1));

  const supabase = await createClient();
  const [listado, lotesRes] = await Promise.all([
    supabase
      .rpc("admin_listar_tags", {
        p_tipo: filtros.tipo ?? null,
        p_estado: filtros.estado ?? null,
        p_lote: filtros.lote ?? null,
        p_buscar: filtros.q || null,
        p_limite: POR_PAGINA,
        p_desde: (pagina - 1) * POR_PAGINA,
      }),
    supabase.rpc("admin_lotes"),
  ]);
  const data = listado.data as Row[] | null;
  const error = listado.error;
  const lotes = lotesRes.data as { lote: string | null }[] | null;

  if (error) {
    console.error("[admin] tarjetas", error.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }

  const rows = data ?? [];
  // Plan de las tarjetas de Recuerdos de esta página.
  const idsRecuerdo = rows.filter((r) => r.tipo === "recuerdo").map((r) => r.id);
  const { data: planesData } = idsRecuerdo.length
    ? await supabase.rpc("admin_planes", { p_ids: idsRecuerdo })
    : { data: [] };
  const planPorId = new Map(((planesData ?? []) as { id: string; plan: string }[]).map((p) => [p.id, p.plan]));
  const total = rows[0]?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const nombresLote = [...new Set((lotes ?? []).map((l) => l.lote).filter((l): l is string => Boolean(l)))];

  const query = (extra: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    const all = { tipo: filtros.tipo, estado: filtros.estado, lote: filtros.lote, q: filtros.q || undefined, ...extra };
    for (const [k, v] of Object.entries(all)) if (v !== undefined && v !== "") params.set(k, String(v));
    const s = params.toString();
    return s ? `?${s}` : "";
  };

  return (
    <AdminPage
      active="tarjetas"
      title="Tarjetas"
      description="Todas las tarjetas, con su estado. Busca por enlace o por el correo del dueño."
      actions={
        <a href={`/admin/tarjetas/planilla${query({})}`} className={buttonClasses("secondary", "md")}>
          <Download className="h-4 w-4" aria-hidden="true" /> Descargar enlaces
        </a>
      }
    >
      <FiltrosAuto className="mb-6 grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Select name="tipo" label="Tipo" value={filtros.tipo} options={tipos.map((t) => [t, tagTipoLabel[t]])} />
        <Select name="estado" label="Estado" value={filtros.estado} options={estados.map((e) => [e, adminEstadoLabel[e]])} />
        <Select name="lote" label="Lote" value={filtros.lote} options={nombresLote.map((l) => [l, l])} />
        <div>
          <label htmlFor="q" className="block text-sm font-semibold">
            Buscar
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={filtros.q}
            placeholder="Enlace o correo"
            maxLength={80}
            className={`${inputClasses} mt-1.5 h-11`}
          />
        </div>
      </FiltrosAuto>

      {typeof sp.borrado === "string" && (
        <div className="mb-4">
          <Notice tone="ok">
            Listo, el lote “{sp.borrado.slice(0, 60)}” quedó borrado.
            {sp.archivos === "0" && " Algunos archivos no se pudieron borrar."}
          </Notice>
        </div>
      )}

      {filtros.lote && total > 0 && !filtros.tipo && !filtros.estado && !filtros.q && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 text-sm">
          <p className="text-text-muted">
            Estás viendo el lote <strong className="text-text">{filtros.lote}</strong>.
          </p>
          <BorrarBoton
            action={borrarLote}
            campos={{ lote: filtros.lote }}
            etiqueta="Borrar lote completo"
            titulo={`¿Borrar las ${total} tarjetas del lote “${filtros.lote}”?`}
            aviso={
              <p>
                Solo se puede si ninguna tiene dueño. Si alguna ya la dejó lista un cliente, bórrala aparte desde su fila.
              </p>
            }
          />
        </div>
      )}

      <p className="mb-3 text-sm text-text-muted" aria-live="polite">
        {total === 0 ? "No hay tarjetas con esos filtros." : `${total} ${total === 1 ? "tarjeta" : "tarjetas"}`}
      </p>

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[960px] text-sm">
            <caption className="sr-only">Inventario de tarjetas</caption>
            <thead>
              <tr className="border-b border-border text-left text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">Tarjeta</th>
                <th scope="col" className="px-4 py-3 font-medium">Estado</th>
                <th scope="col" className="px-4 py-3 font-medium">Lote</th>
                <th scope="col" className="px-4 py-3 font-medium">Dueño</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Visitas 30 d</th>
                <th scope="col" className="px-4 py-3 font-medium">Venta</th>
                <th scope="col" className="px-4 py-3 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border align-top last:border-0">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: productColors[r.tipo] }} />
                      <span className="font-mono">{r.slug}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-text-muted">{tagTipoLabel[r.tipo]}</span>
                    <a
                      href={chipUrl(r.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4"
                    >
                      Ver página <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      <span className="sr-only">(se abre en otra pestaña)</span>
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <EstadoChip estado={r.estado} />
                    {r.bloqueada && (
                      <span className="mt-1 block text-xs text-danger-text">Bloqueada 30 min por intentos fallidos</span>
                    )}
                    {!r.dueno_email && !r.tiene_codigo && (
                      <span className="mt-1 block text-xs text-danger-text">Sin código: genera uno nuevo</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-text-muted">{r.lote ?? "—"}</td>
                  <td className="max-w-48 px-4 py-3 break-all">{r.dueno_email ?? <span className="text-text-muted">—</span>}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.visitas_30d}</td>
                  <td className="px-4 py-3">
                    {r.venta_numero ? (
                      <Link href={`/admin/ventas?q=${r.venta_numero}`} className="font-semibold underline underline-offset-4">
                        N° {r.venta_numero}
                      </Link>
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <TagActions
                      id={r.id}
                      slug={r.slug}
                      estado={r.estado}
                      duenoEmail={r.dueno_email}
                      tipo={r.tipo}
                      plan={r.tipo === "recuerdo" ? (planPorId.get(r.id) === "premium" ? "premium" : "basico") : undefined}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3 text-sm">
          {pagina > 1 ? (
            <Link href={`/admin/tarjetas${query({ p: pagina - 1 })}`} className={buttonClasses("secondary", "md")}>
              Anterior
            </Link>
          ) : (
            <span />
          )}
          <span className="text-text-muted">
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas ? (
            <Link href={`/admin/tarjetas${query({ p: pagina + 1 })}`} className={buttonClasses("secondary", "md")}>
              Siguiente
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </AdminPage>
  );
}

function Select({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value?: string;
  options: [string, string][];
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold">
        {label}
      </label>
      <select id={name} name={name} defaultValue={value ?? ""} className={`${inputClasses} mt-1.5 h-11`}>
        <option value="">Todos</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}
