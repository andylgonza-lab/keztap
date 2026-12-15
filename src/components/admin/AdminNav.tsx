import Link from "next/link";

const items = [
  { href: "/admin", label: "Resumen", key: "resumen" },
  { href: "/admin/tarjetas", label: "Tarjetas", key: "tarjetas" },
  { href: "/admin/lotes/nuevo", label: "Crear lote", key: "lote" },
  { href: "/admin/ventas", label: "Ventas", key: "ventas" },
] as const;

export type AdminSection = (typeof items)[number]["key"];

/** Menú del panel. Solo se muestra a quien ya pasó requireAdmin(). */
export function AdminNav({ active }: { active: AdminSection }) {
  return (
    <nav aria-label="Panel de administración" className="mb-8 overflow-x-auto print:hidden">
      <ul className="flex min-w-max gap-1 rounded-full border border-border bg-surface p-1">
        {items.map((item) => {
          const current = item.key === active;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`block rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  current ? "bg-text text-bg" : "text-text-muted hover:text-text"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Contenedor común de cada página del panel. */
export function AdminPage({
  active,
  title,
  description,
  actions,
  children,
}: {
  active: AdminSection;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <AdminNav active={active} />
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
}
