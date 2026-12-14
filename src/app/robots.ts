import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/brand";
import { isStaticDemo } from "@/config/deploy";

export default function robots(): MetadataRoute.Robots {
  // Vitrina de muestra (GitHub Pages): no indexar nada.
  if (isStaticDemo) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Perfiles de clientes (/c/...) y paneles privados no deben indexarse.
      disallow: ["/c/", "/mi-espacio", "/ingresar", "/auth/", "/admin/", "/api/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
