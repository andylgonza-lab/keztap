import { brand, instagramUrl, siteUrl } from "@/config/brand";
import { products } from "@/config/products";

/**
 * Serializa JSON-LD de forma segura para insertarlo en un <script>:
 * reemplaza "<" para impedir inyección de HTML (recomendación de Next.js).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brand.name,
    url: siteUrl,
    logo: `${siteUrl}/icon.svg`,
    email: brand.email,
    description: brand.description,
    areaServed: { "@type": "Country", name: "Chile" },
    sameAs: [instagramUrl],
  };
}

export function productsJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.name,
        description: p.description,
        brand: { "@type": "Brand", name: brand.name },
        url: `${siteUrl}/#producto-${p.slug}`,
        ...(p.priceFrom !== null && {
          offers: {
            "@type": "Offer",
            price: p.priceFrom,
            priceCurrency: "CLP",
            url: `${siteUrl}/#producto-${p.slug}`,
            areaServed: "CL",
          },
        }),
      },
    })),
  };
}
