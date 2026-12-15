import { ArrowLeft, Info } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Contenedor de las páginas de demo: aviso de datos ficticios + vista tipo celular. */
export function DemoShell({ children, nota }: { children: ReactNode; nota?: string }) {
  return (
    <div className="px-4 pt-24 pb-16">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between gap-3">
          <Link href="/#demo" className="inline-flex items-center gap-1.5 rounded-full text-sm text-text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver
          </Link>
        </div>
        <p
          role="note"
          className="mt-4 flex items-start gap-2 rounded-2xl border border-dashed border-border bg-surface px-4 py-3 text-sm text-text-muted"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-acc" aria-hidden="true" />
          {nota ?? "Esta es una página de ejemplo con datos inventados. Los botones de llamar no marcan a nadie."}
        </p>
        <div className="mt-6 overflow-hidden rounded-[2rem] border border-border bg-surface/50">{children}</div>
      </div>
    </div>
  );
}
