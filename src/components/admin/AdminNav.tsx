import { BookOpen, LayoutDashboard, Nfc, PackagePlus, ShoppingBag } from "lucide-react";
import Link from "next/link";

const items = [
  { href: "/admin", label: "Resumen", key: "resumen", icon: LayoutDashboard },
  { href: "/admin/tarjetas", label: "Tarjetas", key: "tarjetas", icon: Nfc },
  { href: "/admin/lotes/nuevo", label: "Crear lote", key: "lote", icon: PackagePlus },
  { href: "/admin/ventas", label: "Ventas", key: "ventas", icon: ShoppingBag },
  { href: "/admin/guia", label: "Guía", key: "guia", icon: BookOpen },
] as const;

export type AdminSection = (typeof items)[number]["key"];

/**
 * Menú del panel. Solo se muestra a quien ya pasó requireAdmin().
 * En el celular es una barra horizontal; en pantallas grandes, una columna
 * fija a la izquierda.
 */
export function AdminNav({ active }: { active: AdminSection }) {
  return (
    <nav aria-label="Panel de administración" className="mb-8 overflow-x-auto lg:sticky lg:top-24 lg:mb-0 lg:overflow-visible print:hidden">
      <ul className="flex min-w-max gap-1 rounded-full border border-border bg-surface p-1 lg:min-w-0 lg:flex-col lg:rounded-2xl lg:p-2">
        {items.map((item) => {
          const current = item.key === active;
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors lg:rounded-xl lg:px-3 lg:py-2.5 ${
                  current ? "bg-text text-bg" : "text-text-muted hover:bg-surface-2 hover:text-text"
                }`}
              >
                <Icon className="hidden h-4 w-4 shrink-0 lg:block" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * Contenedor común de cada página del panel: menú a la izquierda, contenido
 * al centro y, si la página lo usa, una columna a la derecha (aside).
 */
export function AdminPage({
  active,
  title,
  description,
  actions,
  aside,
  children,
}: {
  active: AdminSection;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const contenido = (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </>
  );
  return (
    <div className="lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      <AdminNav active={active} />
      {aside ? (
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_17rem] xl:items-start xl:gap-8">
          <div className="min-w-0">{contenido}</div>
          <aside className="mt-10 xl:mt-0 print:hidden">{aside}</aside>
        </div>
      ) : (
        <div className="min-w-0">{contenido}</div>
      )}
    </div>
  );
}
