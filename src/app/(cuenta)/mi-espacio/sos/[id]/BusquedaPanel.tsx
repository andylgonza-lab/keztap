"use client";

import { Search } from "lucide-react";
import { useActionState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { cambiarBusqueda, type BusquedaState } from "./actions";

type Props = {
  tagId: string;
  publicado: boolean;
  /** Fecha y hora ya formateadas, o null si no está en modo búsqueda. */
  buscandoDesde: string | null;
  /** Versión chica, dentro de la tarjeta de tu espacio. */
  compact?: boolean;
};

/**
 * Modo búsqueda: la familia avisa que la persona está perdida.
 * Distinto de "reportar como perdida", que es perder la pulsera y oculta los datos.
 */
export function BusquedaPanel({ tagId, publicado, buscandoDesde, compact = false }: Props) {
  const [state, action, pending] = useActionState<BusquedaState, FormData>(cambiarBusqueda, {});
  const activo = buscandoDesde !== null;

  return (
    <section
      aria-labelledby={`busqueda-${tagId}`}
      className={`${compact ? "mt-4 p-4" : "mb-8 p-5"} rounded-2xl border-[1.5px] ${activo ? "border-danger bg-danger/10" : "border-border bg-surface-2/50"}`}
    >
      <h2 id={`busqueda-${tagId}`} className={`flex items-center gap-2 font-display font-bold ${compact ? "text-base" : "text-lg"}`}>
        <Search className="h-5 w-5" aria-hidden="true" />
        {activo ? "Modo búsqueda activo" : "¿No sabes dónde está?"}
      </h2>

      {activo ? (
        <p className="mt-1 text-sm">
          Desde el {buscandoDesde}. Quien acerque su celular a la pulsera verá un aviso en rojo pidiéndole que llame de inmediato.
        </p>
      ) : (
        <p className="mt-1 text-sm text-text-muted">
          Activa el modo búsqueda y su página mostrará un aviso en rojo: “Su familia está buscando a esta persona. Por favor, llama
          ahora”. Apágalo cuando aparezca.
        </p>
      )}

      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger-text">
          {state.error}
        </p>
      )}

      {!activo && !publicado ? (
        <p className="mt-3 text-sm font-medium">
          {compact
            ? "Para usarlo, entra a “Editar mis datos”, marca “Mostrar mi pulsera” y guarda."
            : "Primero marca “Mostrar mi pulsera” más abajo y guarda."}
        </p>
      ) : (
        <form
          action={action}
          className="mt-3"
          onSubmit={(ev) => {
            if (!activo && !window.confirm("¿Activar el modo búsqueda? Su página mostrará el aviso en rojo hasta que lo apagues.")) {
              ev.preventDefault();
            }
          }}
        >
          <input type="hidden" name="tag_id" value={tagId} />
          <input type="hidden" name="activo" value={activo ? "0" : "1"} />
          <button
            type="submit"
            disabled={pending}
            className={
              activo
                ? buttonClasses("secondary", "md")
                : "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-danger px-5 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc disabled:opacity-60"
            }
          >
            {pending ? "Un momento…" : activo ? "Ya apareció: apagar el modo búsqueda" : "Activar modo búsqueda"}
          </button>
        </form>
      )}
    </section>
  );
}
