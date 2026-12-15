"use client";

import { Car, ChevronRight, Heart, HeartPulse, IdCard, PawPrint, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { inputClasses } from "@/components/ui/Field";
import { productColors, type ProductKind } from "@/config/design-tokens";

type Tono = "ok" | "info" | "alerta";

export type Mosaico = {
  id: string;
  tipo: ProductKind;
  /** "Pulsera SOS", "Recuerdos"… */
  label: string;
  /** Nombre que puso la persona (o "Sin datos todavía"). */
  nombre: string;
  /** Lo más importante de esa tarjeta, en pocas palabras. */
  aviso: { texto: string; tono: Tono };
  /** Dato chico de apoyo, por ejemplo "Hasta el 15 dic. 2029". */
  extra?: string;
  /** Todo lo que hoy muestra la tarjeta: editar, ver página, búsqueda, perdida… */
  detalle: ReactNode;
};

const orden: ProductKind[] = ["presentacion", "sos", "mascota", "conductor", "recuerdo"];

const iconos: Record<ProductKind, typeof IdCard> = {
  presentacion: IdCard,
  sos: HeartPulse,
  mascota: PawPrint,
  conductor: Car,
  recuerdo: Heart,
};

/** Cómo se cuentan varias del mismo tipo: "3 placas", "2 pulseras"… */
const plural: Record<ProductKind, [string, string]> = {
  presentacion: ["tarjeta", "tarjetas"],
  sos: ["pulsera", "pulseras"],
  mascota: ["placa", "placas"],
  conductor: ["tarjeta", "tarjetas"],
  recuerdo: ["recuerdo", "recuerdos"],
};

const puntos = { ok: "bg-semaforo-verde", info: "bg-semaforo-amarillo", alerta: "bg-semaforo-rojo" } as const;
const peso: Record<Tono, number> = { alerta: 0, info: 1, ok: 2 };
const colorTexto = (t: Tono) => (t === "alerta" ? "text-danger-text" : t === "info" ? "text-text" : "text-text-muted");

/** Desde cuántas tarjetas de un tipo aparece el buscador. */
const CON_BUSCADOR = 8;

type Grupo = { tipo: ProductKind; label: string; items: Mosaico[]; aviso: Mosaico["aviso"] };

function avisoDelGrupo(tipo: ProductKind, items: Mosaico[]): Mosaico["aviso"] {
  if (items.length === 1) return items[0]!.aviso;
  const peor = items.reduce<Tono>((t, i) => (peso[i.aviso.tono] < peso[t] ? i.aviso.tono : t), "ok");
  if (peor === "ok") return { texto: tipo === "recuerdo" ? "Todos funcionando" : "Todas funcionando", tono: "ok" };
  const n = items.filter((i) => i.aviso.tono !== "ok").length;
  if (n === 1) {
    const una = items.find((i) => i.aviso.tono !== "ok")!;
    return { texto: `${una.nombre}: ${una.aviso.texto.charAt(0).toLowerCase()}${una.aviso.texto.slice(1)}`, tono: peor };
  }
  return { texto: `${n} necesitan tu atención`, tono: peor };
}

/**
 * Tus tarjetas como mosaico: una caja por tipo de producto (máximo 5), de a 2
 * en el celular y de a 3 en pantallas grandes. Si tienes una sola de ese tipo,
 * al tocarla se abren sus opciones; si tienes varias, se abre una lista corta
 * con las que necesitan atención primero.
 */
export function TarjetasPanel({ items, inicial }: { items: Mosaico[]; inicial?: string | null }) {
  const baseId = useId();
  const grupos = useMemo<Grupo[]>(
    () =>
      orden
        .map((tipo) => {
          const delTipo = items
            .filter((i) => i.tipo === tipo)
            .map((it, n) => ({ it, n }))
            .sort((a, b) => peso[a.it.aviso.tono] - peso[b.it.aviso.tono] || a.n - b.n)
            .map(({ it }) => it);
          return delTipo.length
            ? { tipo, label: delTipo[0]!.label, items: delTipo, aviso: avisoDelGrupo(tipo, delTipo) }
            : null;
        })
        .filter((g): g is Grupo => g !== null),
    [items],
  );

  const deInicio = items.find((i) => i.id === inicial);
  const [tipoElegido, setTipoElegido] = useState<ProductKind | null>(
    deInicio?.tipo ?? (grupos.length === 1 ? grupos[0]!.tipo : null),
  );
  const [elegida, setElegida] = useState<string | null>(
    deInicio?.id ?? (items.length === 1 ? items[0]!.id : null),
  );
  const [buscar, setBuscar] = useState("");
  const [tocada, setTocada] = useState(false);
  const detalleRef = useRef<HTMLDivElement>(null);

  const grupo = grupos.find((g) => g.tipo === tipoElegido) ?? null;
  const varias = (grupo?.items.length ?? 0) > 1;
  const actual = grupo?.items.find((i) => i.id === elegida) ?? (grupo && !varias ? grupo.items[0]! : null);

  const filtradas = useMemo(() => {
    if (!grupo) return [];
    const q = buscar.trim().toLocaleLowerCase("es-CL");
    return q ? grupo.items.filter((i) => i.nombre.toLocaleLowerCase("es-CL").includes(q)) : grupo.items;
  }, [grupo, buscar]);

  // Al elegir algo, se acerca la vista a lo que se abrió (útil en el celular).
  useEffect(() => {
    if (!tocada || !grupo || !detalleRef.current) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    detalleRef.current.scrollIntoView({ block: "nearest", behavior: quieto ? "auto" : "smooth" });
  }, [grupo, actual, tocada]);

  const color = grupo ? productColors[grupo.tipo] : undefined;

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {grupos.map((g) => {
          const Icon = iconos[g.tipo];
          const c = productColors[g.tipo];
          const activa = g.tipo === tipoElegido;
          const una = g.items.length === 1;
          return (
            <li key={g.tipo}>
              <button
                type="button"
                aria-pressed={activa}
                aria-controls={`${baseId}-detalle`}
                onClick={() => {
                  setTocada(true);
                  setBuscar("");
                  setTipoElegido(activa ? null : g.tipo);
                  setElegida(una ? g.items[0]!.id : null);
                }}
                className={`flex h-full w-full flex-col gap-3 rounded-2xl border-[1.5px] p-3.5 text-left backdrop-blur transition-colors sm:p-4 ${
                  activa ? "bg-surface-2" : "border-border bg-surface/80 hover:border-text/30"
                }`}
                style={activa ? { borderColor: c } : undefined}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-ink" style={{ background: c }} aria-hidden="true">
                    <Icon className="h-5 w-5" />
                  </span>
                  {!una && (
                    <span className="rounded-full border border-border px-2 py-0.5 text-xs font-semibold tabular-nums">
                      {g.items.length}
                    </span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-sm leading-snug font-semibold">{g.label}</span>
                  <span className="mt-0.5 block truncate text-xs text-text-muted">
                    {una ? g.items[0]!.nombre : `${g.items.length} ${plural[g.tipo][1]}`}
                  </span>
                  {una && g.items[0]!.extra && <span className="mt-0.5 block truncate text-xs text-text-muted">{g.items[0]!.extra}</span>}
                </span>
                <span className={`mt-auto flex items-start gap-1.5 text-xs leading-snug font-medium ${colorTexto(g.aviso.tono)}`}>
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${puntos[g.aviso.tono]}`} aria-hidden="true" />
                  <span className="line-clamp-2">{g.aviso.texto}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div id={`${baseId}-detalle`} ref={detalleRef} aria-live="polite" className="scroll-mt-24">
        {grupo ? (
          <section
            aria-label={varias ? `${grupo.label}: ${grupo.items.length} ${plural[grupo.tipo][1]}` : `${grupo.label}: ${actual?.nombre ?? ""}`}
            className="mt-4 rounded-[1.5rem] border-[1.5px] bg-surface/80 p-5 backdrop-blur"
            style={{ borderColor: color }}
          >
            {varias && (
              <>
                <h3 className="font-semibold">
                  {grupo.label} <span className="font-normal text-text-muted">· {grupo.items.length} {plural[grupo.tipo][1]}</span>
                </h3>
                {grupo.items.length > CON_BUSCADOR && (
                  <div className="relative mt-3">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
                    <label htmlFor={`${baseId}-buscar`} className="sr-only">
                      Buscar por nombre
                    </label>
                    <input
                      id={`${baseId}-buscar`}
                      type="search"
                      value={buscar}
                      onChange={(e) => setBuscar(e.target.value)}
                      placeholder="Buscar por nombre"
                      maxLength={60}
                      className={`${inputClasses} h-11 pl-9`}
                    />
                  </div>
                )}
                <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border">
                  {filtradas.map((it) => {
                    const abierta = it.id === actual?.id;
                    return (
                      <li key={it.id}>
                        <button
                          type="button"
                          aria-expanded={abierta}
                          onClick={() => {
                            setTocada(true);
                            setElegida(abierta ? null : it.id);
                          }}
                          className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                            abierta ? "bg-surface-2" : "hover:bg-surface-2/60"
                          }`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{it.nombre}</span>
                            <span className={`mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs font-medium ${colorTexto(it.aviso.tono)}`}>
                              <span className={`h-2 w-2 shrink-0 rounded-full ${puntos[it.aviso.tono]}`} aria-hidden="true" />
                              {it.aviso.texto}
                              {it.extra && <span className="font-normal text-text-muted">· {it.extra}</span>}
                            </span>
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 text-text-muted transition-transform ${abierta ? "rotate-90" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                        {abierta && <div className="border-t border-border p-4 sm:p-5">{it.detalle}</div>}
                      </li>
                    );
                  })}
                  {filtradas.length === 0 && <li className="px-4 py-3 text-sm text-text-muted">No hay ninguna con ese nombre.</li>}
                </ul>
              </>
            )}
            {!varias && actual?.detalle}
          </section>
        ) : (
          grupos.length > 1 && <p className="mt-3 text-sm text-text-muted">Toca una caja para ver tus tarjetas y sus opciones.</p>
        )}
      </div>
    </div>
  );
}
