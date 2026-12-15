/* eslint-disable @next/next/no-img-element -- la foto viene de Supabase Storage y se muestra tal cual */
import { Gift, PawPrint, PhoneCall, Search } from "lucide-react";
import { demoPet, especieLabel, type PetData } from "@/lib/mascota";
import { phoneDigits } from "@/lib/phone";
import { SosContacts } from "./SosContacts";

const fechaHora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long", timeStyle: "short" });

type Props = {
  /** Datos a mostrar. Por defecto, el ejemplo ficticio. */
  data?: PetData;
  /** compact: miniatura dentro del celular de la landing (no interactiva). */
  compact?: boolean;
  /** live: página real de una placa (botones que llaman de verdad). */
  live?: boolean;
};

/**
 * Página de una placa de mascota. Habla en primera persona ("Me llamo Toby"),
 * en violeta (color del producto). En modo búsqueda: aviso rojo y botón para llamar.
 */
export function PetProfileView({ data = demoPet, compact = false, live = false }: Props) {
  const p = data;
  const interactive = live && !compact;
  const Name = interactive ? "h1" : "p";
  const buscando = interactive && p.buscando_desde ? new Date(p.buscando_desde) : null;
  const alerta = buscando !== null && !Number.isNaN(buscando.getTime());
  const primero = p.contactos[0];
  const quien = [p.especie ? especieLabel[p.especie] : null, p.raza, p.sexo === "macho" ? "Macho" : p.sexo === "hembra" ? "Hembra" : null]
    .filter(Boolean)
    .join(" · ");
  const detalles = [
    { label: "Cómo soy", value: p.color },
    { label: "Vivo en", value: p.sector },
    { label: "Ten en cuenta", value: p.cuidados },
    { label: "Mi salud", value: p.salud },
    { label: "Microchip", value: p.tiene_microchip === true ? "Tengo microchip: un veterinario puede leerlo." : undefined },
  ].filter((d): d is { label: string; value: string } => Boolean(d.value));
  const shown = compact ? detalles.slice(0, 2) : detalles;

  return (
    <div className={compact ? "px-4 pt-8 pb-4" : "px-5 pt-8 pb-8 sm:px-6"}>
      {alerta && (
        <section role="alert" className="mb-4 rounded-2xl border-2 border-danger bg-danger/15 p-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
            <Search className="h-4 w-4" aria-hidden="true" /> Mascota perdida
          </p>
          <p className="mt-1 font-display text-xl font-bold">
            ¡Me perdí! Mi familia me está buscando. Por favor, avísales ahora.
          </p>
          <p className="mt-1 text-sm text-text-muted">Me buscan desde el {fechaHora.format(buscando!)}.</p>
          {primero && (
            <a
              href={`tel:+${phoneDigits(primero.telefono)}`}
              className="mt-4 flex h-14 items-center justify-center gap-2 rounded-xl bg-danger px-4 text-lg font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" /> Llamar a {primero.nombre}
            </a>
          )}
        </section>
      )}

      <div className={`rounded-2xl bg-mascota text-ink ${compact ? "p-3" : "p-5"}`}>
        <div className="flex items-center gap-4">
          {p.fotoUrl ? (
            <img
              src={p.fotoUrl}
              alt={p.nombre ? `Foto de ${p.nombre}` : "Foto de la mascota"}
              width={compact ? 56 : 88}
              height={compact ? 56 : 88}
              className={`${compact ? "h-14 w-14" : "h-22 w-22"} shrink-0 rounded-full border-2 border-ink/20 object-cover`}
            />
          ) : (
            <span
              className={`${compact ? "h-14 w-14" : "h-22 w-22"} grid shrink-0 place-items-center rounded-full bg-ink/10`}
              aria-hidden="true"
            >
              <PawPrint className={compact ? "h-6 w-6" : "h-9 w-9"} />
            </span>
          )}
          <div className="min-w-0">
            <Name className={`font-display font-bold break-words ${compact ? "text-base" : "text-2xl"}`}>
              ¡Hola! Me llamo {p.nombre ?? "…"}
            </Name>
            {quien && <p className={compact ? "text-[11px]" : "text-sm"}>{quien}</p>}
          </div>
        </div>
      </div>

      {p.recompensa && !compact && (
        <p className="mt-3 flex items-center gap-2 rounded-xl border-[1.5px] border-mascota/60 px-4 py-3 text-sm font-semibold">
          <Gift className="h-4 w-4 shrink-0" aria-hidden="true" /> Mi familia ofrece una recompensa a quien me ayude a volver.
        </p>
      )}

      {shown.length > 0 && (
        <dl className={`mt-3 space-y-2 ${compact ? "text-[11px]" : "text-sm"}`}>
          {shown.map((d) => (
            <div key={d.label} className={`rounded-xl bg-surface-2/70 ${compact ? "px-2.5 py-1.5" : "px-4 py-3"}`}>
              <dt className="text-text-muted">{d.label}</dt>
              <dd className="font-semibold break-words whitespace-pre-line">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {p.contactos.length > 0 && (
        <>
          {interactive ? (
            <h2 className="mt-5 text-sm font-semibold">¿Me encontraste? Avísale a mi familia</h2>
          ) : (
            <p className={`mt-4 font-semibold ${compact ? "text-[11px]" : "text-sm"}`}>Mi familia</p>
          )}
          <div className="mt-2">
            {interactive ? (
              <SosContacts contactos={p.contactos} nombre={p.nombre} alerta={alerta} objeto="placa" />
            ) : (
              <ul className="space-y-2">
                {p.contactos.map((c) => (
                  <li
                    key={c.nombre}
                    className={`flex items-center justify-between rounded-xl border border-mascota/40 bg-mascota/10 ${
                      compact ? "px-3 py-1.5 text-[11px]" : "px-4 py-3 text-sm"
                    }`}
                  >
                    <span>
                      <span className="font-semibold">{c.nombre}</span>{" "}
                      {c.relacion && <span className="text-text-muted">· {c.relacion}</span>}
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-mascota px-2.5 py-1 font-semibold text-ink" aria-disabled="true">
                      <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" /> Llamar
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {interactive && <p className="mt-6 text-center text-sm text-text-muted">Gracias por ayudarme a volver a casa.</p>}
    </div>
  );
}
