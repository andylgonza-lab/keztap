"use client";

import { Lock, LockOpen } from "lucide-react";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";

export type PinState<T> = { datos?: T; error?: string };

export type PinTextos = {
  titulo: string;
  subtitulo: string;
  boton: string;
  cerrar: string;
  /** "Se cierran solos en 5 minutos." */
  cierre: string;
  /** Aviso cuando se cerró por tiempo. */
  cerradoPorTiempo: string;
};

type Props<T> = {
  slug: string;
  action: (prev: PinState<T>, formData: FormData) => Promise<PinState<T>>;
  /** Minutos que queda abierto (los enlaces firmados expiran a la vez). */
  minutos: number;
  textos: PinTextos;
  /** Clase del fondo del candado (color del producto). */
  colorIcono: string;
  children: (datos: T) => ReactNode;
};

/**
 * Pide la clave y, si es correcta, muestra lo protegido. Sin clave no se ve nada.
 * Se cierra solo después de unos minutos, porque los enlaces ya habrán expirado.
 * La clave se revisa en el servidor (ver los "actions" de /c/[slug]).
 */
export function PinGate<T>({ slug, action, minutos, textos, colorIcono, children }: Props<T>) {
  const [state, formAction, pending] = useActionState(action, {} as PinState<T>);
  const [cerrado, setCerrado] = useState<{ por: "persona" | "tiempo"; state: PinState<T> } | null>(null);
  const abierto = state.datos !== undefined && cerrado?.state !== state ? state.datos : undefined;

  useEffect(() => {
    if (state.datos === undefined) return;
    const t = window.setTimeout(() => setCerrado({ por: "tiempo", state }), minutos * 60 * 1000);
    return () => window.clearTimeout(t);
  }, [state, minutos]);

  if (abierto !== undefined) {
    return (
      <>
        {children(abierto)}
        <div className="px-5 pb-8 sm:px-6">
          <button
            type="button"
            onClick={() => setCerrado({ por: "persona", state })}
            className={buttonClasses("secondary", "md", "w-full")}
          >
            <Lock className="h-4 w-4" aria-hidden="true" /> {textos.cerrar}
          </button>
          <p className="mt-2 text-center text-xs text-text-muted">{textos.cierre}</p>
        </div>
      </>
    );
  }

  return (
    <div className="px-5 pt-10 pb-8 text-center sm:px-6">
      <span className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl text-ink ${colorIcono}`} aria-hidden="true">
        <Lock className="h-7 w-7" />
      </span>
      <h1 className="mt-5 font-display text-2xl font-bold">{textos.titulo}</h1>
      <p className="mt-2 text-text-muted">{textos.subtitulo}</p>

      {cerrado?.por === "tiempo" && cerrado.state === state && (
        <div className="mt-5 text-left">
          <Notice>{textos.cerradoPorTiempo}</Notice>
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
          {pending ? "Abriendo…" : textos.boton}
        </button>
      </form>
    </div>
  );
}
