import type { NextConfig } from "next";

/**
 * Versión vitrina para GitHub Pages (solo archivos fijos, sin servidor).
 * Se activa únicamente desde .github/workflows/pages.yml.
 */
const staticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // La vitrina es 100% fija: no usa estas funciones del servidor.
  cacheComponents: !staticDemo,
  partialPrefetching: !staticDemo,
  ...(staticDemo
    ? {
        output: "export",
        basePath: basePath || undefined,
        trailingSlash: true,
        images: { unoptimized: true },
        // lib/catalog.ts usa "use cache"; en la vitrina devuelve los precios del código.
        experimental: { useCache: true },
      }
    : {
        experimental: {
          // La foto de la tarjeta puede pesar hasta 2 MB (se valida en el servidor).
          serverActions: { bodySizeLimit: "3mb" },
        },
      }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
