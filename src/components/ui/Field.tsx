import type { ComponentProps, ReactNode } from "react";

/** Estilo común de campos de formulario (usa solo variables del tema). */
export const inputClasses =
  "w-full rounded-xl border-[1.5px] border-border bg-surface px-4 text-base text-text placeholder:text-text-muted transition-colors hover:border-text/30 focus-visible:border-acc focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc aria-[invalid=true]:border-danger";

type FieldProps = {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children?: ReactNode;
} & Omit<ComponentProps<"input">, "id">;

/** Campo con etiqueta, ayuda y mensaje de error accesibles. */
export function Field({ id, label, hint, error, children, className = "", ...input }: FieldProps) {
  const hintId = hint ? `${id}-ayuda` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mt-0.5 text-sm text-text-muted">
          {hint}
        </p>
      )}
      <div className="mt-2">
        {children ?? (
          <input
            id={id}
            className={`${inputClasses} h-12`}
            aria-invalid={error ? true : undefined}
            aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
            {...input}
          />
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm font-medium text-danger-text">
          {error}
        </p>
      )}
    </div>
  );
}

/** Mensaje destacado: error (rojo suave) o información. */
export function Notice({
  tone = "info",
  children,
  id,
}: {
  tone?: "info" | "error" | "ok";
  children: ReactNode;
  id?: string;
}) {
  const styles = {
    info: "border-border bg-surface",
    error: "border-danger/50 bg-danger/10",
    ok: "border-acc/40 bg-surface",
  }[tone];
  return (
    <div
      id={id}
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-2xl border px-4 py-3 text-sm ${styles}`}
    >
      {children}
    </div>
  );
}
