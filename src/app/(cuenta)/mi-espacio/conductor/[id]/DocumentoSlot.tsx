"use client";

import { ExternalLink, FileText, Image as ImageIcon, Trash2, Upload } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { EstadoChip } from "@/components/profile/VehicleDocsView";
import { buttonClasses } from "@/components/ui/Button";
import { inputClasses, Notice } from "@/components/ui/Field";
import {
  DOC_EXT,
  DOC_MAX_BYTES,
  DOC_MIME,
  docInfo,
  estadoVencimiento,
  textoVencimiento,
  type DocMime,
  type DocTipo,
} from "@/lib/conductor";
import { createClient } from "@/lib/supabase/client";
import { borrarDocumento, guardarDocumento, type DocResult } from "./actions";

export type DocActual = { nombre: string | null; vencimiento: string | null; url: string | null; esPdf: boolean };

type Props = {
  tagId: string;
  userId: string;
  vehicleId: string;
  tipo: DocTipo;
  actual: DocActual | null;
};

/** Un documento: ver el guardado, subir o reemplazar el archivo, cambiar su vencimiento o borrarlo. */
export function DocumentoSlot({ tagId, userId, vehicleId, tipo, actual }: Props) {
  const info = docInfo[tipo];
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vencimiento, setVencimiento] = useState(actual?.vencimiento ?? "");
  const [resultado, setResultado] = useState<DocResult | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [pending, startTransition] = useTransition();
  const ocupado = pending || subiendo;
  const v = estadoVencimiento(actual?.vencimiento);
  const Icon = actual?.esPdf === false ? ImageIcon : FileText;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setResultado(null);
    if (!archivo && !actual) {
      setResultado({ ok: false, message: "Elige el archivo del documento." });
      return;
    }
    let path: string | null = null;
    if (archivo) {
      if (!(DOC_MIME as readonly string[]).includes(archivo.type)) {
        setResultado({ ok: false, message: "Usa un PDF o una foto (JPG, PNG o WebP)." });
        return;
      }
      if (archivo.size > DOC_MAX_BYTES) {
        setResultado({ ok: false, message: "El archivo pesa más de 10 MB. Prueba con el PDF original del documento." });
        return;
      }
      setSubiendo(true);
      path = `${userId}/${vehicleId}/${tipo}-${crypto.randomUUID()}.${DOC_EXT[archivo.type as DocMime]}`;
      const { error } = await createClient()
        .storage.from("vehicle-documents")
        .upload(path, archivo, { contentType: archivo.type, upsert: false, cacheControl: "0" });
      setSubiendo(false);
      if (error) {
        setResultado({ ok: false, message: "No pudimos subir el archivo. Revisa tu conexión y vuelve a intentar." });
        return;
      }
    }
    startTransition(async () => {
      const r = await guardarDocumento({ tagId, tipo, vencimiento, path, nombre: archivo?.name ?? null });
      setResultado(r);
      if (r.ok) {
        setArchivo(null);
        if (fileRef.current) fileRef.current.value = "";
      }
    });
  }

  function borrar() {
    if (!window.confirm(`¿Borrar tu ${info.label}? Esta acción no se puede deshacer.`)) return;
    setResultado(null);
    startTransition(async () => {
      const r = await borrarDocumento({ tagId, tipo });
      setResultado(r);
      if (r.ok) setVencimiento("");
    });
  }

  const cambioFecha = (actual?.vencimiento ?? "") !== vencimiento;

  return (
    <li className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{info.label}</h3>
          <p className="text-sm text-text-muted">{info.ayuda}</p>
        </div>
        {v && <EstadoChip estado={v.estado}>{textoVencimiento(v)}</EstadoChip>}
      </div>

      {actual ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-text-muted">
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{actual.nombre ?? "Documento guardado"}</span>
          </span>
          {actual.url && (
            <a
              href={actual.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded font-semibold underline underline-offset-4"
            >
              Ver <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">tu {info.label} (se abre en una pestaña nueva)</span>
            </a>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-text-muted">Todavía no lo subes.</p>
      )}

      <form onSubmit={guardar} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end" noValidate>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-archivo`} className="block text-sm font-semibold">
              {actual ? "Reemplazar archivo" : "Archivo"}
            </label>
            <input
              ref={fileRef}
              id={`${uid}-archivo`}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              className="mt-2 block w-full text-sm text-text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-text hover:file:bg-surface-2/70"
            />
          </div>
          {info.vence && (
            <div>
              <label htmlFor={`${uid}-vence`} className="block text-sm font-semibold">
                Vence el
              </label>
              <input
                id={`${uid}-vence`}
                type="date"
                value={vencimiento}
                min="2000-01-01"
                max="2100-12-31"
                onChange={(e) => setVencimiento(e.target.value)}
                className={`${inputClasses} mt-2 h-12`}
              />
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={ocupado || (!archivo && !cambioFecha)}
            className={buttonClasses("secondary", "md", "disabled:opacity-50")}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {subiendo ? "Subiendo…" : pending ? "Guardando…" : "Guardar"}
          </button>
          {actual && (
            <button type="button" onClick={borrar} disabled={ocupado} className={buttonClasses("ghost", "md", "px-3")}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Borrar {info.label}</span>
            </button>
          )}
        </div>
      </form>

      {resultado && (
        <div className="mt-3">
          <Notice tone={resultado.ok ? "ok" : "error"}>{resultado.message}</Notice>
        </div>
      )}
    </li>
  );
}
