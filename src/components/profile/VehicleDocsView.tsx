import { CarFront, ExternalLink, FileText, IdCard, Image as ImageIcon, Info } from "lucide-react";
import {
  docInfo,
  estadoVencimiento,
  formatearFecha,
  formatearPatente,
  LICENCIA_DIGITAL_URL,
  textoVencimiento,
  type VehiculoAbierto,
} from "@/lib/conductor";

type Props = {
  data: VehiculoAbierto;
  /** Ejemplo: los botones no abren nada. */
  demo?: boolean;
  /** compact: miniatura dentro del celular de la landing (solo nombres y vencimientos). */
  compact?: boolean;
};

/**
 * Documentos del vehículo, una vez abiertos con la clave.
 * En ámbar (color del producto). Los enlaces son URLs firmadas que expiran.
 */
export function VehicleDocsView({ data, demo = false, compact = false }: Props) {
  const auto = [data.marca, data.modelo, data.anio, data.color].filter(Boolean).join(" · ");

  if (compact) {
    return (
      <div className="px-4 pt-8 pb-4">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-conductor text-ink" aria-hidden="true">
            <CarFront className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-text-muted">Documentos del vehículo</p>
            <p className="font-display text-xl font-bold tracking-wide">{formatearPatente(data.patente)}</p>
          </div>
        </div>
        <ul className="mt-4 space-y-2">
          {data.documentos.map((d) => {
            const v = d.vencimiento ? estadoVencimiento(d.vencimiento) : null;
            return (
              <li key={d.tipo} className="rounded-xl border border-border bg-surface px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <FileText className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                  {docInfo[d.tipo].label}
                </span>
                {v && (
                  <span className="mt-1.5 block">
                    <EstadoChip estado={v.estado}>{textoVencimiento(v)}</EstadoChip>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="px-5 pt-8 pb-8 sm:px-6">
      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-conductor text-ink" aria-hidden="true">
          <CarFront className="h-7 w-7" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-text-muted">Documentos del vehículo</p>
          <h1 className="font-display text-2xl font-bold tracking-wide">
            <span className="sr-only">Patente </span>
            {formatearPatente(data.patente)}
          </h1>
          {auto && <p className="text-sm text-text-muted">{auto}</p>}
        </div>
      </div>

      {data.documentos.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-border bg-surface px-4 py-5 text-center text-text-muted">
          Todavía no hay documentos guardados.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {data.documentos.map((d) => {
            const v = d.vencimiento ? estadoVencimiento(d.vencimiento) : null;
            const Icon = d.esPdf ? FileText : ImageIcon;
            return (
              <li key={d.tipo} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{docInfo[d.tipo].label}</p>
                    {d.vencimiento && (
                      <p className="text-sm text-text-muted">Vence el {formatearFecha(d.vencimiento)}</p>
                    )}
                  </div>
                  {v && <EstadoChip estado={v.estado}>{textoVencimiento(v)}</EstadoChip>}
                </div>
                {demo ? (
                  <span className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm text-text-muted">
                    <Icon className="h-4 w-4" aria-hidden="true" /> Aquí se abre el documento (ejemplo)
                  </span>
                ) : (
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-border font-semibold hover:border-text/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" /> Abrir {docInfo[d.tipo].label}
                    <ExternalLink className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                    <span className="sr-only">(se abre en una pestaña nueva)</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 rounded-2xl border border-border bg-surface p-4">
        <p className="flex items-center gap-2 font-semibold">
          <IdCard className="h-4 w-4" aria-hidden="true" /> ¿Y la licencia de conducir?
        </p>
        <p className="mt-1 text-sm text-text-muted">
          La licencia digital solo vale desde la app oficial Licencia Digital, que se abre con tu Clave Única.
        </p>
        <a
          href={LICENCIA_DIGITAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1 rounded text-sm font-semibold underline underline-offset-4"
        >
          Ir a Licencia Digital (Conaset) <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">(se abre en una pestaña nueva)</span>
        </a>
      </div>

      <p className="mt-4 flex items-start gap-2 text-sm text-text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Son copias de los documentos oficiales. El permiso, el SOAP y la revisión técnica traen un código QR que quien
        fiscaliza puede revisar. Lleva siempre los originales que exige la ley.
      </p>
    </div>
  );
}

/** Semáforo: verde al día, amarillo por vencer (30 días o menos), rojo vencido. El texto dice el estado. */
export function EstadoChip({ estado, children }: { estado: "vencido" | "por_vencer" | "al_dia"; children: React.ReactNode }) {
  const styles = {
    vencido: { chip: "border-semaforo-rojo/60 bg-semaforo-rojo/12 text-danger-text", dot: "bg-semaforo-rojo" },
    por_vencer: { chip: "border-semaforo-amarillo/60 bg-semaforo-amarillo/15 text-text", dot: "bg-semaforo-amarillo" },
    al_dia: { chip: "border-semaforo-verde/60 bg-semaforo-verde/12 text-text", dot: "bg-semaforo-verde" },
  }[estado];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles.chip}`}
    >
      <span className={`h-2 w-2 rounded-full ${styles.dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}
