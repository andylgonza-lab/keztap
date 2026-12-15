"use client";

import { useActionState } from "react";
import { formatActivationCode } from "@/lib/activation-code";
import type { ProductKind } from "@/config/design-tokens";
import type { TagEstado } from "@/lib/tags";
import { accionTarjeta, type TagActionState } from "./actions";

type Accion = { value: "vendido" | "inventario" | "suspendida" | "activa" | "codigo" | "renovar"; label: string; confirm?: string };

function accionesPara(estado: TagEstado, conDueno: boolean, tipo: ProductKind): Accion[] {
  if (!conDueno) {
    const codigo: Accion = {
      value: "codigo",
      label: "Código nuevo",
      confirm: "El código actual dejará de servir. ¿Generar uno nuevo?",
    };
    return estado === "inventario"
      ? [{ value: "vendido", label: "Marcar vendida" }, codigo]
      : [{ value: "inventario", label: "Volver a bodega" }, codigo];
  }
  const out: Accion[] = [];
  if (estado === "activa" || estado === "perdida")
    out.push({
      value: "suspendida",
      label: "Pausar",
      confirm: "La página de esta tarjeta dejará de mostrarse hasta que la reactives. ¿Pausarla?",
    });
  if (estado === "suspendida" || estado === "perdida") out.push({ value: "activa", label: "Reactivar" });
  if (tipo === "recuerdo")
    out.push({
      value: "renovar",
      label: "Renovar 3 años",
      confirm: "Se suman 3 años al plazo de este recuerdo. Hazlo solo si la persona ya pagó la renovación. ¿Renovar?",
    });
  return out;
}

/** Botones de acción de una fila del inventario. */
export function TagActions({
  id,
  estado,
  conDueno,
  tipo,
}: {
  id: string;
  estado: TagEstado;
  conDueno: boolean;
  tipo: ProductKind;
}) {
  const [state, action, pending] = useActionState<TagActionState, FormData>(accionTarjeta, {});
  const acciones = accionesPara(estado, conDueno, tipo);

  return (
    <div className="space-y-1.5">
      <form
        action={action}
        className="flex flex-wrap gap-1.5"
        onSubmit={(e) => {
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          const message = acciones.find((a) => a.value === submitter?.value)?.confirm;
          if (message && !window.confirm(message)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        {acciones.map((a) => (
          <button
            key={a.value}
            type="submit"
            name="accion"
            value={a.value}
            disabled={pending}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold whitespace-nowrap hover:border-text/40 disabled:opacity-50"
          >
            {a.label}
          </button>
        ))}
      </form>
      <div aria-live="polite" className="text-xs">
        {state.error && <p className="font-medium text-danger-text">{state.error}</p>}
        {state.ok && <p className="text-text-muted">{state.ok}</p>}
        {state.codigo && (
          <p className="rounded-lg border border-border bg-bg px-2 py-1.5">
            Código nuevo: <strong className="font-mono text-sm tracking-wider">{formatActivationCode(state.codigo)}</strong>
            <br />
            <span className="text-text-muted">Anótalo ahora: no se vuelve a mostrar.</span>
          </p>
        )}
      </div>
    </div>
  );
}
