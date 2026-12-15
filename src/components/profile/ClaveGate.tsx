"use client";

import { Lock, LockOpen } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import type { VehiculoAbierto } from "@/lib/conductor";
import { VehicleDocsView } from "./VehicleDocsView";

export type ClaveState = {
  vehiculo?: VehiculoAbierto;
  error?: string;
};

type Props = {
  slug: string;
  action: (prev: ClaveState, formData: FormData) => Promise<ClaveState>;
  /** Minutos que duran abiertos (los enlaces firmados expiran a la vez). */
  minutos?: number;
  demo?: boolean;
};

/**
 * Pide la clave y, si es correcta, muestra los documentos del vehículo.
 * Sin clave no se ve nada: ni la patente ni el modelo.
 * Se cierra solo después de unos minutos (los enlaces ya habrán expirado).
 */
export function ClaveGate({ slug, action, minutos = 5, demo = false }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [cerrado, setCerrado] = useState<{ por: "persona" | "tiempo"; state: ClaveState } | null>(null);
  const abierto = state.vehiculo && cerrado?.state !== state ? state.vehiculo : null;

  useEffect(() => {
    if (!state.vehiculo) return;
    const t = window.setTimeout(() => setCerrado({ por: "tiempo", state }), minutos * 60 * 1000);
    return () => window.clearTimeout(t);
  }, [state, minutos]);

  if (abierto) {
    return (
      <>
        <VehicleDocsView data={abierto} demo={demo} />
        <div className="px-5 pb-8 sm:px-6">
          <button
            type="button"
            onClick={() => setCerrado({ por: "persona", state })}
            className={buttonClasses("secondary", "md", "w-full")}
          >
            <Lock className="h-4 w-4" aria-hidden="true" /> Cerrar los documentos
          </button>
          <p className="mt-2 text-center text-xs text-text-muted">Se cierran solos en {minutos} minutos.</p>
        </div>
      </>
    );
  }

  return (
    <div className="px-5 pt-10 pb-8 text-center sm:px-6">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-conductor text-ink" aria-hidden="true">
        <Lock className="h-7 w-7" />
      </span>
      <h1 className="mt-5 font-display text-2xl font-bold">Documentos del vehículo</h1>
      <p className="mt-2 text-text-muted">Están protegidos. Escribe la clave para abrirlos.</p>

      {cerrado?.por === "tiempo" && cerrado.state === state && (
        <div className="mt-5 text-left">
          <Notice>Por seguridad, los documentos se cerraron. Escribe la clave otra vez para verlos.</Notice>
        </div>
      )}

      <form action={formAction} className="mx-auto mt-6 max-w-xs space-y-3 text-left" noValidate>
        <input type="hidden" name="slug" value={slug} />
        <label htmlFor="clave" className="block text-sm font-semibold">
          Clave
        </label>
        <input
          id="clave"
          name="clave"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={8}
          required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "clave-error" : undefined}
          className="h-14 w-full rounded-xl border-[1.5px] border-border bg-surface px-4 text-center font-display text-2xl tracking-[0.4em] text-text focus-visible:border-acc focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc aria-[invalid=true]:border-danger"
        />
        {state.error && cerrado?.state !== state && (
          <p id="clave-error" role="alert" className="text-sm font-medium text-danger-text">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className={buttonClasses("cta", "lg", "w-full")}>
          <LockOpen className="h-5 w-5" aria-hidden="true" />
          {pending ? "Abriendo…" : "Abrir documentos"}
        </button>
      </form>
    </div>
  );
}
