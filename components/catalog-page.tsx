import { Shop } from "./shop";
import { StoreData } from "./store-data";
import { catalog } from "@/lib/catalog";
import { pageMeta, publicData } from "@/lib/seo";
import type { Category, Product } from "@/types";
export type CatalogProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const categoryKey = "categories?limit=100";
async function context({ searchParams }: CatalogProps, best: boolean) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value !== undefined) params.set(key, value);
  }
  const { key, offerTitle } = catalog(best, params);
  const [categories, products] = await Promise.all([
    publicData<Category[]>(categoryKey),
    publicData<Product[]>(key),
  ]);
  return { params, key, offerTitle, categories, products };
}
export async function catalogMetadata(props: CatalogProps, best: boolean) {
  const { params, offerTitle, categories, products } = await context(
    props,
    best,
  );
  const canonical = new URLSearchParams();
  const category = categories?.data.find(
    (c) => c._id === (params.get("subcategory") || params.get("category")),
  );
  const mode = params.get("mode");
  if (offerTitle || (best && (mode === "popular" || mode === "featured")))
    canonical.set("mode", mode!);
  if (category) {
    if (category.parent) canonical.set("category", category.parent);
    canonical.set(category.parent ? "subcategory" : "category", category._id);
  }
  const page = Number(params.get("page"));
  if (Number.isSafeInteger(page) && page > 1)
    canonical.set("page", String(page));
  const path =
    (best ? "/best-sellers" : "/shop") +
    (canonical.size ? "?" + canonical : "");
  const heading =
    offerTitle ||
    (best
      ? mode === "featured"
        ? "Featured Products"
        : mode === "popular"
          ? "Popular Products"
          : "Best Sellers"
      : "");
  const title =
    [heading, category?.name].filter(Boolean).join(" · ") ||
    "Shop Kitchen, Home & Personal Care Essentials";
  const meta = pageMeta(
    path,
    title + (canonical.has("page") ? " – Page " + page : ""),
    category || heading
      ? "Browse " +
          title +
          " at Bhavyta Enterprises. Compare prices and availability for delivery across India."
      : "Browse kitchen tools, home storage, travel accessories and personal care products. Filter by category and price to find everyday essentials for your home.",
  );
  if (
    [
      "q",
      "sort",
      "min",
      "max",
      "rating",
      "available",
      "brand",
      "discount",
    ].some((k) => params.has(k)) ||
    products?.data.length === 0
  )
    meta.robots = { index: false, follow: true };
  return meta;
}
export async function CatalogPage({
  props,
  best,
}: {
  props: CatalogProps;
  best: boolean;
}) {
  const { key, categories, products } = await context(props, best);
  return (
    <StoreData
      fallback={{
        [categoryKey]: categories || undefined,
        [key]: products || undefined,
      }}
    >
      <Shop />
    </StoreData>
  );
}
