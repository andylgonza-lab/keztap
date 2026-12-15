import { adminEstadoLabel } from "@/lib/admin-labels";
import type { TagEstado } from "@/lib/tags";

/**
 * Estado de una tarjeta con color tipo semáforo:
 *   verde    Funcionando
 *   amarillo Vendida (esperando que el cliente la deje lista)
 *   rojo     En pausa o Perdida (su página no se muestra)
 *   gris     En bodega (todavía no sale a la venta)
 * El color acompaña al texto; nunca lo reemplaza.
 */
const tono: Record<TagEstado, "ok" | "warn" | "stop" | "off"> = {
  activa: "ok",
  vendido: "warn",
  suspendida: "stop",
  perdida: "stop",
  inventario: "off",
};

const estilos = {
  ok: { chip: "bg-[var(--st-ok-bg)] text-[var(--st-ok-fg)] border-transparent", dot: "bg-[var(--st-ok-dot)]" },
  warn: { chip: "bg-[var(--st-warn-bg)] text-[var(--st-warn-fg)] border-transparent", dot: "bg-[var(--st-warn-dot)]" },
  stop: { chip: "bg-[var(--st-stop-bg)] text-[var(--st-stop-fg)] border-transparent", dot: "bg-[var(--st-stop-dot)]" },
  off: { chip: "border-border text-text-muted", dot: "bg-[var(--st-off-dot)]" },
} as const;

export function EstadoDot({ estado }: { estado: TagEstado }) {
  return <span aria-hidden="true" className={`inline-block h-2 w-2 shrink-0 rounded-full ${estilos[tono[estado]].dot}`} />;
}

export function EstadoChip({ estado }: { estado: TagEstado }) {
  const e = estilos[tono[estado]];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${e.chip}`}>
      <EstadoDot estado={estado} />
      {adminEstadoLabel[estado]}
    </span>
  );
}
