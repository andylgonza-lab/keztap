import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/**
 * Variantes:
 *  - cta:       color --cta del tema, con pulso suave. SOLO para comprar o la
 *               acción principal de la pantalla (ese color no se usa en otra cosa).
 *  - secondary: borde sutil, para acciones secundarias.
 *  - ghost:     solo texto.
 */
type Variant = "cta" | "secondary" | "ghost";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-[transform,background-color,border-color,box-shadow] duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  cta: "bg-cta text-cta-text animate-cta-pulse hover:-translate-y-0.5 hover:scale-[1.03] hover:brightness-105",
  secondary:
    "border-[1.5px] border-border bg-surface text-text backdrop-blur hover:border-text/40 hover:-translate-y-0.5",
  ghost: "text-text-muted hover:text-text",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-base",
};

export function buttonClasses(variant: Variant = "cta", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

type LinkProps = {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  /** Enlaces externos (WhatsApp, etc.) se abren en pestaña nueva. */
  external?: boolean;
} & Omit<ComponentProps<"a">, "href" | "className" | "children">;

export function ButtonLink({
  href,
  variant = "cta",
  size = "md",
  className = "",
  children,
  external,
  ...rest
}: LinkProps) {
  const classes = buttonClasses(variant, size, className);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...rest}>
      {children}
    </Link>
  );
}
