import type { MetadataRoute } from "next";
import { ORIGIN, PAGES } from "@/lib/seo";

// /sitemap.xml: the list of public pages, for search engines and AI crawlers
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PAGES.map(([path]) => ({
    url: ORIGIN + (path === "/" ? "" : path),
    lastModified,
    changeFrequency: path === "/terms" ? "yearly" : "monthly",
    priority: path === "/" ? 1 : path === "/dining" || path === "/claypot" ? 0.9 : path === "/terms" ? 0.3 : 0.7,
  }));
}
