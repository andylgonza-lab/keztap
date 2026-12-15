import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { ProductArt } from "@/components/mockups/ProductArt";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { whatsappLink } from "@/config/brand";
import { productColors } from "@/config/design-tokens";
import type { Product } from "@/config/products";
import { formatCLP } from "@/lib/format";

/** products: catálogo con precios de Supabase (ver lib/catalog.ts). */
export function Products({ products }: { products: Product[] }) {
  return (
    <section id="productos" aria-labelledby="productos-title" className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="productos-title"
          eyebrow="Productos"
          title="Elige cómo llevar lo importante"
          description="Todas funcionan igual: la acercas a un celular y se abre tu página. También traen un código para pasar la cámara. Si algo cambia, lo actualizas tú y sigues usando la misma."
        />

        <ul className="mt-14 grid gap-6 md:grid-cols-2">
          {products.map((p, i) => {
            const color = productColors[p.kind];
            return (
              <Reveal as="li" key={p.slug} delay={(i % 2) * 0.08}>
                <article
                  id={`producto-${p.slug}`}
                  aria-labelledby={`producto-${p.slug}-title`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface p-5 backdrop-blur-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[0_0_0_1.5px_var(--c),0_16px_36px_-14px_var(--c)] sm:p-6"
                  style={{ "--c": color } as CSSProperties}
                >
                  {/* Franja con el color del producto */}
                  <span className="absolute inset-x-0 top-0 h-1 bg-[var(--c)]" aria-hidden="true" />
                  <ProductArt product={p} />
                  <div className="mt-6 flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden="true" />
                    <p className="text-sm font-medium text-text-muted">
                      {p.formats.join(" · ")}
                    </p>
                  </div>
                  <h3 id={`producto-${p.slug}-title`} className="mt-2 font-display text-2xl font-bold">
                    {p.name}
                  </h3>
                  <p className="mt-2 leading-relaxed text-text-muted">{p.description}</p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <span className="mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full bg-[var(--c)]" aria-hidden="true">
                          <Check className="h-3 w-3 text-ink" strokeWidth={3} />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-7">
                    <p>
                      {p.price !== null ? (
                        <>
                          <span className="block text-xs text-text-muted">{p.premiumPrice != null ? "Plan Básico" : "Precio"}</span>
                          <span className="font-display text-2xl font-bold">{formatCLP(p.price)}</span>
                          {p.premiumPrice != null && (
                            <span className="mt-1 block text-sm text-text-muted">
                              Premium: <strong className="text-text">{formatCLP(p.premiumPrice)}</strong>
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="block text-xs text-text-muted">Precio</span>
                          <span className="font-display text-xl font-bold">Próximamente</span>
                        </>
                      )}
                    </p>
                    {p.price !== null ? (
                      <ButtonLink
                        href={whatsappLink(`Hola, me interesa: ${p.name}`)}
                        external
                        aria-label={`Quiero ${p.name} (abre WhatsApp)`}
                      >
                        La quiero
                      </ButtonLink>
                    ) : (
                      <ButtonLink
                        href={whatsappLink(`Hola, avísenme cuando esté disponible: ${p.name}`)}
                        external
                        variant="secondary"
                        aria-label={`Avísame cuando ${p.name} esté disponible (abre WhatsApp)`}
                      >
                        Avísame
                      </ButtonLink>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </ul>
        <p className="mt-6 text-center text-sm text-text-muted">
          Por ahora te atendemos por WhatsApp para coordinar tu compra. Pronto también podrás pagar aquí mismo.
        </p>
      </div>
    </section>
  );
}
