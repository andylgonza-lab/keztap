import { LogoMark } from "@/components/brand/Logo";

/**
 * Ilustración de tarjeta PVC con chip (para animaciones).
 * Fondo con el degradado del tema (--hd) y anillos NFC que se expanden.
 */
export function NfcCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative aspect-[1.586] w-44 rounded-2xl bg-hd p-3 text-hd-text shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] ${className}`}
      aria-hidden="true"
    >
      {/* Anillos NFC que se expanden hacia el celular */}
      <span className="absolute -left-1.5 -top-1.5 h-8 w-8">
        {[0, 0.8, 1.6].map((delay) => (
          <i
            key={delay}
            className="absolute inset-0 rounded-full border-2 border-presentacion opacity-0 animate-nfc-ring"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
      </span>
      <LogoMark className="h-6 w-6" gradientId="logo-grad-card" />
      <div className="absolute bottom-3 left-3 space-y-1">
        <div className="h-1.5 w-16 rounded-full bg-current opacity-70" />
        <div className="h-1.5 w-10 rounded-full bg-current opacity-40" />
      </div>
      <svg viewBox="0 0 24 24" className="absolute bottom-3 right-3 h-6 w-6 opacity-80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 8.5a5 5 0 0 1 0 7" />
        <path d="M9.5 6a9 9 0 0 1 0 12" />
        <path d="M13 3.5a13 13 0 0 1 0 17" />
      </svg>
    </div>
  );
}
