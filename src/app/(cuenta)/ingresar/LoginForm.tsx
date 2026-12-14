"use client";

import { ArrowLeft, ChevronDown, Mail } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { GoogleIcon } from "@/components/cuenta/GoogleIcon";
import { Field, Notice } from "@/components/ui/Field";
import { authMethods } from "@/config/auth";
import { buttonClasses } from "@/components/ui/Button";
import { ingresar, type LoginState } from "./actions";

const LOGIN_ERRORS: Record<string, string> = {
  enlace: "Ese enlace ya se usó o venció. Pide un código nuevo y entra con él.",
  acceso: "No pudimos completar el ingreso. Inténtalo de nuevo.",
};

export function LoginForm({ next, errorCode }: { next: string; errorCode?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(ingresar, {
    step: "correo",
    next,
    error: errorCode && Object.hasOwn(LOGIN_ERRORS, errorCode) ? LOGIN_ERRORS[errorCode] : undefined,
  });
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.step === "codigo") codeRef.current?.focus();
  }, [state.step]);

  if (state.step === "codigo") {
    return (
      <form action={action} className="space-y-5" aria-describedby={state.error ? "login-error" : undefined}>
        <input type="hidden" name="next" value={state.next} />
        <input type="hidden" name="email" value={state.email ?? ""} />
        <input type="hidden" name="acepta" value="on" />

        <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
          <Mail className="mt-0.5 h-5 w-5 shrink-0 text-acc" aria-hidden="true" />
          <p className="text-sm">
            Te enviamos un código a <strong className="break-all">{state.email}</strong>. También puedes abrir el
            enlace que viene en el mismo correo.
          </p>
        </div>

        {state.info && <Notice tone="ok">{state.info}</Notice>}
        {state.error && (
          <Notice tone="error" id="login-error">
            {state.error}
          </Notice>
        )}

        <Field
          ref={codeRef}
          id="codigo"
          name="codigo"
          label="Código"
          hint="Son 6 números. Revisa también la carpeta de spam."
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,12}"
          maxLength={12}
          required
          className="[&_input]:text-center [&_input]:text-2xl [&_input]:tracking-[0.4em]"
        />

        <button
          type="submit"
          name="intent"
          value="verificar"
          disabled={pending}
          className={buttonClasses("cta", "lg", "w-full")}
        >
          {pending ? "Un momento…" : "Entrar"}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <button
            type="submit"
            name="intent"
            value="volver"
            formNoValidate
            className="inline-flex items-center gap-1.5 rounded-lg text-text-muted underline-offset-4 hover:text-text hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Usar otro correo
          </button>
          <button
            type="submit"
            name="intent"
            value="pedir"
            formNoValidate
            disabled={pending}
            className="rounded-lg font-semibold text-text underline underline-offset-4 hover:text-acc"
          >
            Enviar otro código
          </button>
        </div>
      </form>
    );
  }

  const consent = (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input
        type="checkbox"
        name="acepta"
        required
        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-[var(--acc)]"
      />
      <span>
        Acepto los{" "}
        <Link href="/terminos" target="_blank" className="font-semibold underline underline-offset-4">
          términos y condiciones
        </Link>{" "}
        y la{" "}
        <Link href="/privacidad" target="_blank" className="font-semibold underline underline-offset-4">
          política de privacidad
        </Link>
        .
      </span>
    </label>
  );

  const emailFields = (primary: boolean) => (
    <div className="space-y-4">
      <Field
        id="email"
        name="email"
        type="email"
        label="Tu correo"
        placeholder="nombre@correo.cl"
        autoComplete="email"
        defaultValue={state.email}
        maxLength={254}
      />
      <button
        type="submit"
        name="intent"
        value="pedir"
        disabled={pending}
        className={buttonClasses(primary ? "cta" : "secondary", primary ? "lg" : "md", "w-full")}
      >
        {pending ? "Enviando…" : "Enviarme el código"}
      </button>
    </div>
  );

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={state.next} />
      {state.error && (
        <Notice tone="error" id="login-error">
          {state.error}
        </Notice>
      )}

      {consent}

      {authMethods.google && (
        <button
          type="submit"
          name="intent"
          value="google"
          disabled={pending}
          className="btn-google flex h-13 w-full items-center justify-center gap-3 rounded-full text-base font-semibold transition-[background-color,transform] active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc"
        >
          <GoogleIcon />
          {pending ? "Un momento…" : "Continuar con Google"}
        </button>
      )}

      {authMethods.emailCode &&
        (authMethods.google ? (
          <details className="group rounded-2xl border border-border bg-surface-2/50" open={state.email !== undefined || undefined}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-semibold">
              ¿No tienes Google? Entra con un código por correo
              <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="px-4 pb-4">{emailFields(false)}</div>
          </details>
        ) : (
          emailFields(true)
        ))}
    </form>
  );
}
