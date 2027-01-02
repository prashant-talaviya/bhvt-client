import { site } from "@/lib/seo";
import { base } from "@/services/api";
import type { Product } from "@/types";
import type { MetadataRoute } from "next";
type Listing = Product & { category?: string; updatedAt?: string };
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const host = site;
  const paths = [
    "",
    "shop",
    "deals",
    "best-sellers",
    "about",
    "contact",
    "terms",
    "privacy",
    "shipping",
    "returns",
    "security",
    "grievance",
  ];
  const entries: MetadataRoute.Sitemap = paths.map((path) => ({
    url: host + "/" + path,
  }));
  const categories = new Set<string>();

  let page = 1;
  while (page <= 500) {
    const response = await fetch(base + "/products?limit=100&page=" + page, {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!response.ok) throw Error("Catalog unavailable for sitemap");
    const { data, meta } = await response.json();
    for (const p of data as Listing[]) {
      entries.push({
        url: host + "/product/" + encodeURIComponent(p.slug),
        lastModified: p.updatedAt,
      });
      if (p.category) categories.add(p.category);
    }
    if (page++ >= meta.totalPages) break;
  }

  for (const id of categories)
    entries.push({ url: host + "/shop?category=" + encodeURIComponent(id) });
  return entries;
}
