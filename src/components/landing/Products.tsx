import { Check } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { ProductArt } from "@/components/mockups/ProductArt";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { whatsappLink } from "@/config/brand";
import { productColors } from "@/config/design-tokens";
import { products } from "@/config/products";
import { formatCLP } from "@/lib/format";

export function Products() {
  return (
    <section id="productos" aria-labelledby="productos-title" className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="productos-title"
          eyebrow="Productos"
          title="Cuatro productos, una sola plataforma"
          description="Todos funcionan igual: un chip NFC y un código QR que abren una página que tú controlas. Cambias la información cuando quieras, sin cambiar el producto."
        />

        <ul className="mt-14 grid gap-6 md:grid-cols-2">
          {products.map((p, i) => {
            const color = productColors[p.kind];
            return (
              <Reveal as="li" key={p.slug} delay={(i % 2) * 0.08}>
                <article
                  id={`producto-${p.slug}`}
                  aria-labelledby={`producto-${p.slug}-title`}
                  className="group flex h-full flex-col rounded-[var(--radius-card)] border border-border bg-surface p-5 transition-[transform,border-color] duration-300 hover:-translate-y-1 sm:p-6"
                >
                  <ProductArt product={p} />
                  <div className="mt-6 flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden="true" />
                    <p className="text-sm font-medium" style={{ color }}>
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
                        <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-7">
                    <p>
                      {p.priceFrom !== null ? (
                        <>
                          <span className="block text-xs text-text-muted">Desde</span>
                          <span className="font-display text-2xl font-bold">{formatCLP(p.priceFrom)}</span>
                        </>
                      ) : (
                        <>
                          <span className="block text-xs text-text-muted">Precio</span>
                          <span className="font-display text-xl font-bold">Por definir</span>
                        </>
                      )}
                    </p>
                    {p.priceFrom !== null ? (
                      <ButtonLink
                        href={whatsappLink(`Hola, quiero comprar: ${p.name}`)}
                        external
                        aria-label={`Comprar ${p.name} (abre WhatsApp)`}
                      >
                        Comprar
                      </ButtonLink>
                    ) : (
                      <ButtonLink
                        href={whatsappLink(`Hola, quiero saber cuándo estará disponible: ${p.name}`)}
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
          Por ahora coordinamos las compras por WhatsApp. Muy pronto podrás pagar directo en el sitio.
        </p>
      </div>
    </section>
  );
}
