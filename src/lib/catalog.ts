import "server-only";

import { cacheLife } from "next/cache";
import type { ProductKind } from "@/config/design-tokens";
import { products, type Product } from "@/config/products";
import { hasSupabaseEnv } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Catálogo con los precios que el dueño guarda en Supabase (tabla `products`).
 * Textos, fotos y formatos siguen en config/products.ts; el precio viene de la BD:
 *   - producto activo con precio → ese precio;
 *   - inactivo o sin precio      → null ("Próximamente").
 * Si la BD no responde (o en la vitrina de GitHub Pages), usa los precios de
 * config/products.ts. Se guarda en caché unos minutos: un cambio de precio en
 * Supabase se ve en la página al cabo de 1 a 5 minutos, sin publicar de nuevo.
 */
export async function getCatalog(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");

  if (process.env.NEXT_PUBLIC_STATIC_DEMO === "1" || !hasSupabaseEnv()) return products;

  try {
    // RLS: el rol anónimo solo ve los productos activos.
    const { data, error } = await createPublicClient().from("products").select("sku, tipo, precio_clp");
    if (error || !data) {
      console.error("[catalogo]", error?.code);
      return products;
    }
    const precios = new Map<ProductKind, number | null>();
    let premium: number | null = null;
    for (const row of data as { sku: string; tipo: ProductKind; precio_clp: number | null }[]) {
      const precio = Number.isInteger(row.precio_clp) && row.precio_clp! >= 0 ? row.precio_clp : null;
      // Recuerdos Premium es un segundo producto del mismo tipo: va aparte.
      if (row.sku === "recuerdos-premium") premium = precio;
      else precios.set(row.tipo, precio);
    }
    return products.map((p) => ({
      ...p,
      price: precios.get(p.kind) ?? null,
      ...(p.kind === "recuerdo" ? { premiumPrice: premium } : {}),
    }));
  } catch {
    return products;
  }
}
