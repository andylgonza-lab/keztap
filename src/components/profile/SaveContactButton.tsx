"use client";

import { Download } from "lucide-react";
import { buildVCard, demoCard } from "@/content/demo";

/** Descarga la vCard ficticia de la demo para probar "Guardar contacto". */
export function SaveContactButton() {
  function handleClick() {
    const blob = new Blob([buildVCard(demoCard)], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "contacto-demo.vcf";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-presentacion py-3 text-sm font-semibold text-ink transition-transform active:scale-[0.98]"
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      Guardar contacto
    </button>
  );
}
