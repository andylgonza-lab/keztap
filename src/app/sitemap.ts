import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/demo/tarjeta", priority: 0.6, changeFrequency: "monthly" },
    { path: "/demo/sos", priority: 0.6, changeFrequency: "monthly" },
    { path: "/demo/mascota", priority: 0.6, changeFrequency: "monthly" },
    { path: "/demo/conductor", priority: 0.6, changeFrequency: "monthly" },
    { path: "/demo/recuerdo", priority: 0.6, changeFrequency: "monthly" },
    { path: "/privacidad", priority: 0.3, changeFrequency: "yearly" },
    { path: "/terminos", priority: 0.3, changeFrequency: "yearly" },
    { path: "/consentimiento", priority: 0.3, changeFrequency: "yearly" },
  ];
  return routes.map((r) => ({
    url: `${siteUrl}${r.path}`,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
