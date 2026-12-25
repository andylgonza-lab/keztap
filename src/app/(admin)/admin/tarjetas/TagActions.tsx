"use client";

import { useActionState } from "react";
import { BorrarBoton } from "@/components/admin/BorrarBoton";
import { formatActivationCode } from "@/lib/activation-code";
import type { ProductKind } from "@/config/design-tokens";
import type { TagEstado } from "@/lib/tags";
import { borrarTarjeta } from "../borrar/actions";
import { accionTarjeta, type TagActionState } from "./actions";

type Accion = { value: "vendido" | "inventario" | "suspendida" | "activa" | "codigo" | "renovar" | "premium" | "basico"; label: string; confirm?: string };

function accionesPara(estado: TagEstado, conDueno: boolean, tipo: ProductKind, plan?: "basico" | "premium"): Accion[] {
  // El plan de Recuerdos se puede cambiar antes o después de que la persona la deje lista.
  const cambioPlan: Accion[] =
    tipo === "recuerdo"
      ? plan === "premium"
        ? [{ value: "basico", label: "Pasar a Básico", confirm: "Quedará con 100 MB y chats solo texto. ¿Pasar a Básico?" }]
        : [{ value: "premium", label: "Pasar a Premium", confirm: "Quedará con 250 MB y chats completos. Hazlo solo si ya pagó el Premium. ¿Pasar a Premium?" }]
      : [];
  return [...accionesBase(estado, conDueno, tipo), ...cambioPlan];
}

function accionesBase(estado: TagEstado, conDueno: boolean, tipo: ProductKind): Accion[] {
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
      label: "Renovar 1 año",
      confirm: "Se suma 1 año al plazo de este recuerdo. Hazlo solo si la persona ya pagó la renovación anual. ¿Renovar?",
    });
  return out;
}

/** Botones de acción de una fila del inventario. */
export function TagActions({
  id,
  slug,
  estado,
  duenoEmail,
  tipo,
  plan,
}: {
  id: string;
  slug: string;
  estado: TagEstado;
  duenoEmail: string | null;
  tipo: ProductKind;
  /** Solo en Recuerdos. */
  plan?: "basico" | "premium";
}) {
  const [state, action, pending] = useActionState<TagActionState, FormData>(accionTarjeta, {});
  const conDueno = Boolean(duenoEmail);
  const acciones = accionesPara(estado, conDueno, tipo, plan);

  return (
    <div className="space-y-1.5">
      {plan && (
        <p className="text-xs font-semibold">
          Plan {plan === "premium" ? "Premium · 250 MB" : "Básico · 100 MB"}
        </p>
      )}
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
      <BorrarBoton
        action={borrarTarjeta}
        campos={{ id }}
        titulo={`¿Borrar la tarjeta ${slug}?`}
        aviso={
          conDueno ? (
            <>
              <p>
                Es de <strong className="break-all text-text">{duenoEmail}</strong>. Se borrarán su página y todo lo que
                guardó en ella (fotos, documentos, recuerdos).
              </p>
              <p>Si solo quieres que deje de verse, usa Pausar.</p>
            </>
          ) : (
            <p>La tarjeta desaparece del inventario. Si alguien acerca el chip, verá que no existe.</p>
          )
        }
      />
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
