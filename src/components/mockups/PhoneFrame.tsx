import type { ReactNode } from "react";

/** Marco de celular genérico (ilustración, no representa un modelo real). */
export function PhoneFrame({
  children,
  className = "",
  label,
}: {
  children: ReactNode;
  className?: string;
  /** Descripción accesible de lo que muestra la pantalla. */
  label?: string;
}) {
  return (
    <div
      className={`relative aspect-[9/19] w-full max-w-[17rem] rounded-[2.6rem] border border-border bg-[#060a15] p-2.5 shadow-[0_40px_120px_-30px_rgba(99,102,241,0.45)] ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[2.1rem] bg-bg">
        {/* Isla superior */}
        <div className="absolute left-1/2 top-2.5 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        <div className="h-full overflow-hidden">{children}</div>
      </div>
    </div>
  );
}
