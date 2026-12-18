"use client";

import { Check } from "lucide-react";
import { useActionState } from "react";
import { accionEstado, flujoVenta, orderEstadoLabel, siguienteEstado, type OrderEstado } from "@/lib/admin-labels";
import { cambiarEstadoVenta, type EstadoVentaState } from "./actions";

const tono: Record<OrderEstado, string> = {
  pendiente: "bg-[var(--st-warn-bg)] text-[var(--st-warn-fg)] border-transparent",
  pagada: "border-border text-text",
  preparando: "border-border text-text",
  enviada: "border-border text-text",
  entregada: "bg-[var(--st-ok-bg)] text-[var(--st-ok-fg)] border-transparent",
  cancelada: "bg-[var(--st-stop-bg)] text-[var(--st-stop-fg)] border-transparent",
  reembolsada: "bg-[var(--st-stop-bg)] text-[var(--st-stop-fg)] border-transparent",
};

export function EstadoVentaChip({ estado }: { estado: OrderEstado }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tono[estado]}`}>
      {orderEstadoLabel[estado]}
    </span>
  );
}

const MENSAJE_CANCELAR = "¿Cancelar esta venta? Las tarjetas que nadie dejó lista volverán a bodega.";

/**
 * Estado de una venta.
 * - En la lista: la etiqueta y un solo botón para el paso que sigue.
 * - En el detalle (detalle=true): los 4 pasos (se puede corregir tocando
 *   otro paso) y, aparte, "Cancelar venta".
 */
export function EstadoVenta({
  id,
  numero,
  estado,
  detalle = false,
}: {
  id: string;
  numero: number;
  estado: OrderEstado;
  detalle?: boolean;
}) {
  const [state, action, pending] = useActionState<EstadoVentaState, FormData>(cambiarEstadoVenta, {});
  const siguiente = siguienteEstado(estado);
  const terminada = estado === "cancelada" || estado === "reembolsada";
  const actual = (flujoVenta as readonly OrderEstado[]).indexOf(estado === "enviada" ? "preparando" : estado);

  const aviso = (
    <p aria-live="polite" className="text-sm">
      {state.error && <span className="font-medium text-danger-text">{state.error}</span>}
      {state.ok && <span className="font-medium text-text">{state.ok}</span>}
    </p>
  );

  if (!detalle) {
    return (
      <form action={action} className="space-y-1.5">
        <input type="hidden" name="id" value={id} />
        <EstadoVentaChip estado={estado} />
        {siguiente && (
          <button
            type="submit"
            name="estado"
            value={siguiente}
            disabled={pending}
            aria-label={`${accionEstado[siguiente]} (venta N° ${numero})`}
            className="block rounded-full border border-border px-3 py-1.5 text-xs font-semibold whitespace-nowrap hover:border-text/40 disabled:opacity-50"
          >
            {pending ? "Un momento…" : `${accionEstado[siguiente]} →`}
          </button>
        )}
        {aviso}
      </form>
    );
  }

  return (
    <form
      action={action}
      className="space-y-3"
      onSubmit={(e) => {
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const nuevo = submitter?.value as OrderEstado | undefined;
        if (!nuevo) return;
        if (nuevo === "cancelada" && !window.confirm(MENSAJE_CANCELAR)) e.preventDefault();
        const i = (flujoVenta as readonly OrderEstado[]).indexOf(nuevo);
        if (i >= 0 && i < actual && !window.confirm(`¿Volver la venta N° ${numero} a “${orderEstadoLabel[nuevo]}”?`)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      {terminada ? (
        <div className="space-y-1">
          <EstadoVentaChip estado={estado} />
          <p className="text-sm text-text-muted">Esta venta ya no sigue. Sus tarjetas sin dejar lista volvieron a bodega.</p>
        </div>
      ) : (
        <>
          <ol className="grid grid-cols-2 gap-2" aria-label={`Pasos de la venta N° ${numero}`}>
            {flujoVenta.map((paso, i) => {
              const hecho = i < actual;
              const ahora = i === actual;
              return (
                <li key={paso}>
                  <button
                    type="submit"
                    name="estado"
                    value={paso}
                    disabled={pending || ahora}
                    aria-current={ahora ? "step" : undefined}
                    className={`flex h-full w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      ahora
                        ? "border-text bg-text text-bg"
                        : hecho
                          ? "border-border text-text hover:border-text/40"
                          : "border-dashed border-border text-text-muted hover:border-text/40 hover:text-text"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] ${ahora ? "bg-bg text-text" : "bg-surface-2"}`}
                    >
                      {hecho ? <Check className="h-3 w-3" /> : i + 1}
                    </span>
                    {orderEstadoLabel[paso]}
                  </button>
                </li>
              );
            })}
          </ol>
          {siguiente && (
            <button
              type="submit"
              name="estado"
              value={siguiente}
              disabled={pending}
              className="rounded-full bg-text px-4 py-2 text-sm font-semibold text-bg disabled:opacity-50"
            >
              {pending ? "Un momento…" : `${accionEstado[siguiente]} →`}
            </button>
          )}
        </>
      )}
      {aviso}
      {!terminada && (
        <div className="border-t border-border pt-3">
          <button
            type="submit"
            name="estado"
            value="cancelada"
            disabled={pending}
            className="text-sm font-semibold text-danger-text underline underline-offset-4 disabled:opacity-50"
          >
            Cancelar venta
          </button>
        </div>
      )}
    </form>
  );
}
