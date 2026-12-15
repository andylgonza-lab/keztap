"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";
import type { Chat } from "@/lib/recuerdos";

const POR_PAGINA = 150;

/**
 * Un chat de WhatsApp como conversación: burbujas y separadores por día.
 * Si son dos personas, la segunda va a la derecha; en grupos, todas a la
 * izquierda con su nombre.
 */
export function ChatView({ chat, titulo, compact = false }: { chat: Chat; titulo: string | null; compact?: boolean }) {
  const [visibles, setVisibles] = useState(compact ? 3 : POR_PAGINA);
  const dos = chat.participantes.length === 2;
  const derecha = dos ? chat.participantes[1] : null;
  const mensajes = chat.mensajes.slice(0, visibles);

  return (
    <section aria-label={titulo ?? "Chat"} className="rounded-2xl border border-border bg-surface p-4">
      <p className="flex items-center gap-2 font-semibold">
        <MessageCircle className="h-4 w-4" aria-hidden="true" /> {titulo ?? "Chat de WhatsApp"}
      </p>
      {!compact && (
        <p className="text-xs text-text-muted">
          {chat.participantes.slice(0, 4).join(", ")}
          {chat.participantes.length > 4 ? ` y ${chat.participantes.length - 4} más` : ""}
        </p>
      )}
      <ol className="mt-3 space-y-1.5">
        {mensajes.map((m, i) => {
          const nuevoDia = i === 0 || mensajes[i - 1]!.fecha !== m.fecha;
          const mio = derecha !== null && m.autor === derecha;
          const nombre = !dos && m.autor && (i === 0 || mensajes[i - 1]!.autor !== m.autor || nuevoDia);
          return (
            <li key={i}>
              {nuevoDia && !compact && (
                <p className="my-2 text-center">
                  <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-text-muted">{m.fecha}</span>
                </p>
              )}
              {m.autor === null ? (
                <p className="mx-auto max-w-[90%] text-center text-xs text-text-muted">{m.texto}</p>
              ) : (
                <div className={`flex ${mio ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                      mio ? "rounded-br-md bg-recuerdo/20" : "rounded-bl-md bg-surface-2"
                    }`}
                  >
                    {nombre && <p className="text-xs font-semibold text-text-muted">{m.autor}</p>}
                    {dos && <span className="sr-only">{m.autor}: </span>}
                    <p className="whitespace-pre-line break-words">{m.texto}</p>
                    <p className="mt-0.5 text-right text-[0.7rem] text-text-muted">{m.hora}</p>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {!compact && visibles < chat.mensajes.length && (
        <button
          type="button"
          onClick={() => setVisibles((v) => v + POR_PAGINA)}
          className="mt-3 w-full rounded-xl border border-border py-2.5 text-sm font-semibold hover:border-text/40"
        >
          Ver más mensajes ({(chat.mensajes.length - visibles).toLocaleString("es-CL")})
        </button>
      )}
      {!compact && chat.recortado && visibles >= chat.mensajes.length && (
        <p className="mt-3 text-center text-xs text-text-muted">
          Mostramos los primeros {chat.mensajes.length.toLocaleString("es-CL")} mensajes. El archivo completo está en
          &quot;Descargar todo&quot;.
        </p>
      )}
    </section>
  );
}
