import { brand, instagramUrl, siteUrl } from "@/config/brand";
import type { Product } from "@/config/products";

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
    address: { "@type": "PostalAddress", addressLocality: brand.ciudad, addressRegion: brand.region, addressCountry: "CL" },
    founder: { "@type": "Person", name: brand.creador },
    sameAs: [instagramUrl],
  };
}

export function productsJsonLd(products: Product[]) {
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
        ...(p.price !== null && {
          offers: {
            "@type": "Offer",
            price: p.price,
            priceCurrency: "CLP",
            url: `${siteUrl}/#producto-${p.slug}`,
            areaServed: "CL",
          },
        }),
      },
    })),
  };
}
