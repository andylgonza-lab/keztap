"use client";

import { Download } from "lucide-react";
import { buildVCard, type VCardData } from "@/lib/vcard";

/** Descarga el contacto en formato vCard para guardarlo en el celular. */
export function SaveContactButton({ data, fileName }: { data: VCardData; fileName: string }) {
  function handleClick() {
    const blob = new Blob([buildVCard(data)], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-presentacion py-3 text-sm font-semibold text-ink transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text"
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      Guardar contacto
    </button>
  );
}
