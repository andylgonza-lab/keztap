"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useId, useState } from "react";
import type { BorrarState } from "@/app/(admin)/admin/borrar/actions";

/**
 * Botón "Borrar" del panel. Al tocarlo se abre un aviso que explica qué se
 * pierde y pide escribir BORRAR: así no se borra nada por un toque.
 */
export function BorrarBoton({
  action,
  campos,
  etiqueta = "Borrar",
  titulo,
  aviso,
  grande = false,
}: {
  action: (prev: BorrarState, formData: FormData) => Promise<BorrarState>;
  /** Campos ocultos del formulario (por ejemplo, el id). */
  campos: Record<string, string>;
  etiqueta?: string;
  titulo: string;
  aviso: React.ReactNode;
  /** Botón de tamaño normal (fuera de las tablas). */
  grande?: boolean;
}) {
  const uid = useId();
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [state, formAction, pending] = useActionState<BorrarState, FormData>(action, {});
  const listo = texto.trim().toUpperCase() === "BORRAR";

  if (state.ok) {
    return <p className="text-xs text-text-muted" aria-live="polite">{state.ok}</p>;
  }

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className={
          grande
            ? "inline-flex min-h-11 items-center gap-2 rounded-full border border-danger/50 px-5 text-sm font-semibold text-danger-text hover:bg-danger/10"
            : "inline-flex items-center gap-1 rounded-full border border-danger/50 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-danger-text hover:bg-danger/10"
        }
      >
        <Trash2 className={grande ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden="true" /> {etiqueta}
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="max-w-sm space-y-2 rounded-xl border border-danger/50 bg-danger/5 p-3 text-left text-xs"
      aria-labelledby={`${uid}-t`}
    >
      {Object.entries(campos).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <p id={`${uid}-t`} className="text-sm font-semibold">{titulo}</p>
      <div className="space-y-1 text-text-muted">{aviso}</div>
      <p className="font-semibold text-danger-text">No se puede deshacer.</p>
      <label htmlFor={`${uid}-c`} className="block font-medium">
        Escribe BORRAR para confirmar
      </label>
      <input
        id={`${uid}-c`}
        name="confirmar"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        disabled={pending}
        className="h-10 w-full rounded-lg border border-border bg-bg px-3 font-mono text-sm tracking-widest"
      />
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="submit"
          disabled={!listo || pending}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-red-700 px-4 text-xs font-semibold text-white disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> {pending ? "Borrando…" : "Borrar para siempre"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setAbierto(false);
            setTexto("");
          }}
          className="min-h-10 rounded-full border border-border px-4 text-xs font-semibold"
        >
          Cancelar
        </button>
      </div>
      <p aria-live="polite" className="font-medium text-danger-text">{state.error}</p>
    </form>
  );
}
