"use client";

import { FileText } from "lucide-react";
import { useActionState } from "react";
import { InstructivoVista } from "@/components/admin/InstructivoVista";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import { crearInstructivo, type InstructivoState } from "../actions";

/** Botón "Crear instructivo" y, al crearlo, la hoja y el mensaje de WhatsApp. */
export function InstructivoPanel({ id, pendientes }: { id: string; pendientes: number }) {
  const [state, action, pending] = useActionState<InstructivoState, FormData>(crearInstructivo, {});

  return (
    <div className="space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <form
        action={action}
        className="print:hidden"
        onSubmit={(e) => {
          const msg = state.instructivo
            ? "Se crearán códigos nuevos y el instructivo que acabas de crear dejará de servir. ¿Continuar?"
            : "Se crearán códigos nuevos. Si ya le entregaste un instructivo a esta persona, ese dejará de servir. ¿Continuar?";
          if (!window.confirm(msg)) e.preventDefault();
        }}
      >
        <input type="hidden" name="id" value={id} />
        <button
          type="submit"
          disabled={pending}
          className={buttonClasses(state.instructivo ? "secondary" : "cta", "md")}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          {pending ? "Creando…" : state.instructivo ? "Crear de nuevo" : "Crear instructivo"}
        </button>
        {!state.instructivo && (
          <p className="mt-2 text-sm text-text-muted">
            {pendientes > 0
              ? `Crea el código de ${pendientes === 1 ? "la tarjeta" : `las ${pendientes} tarjetas`} que falta dejar lista y te muestra la hoja para imprimir o mandar por WhatsApp.`
              : "Todas las tarjetas asignadas ya están listas."}
          </p>
        )}
      </form>

      {state.instructivo && <InstructivoVista inst={state.instructivo} />}
    </div>
  );
}
