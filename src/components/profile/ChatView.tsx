"use client";

/* eslint-disable @next/next/no-img-element -- fotos privadas con enlace firmado que expira */
import { Download, FileIcon, ImageIcon, MessageCircle, Mic, Video } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { tipoAdjunto, type AdjuntoAbierto, type Chat } from "@/lib/recuerdos";
import { VisorFotos, type FotoVisor } from "./VisorFotos";

const POR_PAGINA = 150;

/** ¿Este navegador reproduce notas de voz de WhatsApp (Ogg Opus)? iPhone desde iOS 18.4. */
function useOpusSoportado() {
  return useSyncExternalStore(
    () => () => {},
    () => document.createElement("audio").canPlayType('audio/ogg; codecs="opus"') !== "",
    () => true,
  );
}

/**
 * Un chat de WhatsApp como conversación: burbujas y separadores por día.
 * Si son dos personas, la segunda va a la derecha; en grupos, todas a la
 * izquierda con su nombre. Si se subió "con archivos", muestra dentro de las
 * burbujas las fotos, los stickers y los audios (los videos no se guardan).
 */
export function ChatView({
  chat,
  titulo,
  adjuntos = {},
  compact = false,
}: {
  chat: Chat;
  titulo: string | null;
  adjuntos?: Record<string, AdjuntoAbierto>;
  compact?: boolean;
}) {
  // Se muestran los más recientes; "Ver mensajes anteriores" va sumando hacia atrás.
  const [visibles, setVisibles] = useState(compact ? 3 : POR_PAGINA);
  const [fotoAbierta, setFotoAbierta] = useState<number | null>(null);
  const opus = useOpusSoportado();
  const dos = chat.participantes.length === 2;
  const derecha = dos ? chat.participantes[1] : null;
  const desde = Math.max(0, chat.mensajes.length - visibles);
  const mensajes = chat.mensajes.slice(desde);

  // Todas las fotos del chat (sin stickers), para pasarlas en el visor.
  const fotos = useMemo<FotoVisor[]>(
    () =>
      chat.mensajes.flatMap((m) =>
        m.adjunto && adjuntos[m.adjunto]?.tipo === "imagen" && tipoAdjunto(m.adjunto) === "foto"
          ? [{ id: m.adjunto, titulo: m.texto.trim() || null, url: adjuntos[m.adjunto]!.url }]
          : [],
      ),
    [chat, adjuntos],
  );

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
      {/*
        Caja con scroll que parte abajo (en el último mensaje). flex-col-reverse
        deja el ancla abajo: al cargar mensajes anteriores arriba, la vista no salta.
      */}
      <div
        className={compact ? "mt-3" : "mt-3 -mr-2 flex max-h-[70vh] flex-col-reverse overflow-y-auto overscroll-contain pr-2"}
        tabIndex={compact ? undefined : 0}
        role={compact ? undefined : "region"}
        aria-label={compact ? undefined : "Mensajes, del más antiguo al más reciente"}
      >
      <div>
      {!compact && desde > 0 && (
        <button
          type="button"
          onClick={() => setVisibles((v) => v + POR_PAGINA)}
          className="mb-3 w-full rounded-xl border border-border py-2.5 text-sm font-semibold hover:border-text/40"
        >
          Ver mensajes anteriores ({desde.toLocaleString("es-CL")})
        </button>
      )}
      {!compact && chat.recortado && desde === 0 && (
        <p className="mb-3 text-center text-xs text-text-muted">
          Mostramos los últimos {chat.mensajes.length.toLocaleString("es-CL")} mensajes. El archivo completo está en
          &quot;Descargar todo&quot;.
        </p>
      )}
      <ol className="space-y-1.5">
        {mensajes.map((m, i) => {
          const nuevoDia = i === 0 || mensajes[i - 1]!.fecha !== m.fecha;
          const mio = derecha !== null && m.autor === derecha;
          const nombre = !dos && m.autor && (i === 0 || mensajes[i - 1]!.autor !== m.autor || nuevoDia);
          const sticker = m.adjunto && tipoAdjunto(m.adjunto) === "sticker" && adjuntos[m.adjunto];
          const texto = m.texto.trim();
          return (
            <li key={i}>
              {nuevoDia && !compact && (
                <p className="my-2 text-center">
                  <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs text-text-muted">{m.fecha}</span>
                </p>
              )}
              {m.autor === null ? (
                <p className="mx-auto max-w-[90%] text-center text-xs text-text-muted">{texto}</p>
              ) : (
                <div className={`flex ${mio ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl text-sm ${
                      sticker ? "px-1 py-1" : `px-3 py-2 ${mio ? "rounded-br-md bg-recuerdo/20" : "rounded-bl-md bg-surface-2"}`
                    }`}
                  >
                    {nombre && <p className="text-xs font-semibold text-text-muted">{m.autor}</p>}
                    {dos && <span className="sr-only">{m.autor}: </span>}
                    {m.adjunto && (
                      <Adjunto
                        nombre={m.adjunto}
                        adjunto={adjuntos[m.adjunto]}
                        opus={opus}
                        onAbrirFoto={() => setFotoAbierta(fotos.findIndex((f) => f.id === m.adjunto))}
                      />
                    )}
                    {texto && <p className={`whitespace-pre-line break-words ${m.adjunto ? "mt-1.5" : ""}`}>{texto}</p>}
                    <p className="mt-0.5 text-right text-[0.7rem] text-text-muted">{m.hora}</p>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      </div>
      </div>
      {fotoAbierta !== null && fotoAbierta >= 0 && (
        <VisorFotos fotos={fotos} indice={fotoAbierta} onCambiar={setFotoAbierta} onCerrar={() => setFotoAbierta(null)} />
      )}
    </section>
  );
}

/** Foto, sticker o audio dentro de una burbuja; o un aviso si no se guardó. */
function Adjunto({
  nombre,
  adjunto,
  opus,
  onAbrirFoto,
}: {
  nombre: string;
  adjunto: AdjuntoAbierto | undefined;
  opus: boolean;
  onAbrirFoto: () => void;
}) {
  const tipo = tipoAdjunto(nombre);

  if (adjunto?.tipo === "imagen" && tipo === "sticker") {
    return adjunto.url ? (
      <img src={adjunto.url} alt="Sticker" loading="lazy" className="h-28 w-28 object-contain" />
    ) : (
      <span className="grid h-24 w-24 place-items-center rounded-2xl bg-recuerdo/15 text-3xl" aria-label="Sticker de ejemplo">
        😊
      </span>
    );
  }

  if (adjunto?.tipo === "imagen") {
    return (
      <button type="button" onClick={onAbrirFoto} className="-mx-1 mt-1 block overflow-hidden rounded-xl">
        {adjunto.url ? (
          <img src={adjunto.url} alt="Foto del chat" loading="lazy" className="h-56 w-56 max-w-full object-cover" />
        ) : (
          <span className="grid h-56 w-56 max-w-full place-items-center bg-gradient-to-br from-recuerdo/35 to-surface-2 text-text-muted">
            <ImageIcon className="h-7 w-7" aria-hidden="true" />
          </span>
        )}
        <span className="sr-only">Ver la foto en grande</span>
      </button>
    );
  }

  if (adjunto?.tipo === "audio") {
    if (!adjunto.url) {
      return (
        <span className="mt-1 flex h-10 w-56 max-w-full items-center gap-2 rounded-full bg-surface px-3 text-xs text-text-muted">
          <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="h-1.5 flex-1 rounded-full bg-recuerdo/40" /> Nota de voz
        </span>
      );
    }
    const esOpus = adjunto.mime === "audio/ogg";
    return (
      <span className="mt-1 block">
        <audio controls preload="none" className="h-10 w-64 max-w-full">
          <source src={adjunto.url} type={adjunto.mime} />
        </audio>
        {esOpus && !opus && (
          <a
            href={adjunto.url}
            download={nombre}
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Tu celular no puede reproducirlo aquí: descárgalo
          </a>
        )}
      </span>
    );
  }

  // No se guardó: videos (nunca), documentos, o archivos que no se eligieron al subir.
  const Icon = tipo === "video" ? Video : tipo === "audio" ? Mic : tipo === "foto" || tipo === "sticker" ? ImageIcon : FileIcon;
  const texto =
    tipo === "video"
      ? "Video no incluido"
      : tipo === "audio"
        ? "Audio no incluido"
        : tipo === "foto"
          ? "Foto no incluida"
          : tipo === "sticker"
            ? "Sticker no incluido"
            : "Archivo no incluido";
  return (
    <span className="flex items-center gap-1.5 text-xs text-text-muted italic">
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {texto}
    </span>
  );
}
