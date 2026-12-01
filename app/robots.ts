import type { MetadataRoute } from "next";
import { ORIGIN } from "@/lib/seo";

// /robots.txt: every search engine and AI crawler may read the public pages; the desk and the form routes are not for them
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }],
    sitemap: ORIGIN + "/sitemap.xml",
    host: ORIGIN,
  };
}
