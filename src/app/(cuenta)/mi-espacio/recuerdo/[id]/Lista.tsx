"use client";

/* eslint-disable @next/next/no-img-element -- miniaturas privadas con enlace firmado */
import { ArrowDown, ArrowUp, Check, FileText, MessageCircle, Mic, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Notice } from "@/components/ui/Field";
import { formatearBytes, type TipoElemento } from "@/lib/recuerdos";
import { borrarElemento, elegirFoto, moverElemento } from "./actions";

export type ItemLista = {
  id: string;
  tipo: TipoElemento;
  titulo: string | null;
  tamano: number;
  /** Miniatura de la foto o enlace al audio (expira). */
  url: string | null;
  resumen: string | null;
};

const iconos = { audio: Mic, chat: MessageCircle, texto: FileText } as const;
const nombres = { imagen: "Foto", audio: "Audio", chat: "Chat", texto: "Texto" } as const;

/** Lo que ya está guardado: ordenar, borrar y elegir la portada y la foto principal. */
export function Lista({
  tagId,
  items,
  portadaId,
  fotoId,
}: {
  tagId: string;
  items: ItemLista[];
  portadaId: string | null;
  fotoId: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const correr = (fn: () => Promise<{ ok: boolean; message: string }>) => {
    setError(null);
    setAviso(null);
    startTransition(async () => {
      const r = await fn();
      if (!r.ok) setError(r.message);
      else if (r.message) setAviso(r.message);
    });
  };

  if (items.length === 0) {
    return <p className="text-sm text-text-muted">Todavía no agregas nada. Empieza con unas fotos o un audio.</p>;
  }

  return (
    <>
      <p className="mb-3 text-sm text-text-muted">
        En cada foto puedes elegir cuál va de <strong className="text-text">portada</strong> (arriba, a lo ancho) y cuál
        es la <strong className="text-text">foto principal</strong> (en el círculo).
      </p>
      {error && (
        <div className="mb-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {aviso ?? ""}
      </p>
      <ol className="space-y-2" aria-busy={pending}>
        {items.map((it, i) => {
          const Icon = it.tipo === "imagen" ? null : iconos[it.tipo];
          const nombre = it.titulo ?? nombres[it.tipo];
          return (
            <li key={it.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-2.5">
              {it.tipo === "imagen" && it.url ? (
                <img src={it.url} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" loading="lazy" />
              ) : (
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-surface-2" aria-hidden="true">
                  {Icon && <Icon className="h-5 w-5" />}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{nombre}</p>
                <p className="truncate text-xs text-text-muted">
                  {it.resumen ?? nombres[it.tipo]}
                  {it.tamano > 0 ? ` · ${formatearBytes(it.tamano)}` : ""}
                </p>
                {it.tipo === "imagen" && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(
                      [
                        ["portada", "Portada", portadaId],
                        ["foto", "Foto principal", fotoId],
                      ] as const
                    ).map(([campo, label, actual]) => {
                      const elegida = actual === it.id;
                      return (
                        <button
                          key={campo}
                          type="button"
                          aria-pressed={elegida}
                          disabled={pending}
                          onClick={() => correr(() => elegirFoto({ tagId, itemId: elegida ? null : it.id, campo }))}
                          className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold disabled:opacity-50 ${
                            elegida ? "border-recuerdo bg-recuerdo text-ink" : "border-border text-text-muted hover:text-text"
                          }`}
                        >
                          {elegida && <Check className="h-3 w-3" aria-hidden="true" />}
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {it.tipo === "audio" && it.url && (
                  <audio controls preload="none" src={it.url} className="mt-1 h-8 w-full max-w-xs" />
                )}
              </div>
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  disabled={pending || i === 0}
                  onClick={() => correr(() => moverElemento({ tagId, id: it.id, dir: "arriba" }))}
                  className="grid h-11 w-9 place-items-center rounded-lg text-text-muted hover:text-text disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Subir {nombre}</span>
                </button>
                <button
                  type="button"
                  disabled={pending || i === items.length - 1}
                  onClick={() => correr(() => moverElemento({ tagId, id: it.id, dir: "abajo" }))}
                  className="grid h-11 w-9 place-items-center rounded-lg text-text-muted hover:text-text disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Bajar {nombre}</span>
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(`¿Borrar “${nombre}”? No se puede deshacer.`)) correr(() => borrarElemento({ tagId, id: it.id }));
                  }}
                  className="grid h-11 w-9 place-items-center rounded-lg text-text-muted hover:text-danger-text disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only">Borrar {nombre}</span>
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
