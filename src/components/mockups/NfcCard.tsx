import { LogoMark } from "@/components/brand/Logo";

/** Ilustración de tarjeta PVC con chip (para animaciones). */
export function NfcCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative aspect-[1.586] w-44 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-brand-from via-[#3b46c4] to-brand-to p-3 shadow-2xl ${className}`}
      aria-hidden="true"
    >
      <div className="absolute -right-6 -top-10 h-28 w-28 rounded-full bg-white/15 blur-xl" />
      <LogoMark className="h-6 w-6" gradientId="logo-grad-card" />
      <div className="absolute bottom-3 left-3 space-y-1">
        <div className="h-1.5 w-16 rounded-full bg-white/70" />
        <div className="h-1.5 w-10 rounded-full bg-white/40" />
      </div>
      <svg viewBox="0 0 24 24" className="absolute bottom-3 right-3 h-6 w-6 text-white/80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6 8.5a5 5 0 0 1 0 7" />
        <path d="M9.5 6a9 9 0 0 1 0 12" />
        <path d="M13 3.5a13 13 0 0 1 0 17" />
      </svg>
    </div>
  );
}
