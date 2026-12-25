import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminNav";
import { BorrarBoton } from "@/components/admin/BorrarBoton";
import { FiltrosAuto } from "@/components/admin/FiltrosAuto";
import { buttonClasses } from "@/components/ui/Button";
import { inputClasses, Notice } from "@/components/ui/Field";
import { requireAdmin } from "@/lib/admin";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { borrarCliente } from "../borrar/actions";

export const metadata: Metadata = { title: "Clientes" };

const POR_PAGINA = 50;
const fecha = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "medium" });

type Row = {
  id: string;
  email: string | null;
  nombre: string | null;
  creado: string;
  ultimo_ingreso: string | null;
  tarjetas: number;
  es_admin: boolean;
  total: number;
};

export default function ClientesPage({ searchParams }: PageProps<"/admin/clientes">) {
  return (
    <div className="mx-auto w-full max-w-[96rem] px-4 pt-8 pb-16">
      <Suspense fallback={<p className="text-text-muted">Cargando…</p>}>
        <Clientes searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Clientes({ searchParams }: Pick<PageProps<"/admin/clientes">, "searchParams">) {
  const sp = await searchParams;
  if (!hasSupabaseEnv()) return <Notice>El panel necesita la conexión con Supabase (.env.local).</Notice>;
  await requireAdmin("/admin/clientes");

  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const pagina = Math.max(1, Math.min(10_000, Number.parseInt(String(sp.p ?? "1"), 10) || 1));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_listar_clientes", {
    p_buscar: q || null,
    p_limite: POR_PAGINA,
    p_desde: (pagina - 1) * POR_PAGINA,
  });
  if (error) {
    console.error("[admin] clientes", error.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }
  const rows = (data ?? []) as Row[];
  const total = rows[0]?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const href = (p: number) => `/admin/clientes?${new URLSearchParams({ ...(q ? { q } : {}), p: String(p) })}`;

  return (
    <AdminPage
      active="clientes"
      title="Clientes"
      description="Las personas que crearon su cuenta en Keztap. Desde aquí puedes borrar una cuenta con todos sus datos, por ejemplo si te lo pide."
    >
      <FiltrosAuto className="mb-6 grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="q" className="block text-sm font-semibold">
            Buscar
          </label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Correo" maxLength={80} className={`${inputClasses} mt-1.5 h-11`} />
        </div>
      </FiltrosAuto>

      <p className="mb-3 text-sm text-text-muted" aria-live="polite">
        {total === 0 ? "No hay cuentas con esa búsqueda." : `${total} ${total === 1 ? "cuenta" : "cuentas"}`}
      </p>

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[760px] text-sm">
            <caption className="sr-only">Cuentas de clientes</caption>
            <thead>
              <tr className="border-b border-border text-left text-text-muted">
                <th scope="col" className="px-4 py-3 font-medium">Cuenta</th>
                <th scope="col" className="px-4 py-3 font-medium">Creada</th>
                <th scope="col" className="px-4 py-3 font-medium">Último ingreso</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Tarjetas</th>
                <th scope="col" className="px-4 py-3 font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border align-top last:border-0">
                  <td className="max-w-72 px-4 py-3">
                    <span className="block break-all font-medium">{r.email ?? "Sin correo"}</span>
                    {r.nombre && <span className="block text-xs text-text-muted">{r.nombre}</span>}
                    {r.es_admin && <span className="mt-1 inline-block rounded-full bg-surface-2 px-2 py-0.5 text-xs font-semibold">Administrador</span>}
                  </td>
                  <td className="px-4 py-3 text-text-muted">{fecha.format(new Date(r.creado))}</td>
                  <td className="px-4 py-3 text-text-muted">{r.ultimo_ingreso ? fecha.format(new Date(r.ultimo_ingreso)) : "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {r.tarjetas > 0 && r.email ? (
                      <Link href={`/admin/tarjetas?q=${encodeURIComponent(r.email)}`} className="font-semibold underline underline-offset-4">
                        {r.tarjetas}
                      </Link>
                    ) : (
                      r.tarjetas
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {r.es_admin ? (
                      <span className="text-xs text-text-muted">No se puede borrar</span>
                    ) : (
                      <BorrarBoton
                        action={borrarCliente}
                        campos={{ id: r.id }}
                        etiqueta="Borrar cuenta"
                        titulo={`¿Borrar la cuenta de ${r.email ?? "esta persona"}?`}
                        aviso={
                          <>
                            <p>
                              Se borran su cuenta y{" "}
                              {r.tarjetas === 0
                                ? "todo lo que guardó."
                                : `sus ${r.tarjetas === 1 ? "tarjeta" : `${r.tarjetas} tarjetas`}, con sus páginas, fotos, documentos y recuerdos.`}
                            </p>
                            <p>Sus ventas quedan en tu historial, pero sin la cuenta.</p>
                          </>
                        }
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3 text-sm">
          {pagina > 1 ? <Link href={href(pagina - 1)} className={buttonClasses("secondary", "md")}>Anterior</Link> : <span />}
          <span className="text-text-muted">Página {pagina} de {paginas}</span>
          {pagina < paginas ? <Link href={href(pagina + 1)} className={buttonClasses("secondary", "md")}>Siguiente</Link> : <span />}
        </nav>
      )}
    </AdminPage>
  );
}
