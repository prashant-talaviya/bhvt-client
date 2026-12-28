import { base } from "@/services/api";
import type { Product } from "@/types";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const host = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001";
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
  ];
  try {
    let page = 1;
    while (page <= 500) {
      const response = await fetch(base + "/products?limit=100&page=" + page, {
        signal: AbortSignal.timeout(5000),
        next: { revalidate: 3600 },
      });
      if (!response.ok) break;
      const { data, meta } = await response.json();
      paths.push(...data.map((p: Product) => "product/" + p.slug));
      if (page++ >= meta.totalPages) break;
    }
  } catch {}
  return paths.map((path) => ({ url: host + "/" + path }));
}
