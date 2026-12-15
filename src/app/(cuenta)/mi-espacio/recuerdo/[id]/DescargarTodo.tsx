"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import { prepararDescarga } from "./actions";

/**
 * Descarga una copia de todo en un .zip. Se arma en el navegador: el servidor
 * solo entrega enlaces que expiran en 10 minutos.
 */
export function DescargarTodo({ tagId }: { tagId: string }) {
  const [estado, setEstado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function descargar() {
    setError(null);
    setEstado("Preparando…");
    try {
      const d = await prepararDescarga({ tagId });
      if (!d.ok) throw new Error(d.message);
      const { zip, strToU8 } = await import("fflate");
      const archivos: Record<string, Uint8Array> = {};
      for (const t of d.textos) archivos[t.nombre] = strToU8(t.contenido);
      for (const [n, a] of d.archivos.entries()) {
        setEstado(`Descargando ${n + 1} de ${d.archivos.length}…`);
        const res = await fetch(a.url);
        if (!res.ok) throw new Error("archivo");
        archivos[a.nombre] = new Uint8Array(await res.arrayBuffer());
      }
      setEstado("Armando el archivo…");
      // Fotos y audios ya vienen comprimidos: se guardan sin volver a comprimir.
      const datos = await new Promise<Uint8Array>((ok, mal) =>
        zip(archivos, { level: 0 }, (err, out) => (err ? mal(err) : ok(out))),
      );
      const url = URL.createObjectURL(new Blob([datos as BlobPart], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${d.titulo}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setEstado(null);
    } catch (e) {
      setEstado(null);
      setError(
        e instanceof Error && e.message !== "archivo"
          ? e.message
          : "No pudimos preparar la descarga. Revisa tu conexión y vuelve a intentar.",
      );
    }
  }

  return (
    <div>
      <button type="button" onClick={descargar} disabled={estado !== null} className={buttonClasses("secondary", "md")}>
        <Download className="h-4 w-4" aria-hidden="true" /> {estado ?? "Descargar todo (.zip)"}
      </button>
      <p aria-live="polite" className="sr-only">
        {estado ?? ""}
      </p>
      {error && (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </div>
  );
}
