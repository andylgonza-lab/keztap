import type { ReactNode } from "react";

/**
 * Plantilla de páginas legales. Los textos actuales son BORRADORES de
 * estructura: deben ser revisados por un abogado antes de vender.
 */
export function LegalPage({
  title,
  version,
  children,
}: {
  title: string;
  version: string;
  children: ReactNode;
}) {
  return (
    <article className="container-page max-w-3xl pt-32 pb-20">
      <p
        role="note"
        className="rounded-2xl border border-dashed border-border bg-surface px-4 py-3 text-sm text-text"
      >
        <strong>Borrador.</strong> Este texto es una estructura base y debe ser revisado por un
        abogado antes de su publicación definitiva.
      </p>
      <h1 className="mt-8 font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-text-muted">Versión: {version}</p>
      <div className="mt-10 space-y-8 leading-relaxed text-text-muted [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-text [&_li]:ml-5 [&_li]:list-disc [&_ul]:mt-3 [&_ul]:space-y-1.5 [&_p+p]:mt-3">
        {children}
      </div>
    </article>
  );
}
