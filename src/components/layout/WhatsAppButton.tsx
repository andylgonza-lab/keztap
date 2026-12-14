import { hasWhatsapp, whatsappDefaultMessage, whatsappLink } from "@/config/brand";

/**
 * Ícono estilo WhatsApp (burbuja + auricular). Ilustración propia y simple:
 * puede reemplazarse por el logotipo oficial siguiendo sus pautas de marca.
 */
export function WhatsAppIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3.6 20.4l1.2-4.3a8.6 8.6 0 1 1 3.1 3.1z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        transform="translate(7.3 6.9) scale(0.39)"
        fill="currentColor"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </svg>
  );
}

/**
 * Botón flotante de WhatsApp (CLAUDE.md §5.6).
 * Siempre visible, en la posición más baja del grupo flotante.
 * No pide ni envía datos personales: la conversación ocurre dentro de WhatsApp.
 * No es interactivo en React, así que es un componente de servidor (cero JS).
 */
export function WhatsAppButton() {
  if (!hasWhatsapp) return null;

  return (
    <a
      href={whatsappLink(whatsappDefaultMessage)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className="group relative grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-white shadow-[0_10px_28px_-8px_rgb(0_0_0/0.45)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-offset-4"
    >
      {/* Pulso discreto cada pocos segundos */}
      <span
        className="pointer-events-none absolute inset-0 rounded-full bg-whatsapp animate-wa-pulse motion-reduce:hidden"
        aria-hidden="true"
      />
      <WhatsAppIcon className="relative h-7 w-7" />
      {/*
        Etiqueta: solo en escritorio, al pasar el cursor o con foco de teclado.
        Va en los colores del tema (texto blanco sobre el verde no tendría contraste AA).
      */}
      <span
        className="pointer-events-none absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 translate-x-2 whitespace-nowrap rounded-full border border-border bg-bg px-4 py-2 text-sm font-semibold text-text opacity-0 shadow-lg transition-[opacity,translate] duration-200 md:block md:group-hover:translate-x-0 md:group-hover:opacity-100 md:group-focus-visible:translate-x-0 md:group-focus-visible:opacity-100"
        aria-hidden="true"
      >
        Escríbenos por WhatsApp
      </span>
    </a>
  );
}
