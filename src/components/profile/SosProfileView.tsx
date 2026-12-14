import { HeartPulse, PhoneCall } from "lucide-react";
import { demoSos } from "@/content/demo";

/** Vista de emergencia de una pulsera SOS con datos de demostración. */
export function SosProfileView({ compact = false }: { compact?: boolean }) {
  const s = demoSos;
  const text = compact ? "text-[11px]" : "text-sm";
  return (
    <div className={compact ? "px-4 pt-8 pb-4" : "px-6 pt-10 pb-8"}>
      <div className={`rounded-2xl bg-danger text-ink ${compact ? "p-3" : "p-5"}`}>
        <p className={`flex items-center gap-2 font-bold uppercase tracking-wide ${compact ? "text-[10px]" : "text-xs"}`}>
          <HeartPulse className="h-4 w-4" aria-hidden="true" /> Información de emergencia
        </p>
        <p className={`mt-1 font-display font-bold ${compact ? "text-base" : "text-2xl"}`}>{s.nombre}</p>
        <p className={compact ? "text-[11px]" : "text-sm"}>{s.edad} años</p>
      </div>

      <dl className={`mt-3 grid grid-cols-2 gap-2 ${text}`}>
        <Item label="Grupo sanguíneo" value={s.grupoSanguineo} compact={compact} />
        <Item label="Alergias" value={s.alergias} compact={compact} />
        <Item label="Condiciones" value={s.condiciones} compact={compact} wide />
        {!compact && <Item label="Medicamentos" value={s.medicamentos} compact={compact} wide />}
      </dl>

      <p className={`mt-4 font-semibold ${text}`}>Contactos de emergencia</p>
      <ul className="mt-2 space-y-2">
        {s.contactos.map((c) => (
          <li
            key={c.nombre}
            className={`flex items-center justify-between rounded-xl border border-danger/40 bg-danger/10 ${
              compact ? "px-3 py-1.5 text-[11px]" : "px-4 py-3 text-sm"
            }`}
          >
            <span>
              <span className="font-semibold">{c.nombre}</span>{" "}
              <span className="text-text-muted">· {c.relacion}</span>
            </span>
            <span className="flex items-center gap-1 rounded-full bg-danger px-2.5 py-1 font-semibold text-ink" aria-disabled="true">
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" /> Llamar
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Item({
  label,
  value,
  compact,
  wide,
}: {
  label: string;
  value: string;
  compact: boolean;
  wide?: boolean;
}) {
  return (
    <div className={`rounded-xl bg-surface-2/70 ${compact ? "px-2.5 py-1.5" : "px-4 py-3"} ${wide ? "col-span-2" : ""}`}>
      <dt className="text-text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
