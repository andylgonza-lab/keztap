import type { Metadata } from "next";
import { Hero } from "@/components/landing/Hero";
import { Products } from "@/components/landing/Products";
import {
  Circle,
  Faq,
  FinalCta,
  HowItWorks,
  LiveDemoSection,
  Pricing,
  Privacy,
  Testimonials,
  UseCases,
} from "@/components/landing/Sections";
import { TrustBar } from "@/components/landing/TrustBar";
import { getCatalog } from "@/lib/catalog";
import { productsJsonLd, serializeJsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Landing. Orden de secciones según CLAUDE.md (el footer está en el layout). */
export default async function Home() {
  // Precios desde Supabase (en caché unos minutos).
  const catalogo = await getCatalog();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productsJsonLd(catalogo)) }}
      />
      <Hero />
      <TrustBar />
      <Products products={catalogo} />
      <LiveDemoSection />
      <HowItWorks />
      <Circle />
      <UseCases />
      <Privacy />
      <Pricing products={catalogo} />
      <Testimonials />
      <Faq />
      <FinalCta />
    </>
  );
}
