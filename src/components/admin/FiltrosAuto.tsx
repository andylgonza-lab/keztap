"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useTransition, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Formulario de filtros que se aplica solo: las listas cambian al instante y
 * la búsqueda, cuando dejas de escribir. Sin JavaScript sigue funcionando
 * como un formulario normal (Enter).
 */
export function FiltrosAuto({ children, className }: { children: ReactNode; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const formRef = useRef<HTMLFormElement>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [cargando, startTransition] = useTransition();

  useEffect(() => () => clearTimeout(espera.current), []);

  const aplicar = () => {
    clearTimeout(espera.current);
    const form = formRef.current;
    if (!form) return;
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form)) {
      if (typeof v === "string" && v.trim() !== "") params.set(k, v.trim());
    }
    const s = params.toString();
    startTransition(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
  };

  const limpiar = () => {
    const form = formRef.current;
    if (!form) return;
    for (const el of Array.from(form.elements)) {
      if (el instanceof HTMLSelectElement || el instanceof HTMLInputElement) el.value = "";
    }
    aplicar();
  };

  return (
    <form
      ref={formRef}
      method="get"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        aplicar();
      }}
      onChange={(e) => {
        if (e.target instanceof HTMLInputElement && e.target.type === "search") {
          clearTimeout(espera.current);
          espera.current = setTimeout(aplicar, 450);
        } else {
          aplicar();
        }
      }}
      aria-busy={cargando}
    >
      {children}
      <div className="flex items-end gap-2">
        <button type="button" onClick={limpiar} className={buttonClasses("ghost", "md", "px-3")}>
          Limpiar
        </button>
        <span className="pb-3 text-sm text-text-muted" aria-live="polite">
          {cargando ? "Buscando…" : ""}
        </span>
      </div>
    </form>
  );
}
