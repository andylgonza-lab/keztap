import { HandHeart, HeartPulse, PhoneCall, Search } from "lucide-react";
import { demoSos } from "@/content/demo";
import { phoneDigits } from "@/lib/phone";
import { comoAyudarOpciones, sosCampoLabel, type SosData } from "@/lib/sos";
import { SosContacts } from "./SosContacts";

/** Datos de ejemplo (ficticios) en el formato de la página real. */
const demoData: SosData = {
  nombre: demoSos.nombre,
  edad: demoSos.edad,
  grupo_sanguineo: demoSos.grupoSanguineo,
  alergias: demoSos.alergias,
  condiciones_medicas: demoSos.condiciones,
  medicamentos: demoSos.medicamentos,
  contactos: demoSos.contactos.map((c) => ({ ...c })),
};

/** Números de emergencia de Chile. */
const emergencias = [
  { numero: "131", nombre: "Ambulancia (SAMU)" },
  { numero: "132", nombre: "Bomberos" },
  { numero: "133", nombre: "Carabineros" },
] as const;

type Props = {
  /** Datos a mostrar. Por defecto, el ejemplo ficticio. */
  data?: SosData;
  /** compact: miniatura dentro del celular de la landing (no interactiva). */
  compact?: boolean;
  /** live: página real de una pulsera (botones que llaman de verdad). */
  live?: boolean;
};

const fechaHora = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  dateStyle: "long",
  timeStyle: "short",
});

/** Vista de emergencia de una pulsera SOS. El rojo se usa solo aquí: es una emergencia. */
export function SosProfileView({ data = demoData, compact = false, live = false }: Props) {
  const s = data;
  const interactive = live && !compact;
  const text = compact ? "text-[11px]" : "text-sm";
  const Name = interactive ? "h1" : "p";
  const salud = (
    ["grupo_sanguineo", "alergias", "condiciones_medicas", "medicamentos", "prevision_salud", "notas"] as const
  ).filter((k) => s[k]);
  const shown = compact ? salud.slice(0, 3) : salud;
  const ayudar = (s.como_ayudar ?? []).filter((k) => k in comoAyudarOpciones);
  const hayAyuda = !compact && (ayudar.length > 0 || Boolean(s.como_ayudar_texto));
  const buscando = interactive && s.buscando_desde ? new Date(s.buscando_desde) : null;
  const primero = s.contactos[0];
  // Rojo solo si la familia la está buscando; si no, un verde azulado que transmite calma.
  const alerta = buscando !== null && !Number.isNaN(buscando.getTime());
  const tono = alerta
    ? { solido: "bg-danger", borde: "border-danger/60", suave: "border-danger/40 bg-danger/10" }
    : { solido: "bg-calma", borde: "border-calma/60", suave: "border-calma/40 bg-calma/10" };

  return (
    <div className={compact ? "px-4 pt-8 pb-4" : "px-5 pt-8 pb-8 sm:px-6"}>
      {alerta && (
        <section role="alert" className="mb-4 rounded-2xl border-2 border-danger bg-danger/15 p-5">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
            <Search className="h-4 w-4" aria-hidden="true" /> Persona perdida
          </p>
          <p className="mt-1 font-display text-xl font-bold">
            Su familia está buscando a {s.nombre ?? "esta persona"}. Por favor, llama ahora.
          </p>
          <p className="mt-1 text-sm text-text-muted">La buscan desde el {fechaHora.format(buscando!)}.</p>
          {primero && (
            <a
              href={`tel:+${phoneDigits(primero.telefono)}`}
              className="mt-4 flex h-14 items-center justify-center gap-2 rounded-xl bg-danger px-4 text-lg font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc"
            >
              <PhoneCall className="h-5 w-5" aria-hidden="true" /> Llamar a {primero.nombre}
              {primero.relacion && <span className="font-semibold">({primero.relacion})</span>}
            </a>
          )}
        </section>
      )}
      <div className={`rounded-2xl ${tono.solido} text-ink ${compact ? "p-3" : "p-5"}`}>
        <p className={`flex items-center gap-2 font-bold uppercase tracking-wide ${compact ? "text-[10px]" : "text-xs"}`}>
          <HeartPulse className="h-4 w-4" aria-hidden="true" /> Información de emergencia
        </p>
        {s.nombre && <Name className={`mt-1 font-display font-bold ${compact ? "text-base" : "text-2xl"}`}>{s.nombre}</Name>}
        {s.edad !== undefined && <p className={compact ? "text-[11px]" : "text-sm"}>{s.edad} años</p>}
      </div>

      {interactive && (
        <section aria-labelledby="sos-urgencias" className="mt-4">
          <h2 id="sos-urgencias" className="text-sm font-semibold">
            Si es grave, llama primero:
          </h2>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {emergencias.map((e) => (
              <li key={e.numero}>
                <a
                  href={`tel:${e.numero}`}
                  className={`flex h-full flex-col items-center justify-center rounded-xl border-[1.5px] ${tono.borde} px-1 py-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc`}
                >
                  <span className="font-display text-xl font-bold">{e.numero}</span>
                  <span className="text-[11px] leading-tight text-text-muted">{e.nombre}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hayAyuda && (
        <section aria-labelledby="sos-ayudar" className={`mt-4 rounded-2xl border-[1.5px] ${tono.borde} p-4`}>
          <h2 id="sos-ayudar" className="flex items-center gap-2 text-sm font-semibold">
            <HandHeart className="h-4 w-4" aria-hidden="true" /> {sosCampoLabel.como_ayudar}
          </h2>
          {ayudar.length > 0 && (
            <ul className="mt-2 space-y-1.5 text-sm">
              {ayudar.map((k) => (
                <li key={k} className="flex gap-2">
                  <span aria-hidden="true">•</span>
                  {comoAyudarOpciones[k]}
                </li>
              ))}
            </ul>
          )}
          {s.como_ayudar_texto && <p className="mt-2 text-sm whitespace-pre-line break-words">{s.como_ayudar_texto}</p>}
        </section>
      )}

      {shown.length > 0 && (
        <dl className={`mt-3 grid grid-cols-2 gap-2 ${text}`}>
          {shown.map((k) => (
            <Item
              key={k}
              label={sosCampoLabel[k]}
              value={s[k]!}
              compact={compact}
              wide={k !== "grupo_sanguineo" && k !== "prevision_salud"}
            />
          ))}
        </dl>
      )}

      {s.contactos.length > 0 && (
        <>
          {interactive ? (
            <h2 className={`mt-5 font-semibold ${text}`}>Avisa a su familia</h2>
          ) : (
            <p className={`mt-4 font-semibold ${text}`}>Contactos de emergencia</p>
          )}
          <div className="mt-2">
            {interactive ? (
              <SosContacts contactos={s.contactos} nombre={s.nombre} alerta={alerta} />
            ) : (
              <ul className="space-y-2">
                {s.contactos.map((c) => (
                  <li
                    key={c.nombre}
                    className={`flex items-center justify-between rounded-xl border ${tono.suave} ${
                      compact ? "px-3 py-1.5 text-[11px]" : "px-4 py-3 text-sm"
                    }`}
                  >
                    <span>
                      <span className="font-semibold">{c.nombre}</span>{" "}
                      {c.relacion && <span className="text-text-muted">· {c.relacion}</span>}
                    </span>
                    <span
                      className={`flex items-center gap-1 rounded-full ${tono.solido} px-2.5 py-1 font-semibold text-ink`}
                      aria-disabled="true"
                    >
                      <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" /> Llamar
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {interactive && (
        <p className="mt-6 text-xs text-text-muted">
          Esta información la escribió la persona o su familia. Ayuda, pero no reemplaza la atención de emergencia.
        </p>
      )}
    </div>
  );
}

function Item({ label, value, compact, wide }: { label: string; value: string; compact: boolean; wide?: boolean }) {
  return (
    <div className={`rounded-xl bg-surface-2/70 ${compact ? "px-2.5 py-1.5" : "px-4 py-3"} ${wide ? "col-span-2" : ""}`}>
      <dt className="text-text-muted">{label}</dt>
      <dd className="font-semibold break-words whitespace-pre-line">{value}</dd>
    </div>
  );
}
