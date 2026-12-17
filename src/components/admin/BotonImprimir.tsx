"use client";

import { Printer } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";

/** Abre la ventana de impresión (desde ahí también se guarda como PDF). */
export function BotonImprimir({ texto = "Imprimir o guardar en PDF" }: { texto?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClasses("cta", "md")}>
      <Printer className="h-4 w-4" aria-hidden="true" /> {texto}
    </button>
  );
}
