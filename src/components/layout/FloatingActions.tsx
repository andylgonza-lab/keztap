import { BackToTop } from "./BackToTop";
import { WhatsAppButton } from "./WhatsAppButton";

/**
 * Grupo de botones flotantes, abajo a la derecha (respeta el notch del iPhone).
 * Una sola columna con 12 px de separación: WhatsApp siempre abajo y
 * "Volver al inicio" encima, así nunca se superponen.
 * Solo se monta en el layout de las páginas públicas del negocio:
 * no aparece en /c/[slug], ni en el panel del cliente, ni en administración.
 */
export function FloatingActions() {
  return (
    <div className="pointer-events-none fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] z-40 flex flex-col items-center gap-3 sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:right-[calc(1.5rem+env(safe-area-inset-right))] [&>*]:pointer-events-auto">
      <BackToTop />
      <WhatsAppButton />
    </div>
  );
}
