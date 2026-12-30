import { Car, PawPrint } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";

export type NfcCardVariant = "presentacion" | "conductor" | "mascota";

/** Anillos NFC que se expanden hacia el celular. */
function Anillos({ className }: { className: string }) {
  return (
    <span className={`absolute h-8 w-8 ${className}`}>
      {[0, 0.8, 1.6].map((delay) => (
        <i
          key={delay}
          className="absolute inset-0 rounded-full border-2 border-presentacion opacity-0 animate-nfc-ring"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  );
}

const ondas = (
  <svg viewBox="0 0 24 24" className="absolute bottom-3 right-3 h-6 w-6 opacity-80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M6 8.5a5 5 0 0 1 0 7" />
    <path d="M9.5 6a9 9 0 0 1 0 12" />
    <path d="M13 3.5a13 13 0 0 1 0 17" />
  </svg>
);

/**
 * Ilustración del producto que se acerca al celular (para animaciones):
 * - presentacion: tarjeta PVC con el degradado del tema (--hd).
 * - conductor: tarjeta con el color del conductor y un auto.
 * - mascota: placa redonda para el collar con una huella.
 */
export function NfcCard({ className = "", variant = "presentacion" }: { className?: string; variant?: NfcCardVariant }) {
  if (variant === "mascota") {
    return (
      <div
        className={`relative grid h-28 w-28 place-items-center rounded-full bg-mascota text-ink shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] ${className}`}
        aria-hidden="true"
      >
        {/* Argolla para el collar */}
        <span className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full border-[3px] border-text-muted" />
        <Anillos className="-left-1.5 top-2" />
        <PawPrint className="h-11 w-11" strokeWidth={2.2} />
      </div>
    );
  }

  const conductor = variant === "conductor";
  return (
    <div
      className={`relative aspect-[1.586] w-44 rounded-2xl p-3 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] ${
        conductor ? "bg-conductor text-ink" : "bg-hd text-hd-text"
      } ${className}`}
      aria-hidden="true"
    >
      <Anillos className="-left-1.5 -top-1.5" />
      {conductor ? <Car className="h-6 w-6" strokeWidth={2.2} /> : <LogoMark className="h-6 w-6" gradientId="logo-grad-card" />}
      <div className="absolute bottom-3 left-3 space-y-1">
        <div className="h-1.5 w-16 rounded-full bg-current opacity-70" />
        <div className="h-1.5 w-10 rounded-full bg-current opacity-40" />
      </div>
      {ondas}
    </div>
  );
}
