import type { ReactNode } from "react";

/**
 * Plantilla de páginas legales. Los textos actuales son BORRADORES de
 * estructura: deben ser revisados por un abogado antes de vender.
 */
export function LegalPage({
  title,
  version,
  resumen,
  children,
}: {
  title: string;
  version: string;
  /** "En pocas palabras": lo esencial en lenguaje simple, antes del texto completo. */
  resumen?: string[];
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
      {resumen && resumen.length > 0 && (
        <section aria-labelledby="en-pocas-palabras" className="mt-8 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 id="en-pocas-palabras" className="font-display text-lg font-bold">
            En pocas palabras
          </h2>
          <ul className="mt-3 space-y-2 text-text">
            {resumen.map((r) => (
              <li key={r} className="ml-5 list-disc">
                {r}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-text-muted">Abajo está el texto completo.</p>
        </section>
      )}
      <div className="mt-10 space-y-8 leading-relaxed text-text-muted [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-text [&_li]:ml-5 [&_li]:list-disc [&_ul]:mt-3 [&_ul]:space-y-1.5 [&_p+p]:mt-3">
        {children}
      </div>
    </article>
  );
}
