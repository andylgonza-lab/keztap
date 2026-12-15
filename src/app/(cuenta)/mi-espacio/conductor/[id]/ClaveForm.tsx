"use client";

import { KeyRound } from "lucide-react";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, Notice } from "@/components/ui/Field";
import { guardarClave, type ClaveFormState } from "./actions";

/** Crear o cambiar la clave (6 a 8 números). Se guarda cifrada: nadie puede verla, ni nosotros. */
export function ClaveForm({ tagId, tieneClave }: { tagId: string; tieneClave: boolean }) {
  const [state, action, pending] = useActionState<ClaveFormState, FormData>(guardarClave, {});
  const lista = tieneClave || state.ok;

  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="tag_id" value={tagId} />
      {state.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="clave"
          name="clave"
          type="password"
          label={lista ? "Clave nueva" : "Clave"}
          hint="Entre 6 y 8 números. Evita tu fecha de nacimiento."
          inputMode="numeric"
          autoComplete="new-password"
          maxLength={8}
          required
          error={state.error === "clave" ? " " : undefined}
        />
        <Field
          id="confirmar"
          name="confirmar"
          type="password"
          label="Repite la clave"
          hint="Para asegurarnos de que la escribiste bien."
          inputMode="numeric"
          autoComplete="new-password"
          maxLength={8}
          required
          error={state.error === "confirmar" ? " " : undefined}
        />
      </div>
      <button type="submit" disabled={pending} className={buttonClasses(lista ? "secondary" : "cta", "md")}>
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        {pending ? "Guardando…" : lista ? "Cambiar clave" : "Guardar clave"}
      </button>
    </form>
  );
}
