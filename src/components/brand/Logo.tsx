import { brand } from "@/config/brand";

/**
 * Logotipo tipográfico (wordmark) PROVISORIO.
 * El texto sale de brand.name: si cambia la marca, cambia aquí solo.
 * El ícono son tres ondas NFC dentro de un cuadro con los colores del tema
 * (--lg1 y --lg2 en globals.css), así combina con la paleta elegida.
 */
export function LogoMark({
  className = "h-8 w-8",
  gradientId = "logo-grad",
}: {
  className?: string;
  /** id único del degradado SVG si hay más de un logo en la página. */
  gradientId?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--lg1)" }} />
          <stop offset="1" style={{ stopColor: "var(--lg2)" }} />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradientId})`} />
      <g className="fill-ink stroke-ink">
        <circle cx="10" cy="16" r="2.4" stroke="none" />
              <path d="M14 11.5a6.4 6.4 0 0 1 0 9" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M18 8a11 11 0 0 1 0 16" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M22 5a15.5 15.5 0 0 1 0 22" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".55" />
      </g>
    </svg>
  );
}

export function Logo({
  className = "",
  gradientId,
}: {
  className?: string;
  gradientId?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark gradientId={gradientId} />
      <span className="font-display text-xl font-extrabold tracking-[-0.02em] text-text">
        {brand.name.toLowerCase()}
      </span>
    </span>
  );
}
