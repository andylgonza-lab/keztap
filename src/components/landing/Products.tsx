import type { CSSProperties } from "react";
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

        {/* Computador: 5 cajas en una fila. Celular: fila que se desliza con el dedo. */}
        <ul
          aria-label="Productos"
          className="-mx-4 mt-14 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-4 [scrollbar-width:thin] lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0"
        >
          {products.map((p, i) => {
            const color = productColors[p.kind];
            return (
              <Reveal
                as="li"
                key={p.slug}
                delay={i * 0.06}
                className="w-[68%] shrink-0 snap-start sm:w-[40%] md:w-[31%] lg:w-auto"
              >
                <article
                  id={`producto-${p.slug}`}
                  aria-labelledby={`producto-${p.slug}-title`}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface p-4 backdrop-blur-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[0_0_0_1.5px_var(--c),0_16px_36px_-14px_var(--c)]"
                  style={{ "--c": color } as CSSProperties}
                >
                  {/* Franja con el color del producto */}
                  <span className="absolute inset-x-0 top-0 h-1 bg-[var(--c)]" aria-hidden="true" />
                  <ProductArt product={p} compact />
                  <h3 id={`producto-${p.slug}-title`} className="mt-4 flex items-start gap-2 font-display text-lg leading-snug font-bold">
                    <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden="true" />
                    {p.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-muted">{p.short}</p>
                  <div className="mt-auto pt-5">
                    <p>
                      {p.price !== null ? (
                        <>
                          <span className="block text-xs text-text-muted">{p.premiumPrice != null ? "Plan Básico" : "Precio"}</span>
                          <span className="font-display text-xl font-bold">{formatCLP(p.price)}</span>
                          {p.premiumPrice != null && (
                            <span className="block text-xs text-text-muted">
                              Premium: <strong className="text-text">{formatCLP(p.premiumPrice)}</strong>
                            </span>
                          )}
                        </>
                      ) : (
                        <>
                          <span className="block text-xs text-text-muted">Precio</span>
                          <span className="font-display text-lg font-bold">Próximamente</span>
                        </>
                      )}
                    </p>
                    {p.price !== null ? (
                      <ButtonLink
                        href={whatsappLink(`Hola, me interesa: ${p.name}`)}
                        external
                        className="mt-3 w-full"
                        aria-label={`Quiero ${p.name} (abre WhatsApp)`}
                      >
                        La quiero
                      </ButtonLink>
                    ) : (
                      <ButtonLink
                        href={whatsappLink(`Hola, avísenme cuando esté disponible: ${p.name}`)}
                        external
                        variant="secondary"
                        className="mt-3 w-full"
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
