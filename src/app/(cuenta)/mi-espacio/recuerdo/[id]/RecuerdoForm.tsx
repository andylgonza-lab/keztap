"use client";

import { useActionState, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, inputClasses, Notice } from "@/components/ui/Field";
import { visibilidades, visibilidadInfo, type Visibilidad } from "@/lib/recuerdos";
import { guardarRecuerdo, type RecuerdoFormState, type RecuerdoFormValues } from "./actions";

type Props = { tagId: string; initial: RecuerdoFormValues; tienePin: boolean; nuevo: boolean };

/** Nombre, texto y quién puede verlo (con la clave, si eligió "Con clave"). */
export function RecuerdoForm({ tagId, initial, tienePin, nuevo }: Props) {
  const [state, action, pending] = useActionState<RecuerdoFormState, FormData>(guardarRecuerdo, { values: initial });
  const v = state.values ?? initial;
  const e = state.errors ?? {};
  const [vis, setVis] = useState<Visibilidad>(v.visibilidad);
  const [cambiarClave, setCambiarClave] = useState(false);
  const pideClave = vis === "pin" && (!tienePin || cambiarClave);

  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="tag_id" value={tagId} />
      {state.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}

      <Field
        id="titulo"
        name="titulo"
        label="Nombre del recuerdo"
        hint="Por ejemplo: “Los recuerdos de la abuela Rosa”."
        defaultValue={v.titulo}
        error={e.titulo}
        maxLength={120}
        required
      />
      <Field id="descripcion" label="Unas palabras (opcional)" hint="Se muestran arriba, antes de las fotos." error={e.descripcion}>
        <textarea
          id="descripcion"
          name="descripcion"
          defaultValue={v.descripcion}
          maxLength={1000}
          rows={3}
          className={`${inputClasses} py-3`}
        />
      </Field>

      <fieldset>
        <legend className="text-sm font-semibold">¿Quién puede verlo?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {visibilidades.map((x) => (
            <label
              key={x}
              className={`flex cursor-pointer flex-col rounded-2xl border-[1.5px] p-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-acc ${
                vis === x ? "border-acc bg-surface-2" : "border-border hover:border-text/30"
              }`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="visibilidad"
                  value={x}
                  checked={vis === x}
                  onChange={() => setVis(x)}
                  className="h-4 w-4 accent-[var(--acc)]"
                />
                {visibilidadInfo[x].label}
              </span>
              <span className="mt-1 text-text-muted">{visibilidadInfo[x].ayuda}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {vis === "pin" && tienePin && !cambiarClave && (
        <p className="text-sm text-text-muted">
          Ya tiene clave.{" "}
          <button type="button" onClick={() => setCambiarClave(true)} className="font-semibold text-text underline underline-offset-4">
            Cambiar la clave
          </button>
        </p>
      )}
      {pideClave && (
        <div className="grid gap-5 rounded-2xl border border-border p-4 sm:grid-cols-2">
          <Field
            id="clave"
            name="clave"
            type="password"
            label={tienePin ? "Clave nueva" : "Clave"}
            hint="Entre 6 y 8 números. Dásela solo a quien quieras que lo vea."
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={8}
            error={e.clave}
          />
          <Field
            id="confirmar"
            name="confirmar"
            type="password"
            label="Repite la clave"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={8}
            error={e.confirmar}
          />
        </div>
      )}

      <button type="submit" disabled={pending} className={buttonClasses(nuevo ? "cta" : "secondary", "md")}>
        {pending ? "Guardando…" : nuevo ? "Guardar y seguir" : "Guardar cambios"}
      </button>
    </form>
  );
}
