"use client";

import { useActionState } from "react";
import { inputClasses } from "@/components/ui/Field";
import { orderEstadoLabel, orderEstados, type OrderEstado } from "@/lib/admin-labels";
import { cambiarEstadoVenta, type EstadoVentaState } from "./actions";

/** Selector para cambiar el estado de una venta. */
export function EstadoVenta({ id, numero, estado }: { id: string; numero: number; estado: OrderEstado }) {
  const [state, action, pending] = useActionState<EstadoVentaState, FormData>(cambiarEstadoVenta, {});
  return (
    <form
      action={action}
      className="space-y-1"
      onSubmit={(e) => {
        const nuevo = new FormData(e.currentTarget).get("estado");
        if ((nuevo === "cancelada" || nuevo === "reembolsada") &&
            !window.confirm("Las tarjetas de esta venta que nadie dejó lista volverán a bodega. ¿Continuar?")) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-1.5">
        <label htmlFor={`estado-${id}`} className="sr-only">
          Estado de la venta N° {numero}
        </label>
        <select id={`estado-${id}`} name="estado" defaultValue={estado} className={`${inputClasses} h-9 min-w-36 px-3 text-sm`}>
          {orderEstados.map((e) => (
            <option key={e} value={e}>
              {orderEstadoLabel[e]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending}
          className="rounded-full border border-border px-3 text-xs font-semibold hover:border-text/40 disabled:opacity-50"
        >
          Guardar
        </button>
      </div>
      <p aria-live="polite" className="text-xs">
        {state.error && <span className="font-medium text-danger-text">{state.error}</span>}
        {state.ok && <span className="text-text-muted">{state.ok}</span>}
      </p>
    </form>
  );
}
