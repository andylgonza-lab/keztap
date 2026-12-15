"use client";

/* eslint-disable @next/next/no-img-element -- fotos privadas con enlace firmado que expira */
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Heart, ImageIcon, MessageCircle, Mic, Quote, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ElementoAbierto, RecuerdoAbierto } from "@/lib/recuerdos";
import { ChatView } from "./ChatView";

type Props = {
  data: RecuerdoAbierto;
  /** Ejemplo: fotos y audios son marcadores, no archivos reales. */
  demo?: boolean;
  /** compact: miniatura dentro del celular de la landing (sin interacción). */
  compact?: boolean;
};

type Foto = Extract<ElementoAbierto, { tipo: "imagen" }>;
type Audio = Extract<ElementoAbierto, { tipo: "audio" }>;
type ChatEl = Extract<ElementoAbierto, { tipo: "chat" }>;
type Texto = Extract<ElementoAbierto, { tipo: "texto" }>;

type Seccion = "fotos" | "audios" | "chats" | "textos";
const secciones: { key: Seccion; label: string; Icon: typeof ImageIcon }[] = [
  { key: "fotos", label: "Fotos", Icon: ImageIcon },
  { key: "audios", label: "Audios", Icon: Mic },
  { key: "chats", label: "Chats", Icon: MessageCircle },
  { key: "textos", label: "Textos", Icon: FileText },
];

/**
 * Un recuerdo como mini perfil: portada, foto principal, nombre y pestañas
 * (Fotos, Audios, Chats, Textos). Solo aparecen las pestañas que tienen algo.
 */
export function MemoryView({ data, demo = false, compact = false }: Props) {
  const baseId = useId();
  const grupos = {
    fotos: data.elementos.filter((e): e is Foto => e.tipo === "imagen"),
    audios: data.elementos.filter((e): e is Audio => e.tipo === "audio"),
    chats: data.elementos.filter((e): e is ChatEl => e.tipo === "chat"),
    textos: data.elementos.filter((e): e is Texto => e.tipo === "texto"),
  };
  const disponibles = secciones.filter((s) => grupos[s.key].length > 0);
  const [elegida, setElegida] = useState<Seccion | null>(null);
  const activa = disponibles.find((s) => s.key === elegida)?.key ?? disponibles[0]?.key ?? null;

  const portada = grupos.fotos.find((f) => f.id === data.portadaId) ?? null;
  const principal = grupos.fotos.find((f) => f.id === data.fotoId) ?? null;
  const Title = compact ? "p" : "h1";

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const idx = disponibles.findIndex((s) => s.key === activa);
    const next = disponibles[(idx + (e.key === "ArrowRight" ? 1 : disponibles.length - 1)) % disponibles.length]!;
    setElegida(next.key);
    document.getElementById(`${baseId}-tab-${next.key}`)?.focus();
  }

  return (
    <div className={compact ? "pb-4" : "pb-8"}>
      {/* Portada */}
      <div className={`relative overflow-hidden bg-gradient-to-br from-recuerdo/45 via-recuerdo/15 to-surface-2 ${compact ? "h-28" : "h-40 sm:h-52"}`}>
        {portada && <Imagen foto={portada} demo={demo} etiqueta={false} className="h-full w-full object-cover" />}
      </div>

      <div className={compact ? "px-4" : "px-5 sm:px-6"}>
        {/* Foto principal (o el corazón del producto) */}
        <div
          className={`relative mx-auto overflow-hidden rounded-full border-4 border-bg bg-recuerdo text-ink shadow-lg ${
            compact ? "-mt-9 h-18 w-18" : "-mt-14 h-28 w-28"
          }`}
        >
          {principal ? (
            <Imagen foto={principal} demo={demo} etiqueta={false} className="h-full w-full object-cover" />
          ) : (
            <span className="grid h-full w-full place-items-center" aria-hidden="true">
              <Heart className={compact ? "h-7 w-7" : "h-10 w-10"} />
            </span>
          )}
        </div>

        <div className="text-center">
          <Title className={`mt-3 font-display font-bold ${compact ? "text-base leading-snug" : "text-2xl"}`}>{data.titulo}</Title>
          {data.descripcion && !compact && <p className="mt-2 whitespace-pre-line text-text-muted">{data.descripcion}</p>}
        </div>

        {disponibles.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-border bg-surface px-4 py-5 text-center text-text-muted">
            Todavía no hay nada guardado aquí.
          </p>
        ) : (
          <>
            {/* Pestañas */}
            {compact ? (
              <div className="mt-4 flex gap-1 rounded-full border border-border bg-surface p-1 text-[0.7rem]">
                {disponibles.map(({ key, label }) => (
                  <span
                    key={key}
                    className={`flex-1 rounded-full py-1.5 text-center font-medium ${key === activa ? "bg-surface-2 text-text" : "text-text-muted"}`}
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : (
              disponibles.length > 1 && (
                <div
                  role="tablist"
                  aria-label="Qué quieres ver"
                  className="mt-6 grid gap-1 rounded-2xl border border-border bg-surface p-1"
                  style={{ gridTemplateColumns: `repeat(${disponibles.length}, minmax(0, 1fr))` }}
                >
                  {disponibles.map(({ key, label, Icon }) => {
                    const selected = key === activa;
                    return (
                      <button
                        key={key}
                        id={`${baseId}-tab-${key}`}
                        role="tab"
                        type="button"
                        aria-selected={selected}
                        aria-controls={`${baseId}-panel`}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => setElegida(key)}
                        onKeyDown={onKeyDown}
                        className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-xs font-semibold transition-colors sm:flex-row sm:gap-1.5 sm:text-sm ${
                          selected ? "bg-surface-2 text-text" : "text-text-muted hover:text-text"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {label} <span className="font-normal text-text-muted">{grupos[key].length}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )
            )}

            <div
              id={`${baseId}-panel`}
              role={!compact && disponibles.length > 1 ? "tabpanel" : undefined}
              aria-labelledby={!compact && disponibles.length > 1 ? `${baseId}-tab-${activa}` : undefined}
              className={compact ? "mt-3" : "mt-5"}
            >
              {activa === "fotos" && <Fotos fotos={grupos.fotos} demo={demo} compact={compact} />}
              {activa === "audios" && <Audios audios={grupos.audios} demo={demo} />}
              {activa === "chats" && <Chats chats={grupos.chats} />}
              {activa === "textos" && <Textos textos={grupos.textos} />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Una foto, o un marcador si es el ejemplo. */
function Imagen({ foto, demo, etiqueta = true, className = "" }: { foto: Foto; demo: boolean; etiqueta?: boolean; className?: string }) {
  if (demo || !foto.url) {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-recuerdo/35 to-surface-2 text-text-muted ${className}`}>
        <span className="flex flex-col items-center gap-1 text-xs">
          <ImageIcon className="h-6 w-6" aria-hidden="true" />
          {etiqueta && "Foto de ejemplo"}
        </span>
      </div>
    );
  }
  return <img src={foto.url} alt={foto.titulo ?? "Foto del recuerdo"} loading="lazy" className={className} />;
}

// ---------------------------------------------------------------------
// Fotos: cuadrícula y visor a pantalla completa
// ---------------------------------------------------------------------

function Fotos({ fotos, demo, compact }: { fotos: Foto[]; demo: boolean; compact: boolean }) {
  const [abierta, setAbierta] = useState<number | null>(null);

  if (compact) {
    return (
      <ul className="grid grid-cols-3 gap-1">
        {fotos.slice(0, 6).map((f) => (
          <li key={f.id}>
            <Imagen foto={f} demo={demo} etiqueta={false} className="aspect-square w-full rounded-lg object-cover" />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-3 gap-1.5 sm:gap-2" aria-label="Fotos">
        {fotos.map((f, i) => (
          <li key={f.id}>
            <button
              type="button"
              onClick={() => setAbierta(i)}
              className="block w-full overflow-hidden rounded-xl transition-opacity hover:opacity-90"
            >
              <Imagen foto={f} demo={demo} etiqueta={false} className="aspect-square w-full object-cover" />
              <span className="sr-only">Ver {f.titulo ?? `la foto ${i + 1}`} en grande</span>
            </button>
          </li>
        ))}
      </ul>
      {abierta !== null && (
        <VisorFotos fotos={fotos} indice={abierta} demo={demo} onCambiar={setAbierta} onCerrar={() => setAbierta(null)} />
      )}
    </>
  );
}

/** Visor accesible (diálogo nativo): flechas, deslizar con el dedo y Esc para cerrar. */
function VisorFotos({
  fotos,
  indice,
  demo,
  onCambiar,
  onCerrar,
}: {
  fotos: Foto[];
  indice: number;
  demo: boolean;
  onCambiar: (i: number) => void;
  onCerrar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const inicioX = useRef<number | null>(null);
  const foto = fotos[indice]!;
  const total = fotos.length;
  const ir = (paso: number) => onCambiar((indice + paso + total) % total);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const html = document.documentElement;
    const antes = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = antes;
    };
  }, []);

  function onKeyDown(e: KeyboardEvent<HTMLDialogElement>) {
    if (total < 2) return;
    if (e.key === "ArrowRight") ir(1);
    if (e.key === "ArrowLeft") ir(-1);
  }
  const onPointerDown = (e: PointerEvent) => {
    inicioX.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (inicioX.current === null || total < 2) return;
    const dx = e.clientX - inicioX.current;
    inicioX.current = null;
    if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1);
  };

  return (
    <dialog
      ref={ref}
      aria-label="Fotos del recuerdo"
      onClose={onCerrar}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-ink p-0 text-white backdrop:bg-ink"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <p className="text-sm" aria-live="polite">
            {indice + 1} de {total}
          </p>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10"
          >
            <X className="h-6 w-6" aria-hidden="true" />
            <span className="sr-only">Cerrar</span>
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 touch-pan-y items-center justify-center px-2" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
          {demo || !foto.url ? (
            <Imagen foto={foto} demo className="aspect-square w-full max-w-md rounded-2xl" />
          ) : (
            <img src={foto.url} alt={foto.titulo ?? `Foto ${indice + 1}`} className="max-h-full max-w-full rounded-lg object-contain select-none" draggable={false} />
          )}
          {total > 1 && (
            <>
              <button
                type="button"
                onClick={() => ir(-1)}
                className="absolute left-2 grid h-11 w-11 place-items-center rounded-full bg-ink/60 hover:bg-ink/80"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
                <span className="sr-only">Foto anterior</span>
              </button>
              <button
                type="button"
                onClick={() => ir(1)}
                className="absolute right-2 grid h-11 w-11 place-items-center rounded-full bg-ink/60 hover:bg-ink/80"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
                <span className="sr-only">Foto siguiente</span>
              </button>
            </>
          )}
        </div>

        <p className="min-h-12 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm">{foto.titulo ?? ""}</p>
      </div>
    </dialog>
  );
}

// ---------------------------------------------------------------------
// Audios: uno tras otro
// ---------------------------------------------------------------------

function Audios({ audios, demo }: { audios: Audio[]; demo: boolean }) {
  const refs = useRef<(HTMLAudioElement | null)[]>([]);

  /** Al empezar uno, se pausan los demás. */
  const alReproducir = (i: number) => refs.current.forEach((a, j) => j !== i && a && !a.paused && a.pause());
  /** Al terminar uno, sigue el siguiente. */
  const alTerminar = (i: number) => void refs.current[i + 1]?.play().catch(() => {});

  return (
    <ol className="space-y-3">
      {audios.map((a, i) => (
        <li key={a.id} className="rounded-2xl border border-border bg-surface p-4">
          <p className="flex items-center gap-2 font-semibold">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-recuerdo text-ink" aria-hidden="true">
              <Mic className="h-3.5 w-3.5" />
            </span>
            {a.titulo ?? `Audio ${i + 1}`}
          </p>
          {demo || !a.url ? (
            <div className="mt-3 flex h-11 items-center gap-3 rounded-full bg-surface-2 px-4 text-xs text-text-muted">
              <span className="h-1.5 flex-1 rounded-full bg-recuerdo/40" /> Audio de ejemplo
            </div>
          ) : (
            <audio
              ref={(el) => {
                refs.current[i] = el;
              }}
              controls
              preload="none"
              className="mt-3 w-full"
              onPlay={() => alReproducir(i)}
              onEnded={() => alTerminar(i)}
            >
              <source src={a.url} type={a.mime} />
              Tu navegador no puede reproducir este audio.
            </audio>
          )}
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------------
// Chats: lista y conversación
// ---------------------------------------------------------------------

function Chats({ chats }: { chats: ChatEl[] }) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const actual = chats.length === 1 ? chats[0]! : chats.find((c) => c.id === abierto);

  if (actual) {
    return (
      <div>
        {chats.length > 1 && (
          <button
            type="button"
            onClick={() => setAbierto(null)}
            className="mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Todos los chats
          </button>
        )}
        <ChatView chat={actual.chat} titulo={actual.titulo} />
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {chats.map((c) => (
        <li key={c.id}>
          <button
            type="button"
            onClick={() => setAbierto(c.id)}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-left hover:border-text/30"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-recuerdo text-ink" aria-hidden="true">
              <MessageCircle className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{c.titulo ?? "Chat de WhatsApp"}</span>
              <span className="block truncate text-sm text-text-muted">
                {c.chat.participantes.slice(0, 3).join(", ")} · {c.chat.mensajes.length.toLocaleString("es-CL")} mensajes
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Textos({ textos }: { textos: Texto[] }) {
  return (
    <div className="space-y-3">
      {textos.map((t) => (
        <blockquote key={t.id} className="rounded-2xl border border-border bg-surface p-4">
          <Quote className="h-4 w-4 text-text-muted" aria-hidden="true" />
          {t.titulo && <p className="mt-1 font-semibold">{t.titulo}</p>}
          <p className="mt-1 whitespace-pre-line">{t.texto}</p>
        </blockquote>
      ))}
    </div>
  );
}
