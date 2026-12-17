"use client";

import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, Notice } from "@/components/ui/Field";
import { activarTarjeta, type ActivateState } from "./actions";

export function ActivateForm({ initialSlug, primary }: { initialSlug: string; primary: boolean }) {
  const [state, action, pending] = useActionState<ActivateState, FormData>(activarTarjeta, {});
  return (
    <form action={action} className="space-y-4">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        id="tarjeta"
        name="tarjeta"
        label="Tu tarjeta"
        hint="Acerca tu celular a la tarjeta (o pasa la cámara por el código) y pega aquí el enlace que se abre."
        placeholder="https://keztap.cl/c/…"
        defaultValue={state.slug ?? initialSlug}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        required
        maxLength={300}
      />
      <Field
        id="codigo-activacion"
        name="codigo"
        label="Código de activación"
        hint="Viene en el instructivo que te entregamos, en papel o por WhatsApp."
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        maxLength={40}
      />
      <button
        type="submit"
        disabled={pending}
        className={buttonClasses(primary ? "cta" : "secondary", "md", "w-full sm:w-auto")}
      >
        {pending ? "Un momento…" : "Dejarla lista"}
      </button>
    </form>
  );
}
