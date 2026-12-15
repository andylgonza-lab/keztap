"use client";

import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, Notice } from "@/components/ui/Field";
import type { VehiculoValues } from "@/lib/conductor";
import { guardarVehiculo, type VehiculoState } from "./actions";

/** Patente, marca, modelo, año y color. Solo se ven al abrir los documentos con la clave. */
export function VehiculoForm({ tagId, initial, nuevo }: { tagId: string; initial: VehiculoValues; nuevo: boolean }) {
  const [state, action, pending] = useActionState<VehiculoState, FormData>(guardarVehiculo, { values: initial });
  const v = state.values ?? initial;
  const e = state.errors ?? {};

  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="tag_id" value={tagId} />
      {state.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="patente"
          name="patente"
          label="Patente"
          hint="Como aparece en la placa, por ejemplo BBBB12."
          defaultValue={v.patente}
          error={e.patente}
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={10}
          required
          className="sm:col-span-2"
        />
        <Field id="marca" name="marca" label="Marca (opcional)" defaultValue={v.marca} error={e.marca} maxLength={40} />
        <Field id="modelo" name="modelo" label="Modelo (opcional)" defaultValue={v.modelo} error={e.modelo} maxLength={60} />
        <Field
          id="anio"
          name="anio"
          label="Año (opcional)"
          defaultValue={v.anio}
          error={e.anio}
          inputMode="numeric"
          maxLength={4}
        />
        <Field id="color" name="color" label="Color (opcional)" defaultValue={v.color} error={e.color} maxLength={30} />
      </div>
      <button type="submit" disabled={pending} className={buttonClasses(nuevo ? "cta" : "secondary", "md")}>
        {pending ? "Guardando…" : nuevo ? "Guardar y seguir" : "Guardar cambios"}
      </button>
    </form>
  );
}
