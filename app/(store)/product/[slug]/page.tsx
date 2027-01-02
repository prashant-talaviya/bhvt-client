import { Details } from "@/components/products";
import { StoreData } from "@/components/store-data";
import { notFound } from "next/navigation";
import { photo } from "@/lib/utils";
import { coverImage, defaultOption, optionPrice } from "@/lib/product-pricing";
import { Schema, site, publicData, pageMeta, storeName } from "@/lib/seo";
import type { Product } from "@/types";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ move?: string }>;
};
async function product(params: Props["params"]) {
  const { slug } = await params;
  const key = "products/slug?slug=" + encodeURIComponent(slug);
  const result = await publicData<Product>(key);
  if (result === null) notFound();
  return { slug, key, result };
}
function description(p: Product) {
  return (
    p.seoDescription?.trim() ||
    p.shortDescription?.trim() ||
    p.description?.trim().slice(0, 160) ||
    "Shop " +
      p.name +
      " at Bhavyta Enterprises. Check the price, availability and delivery options across India."
  );
}
export async function generateMetadata({ params }: Props) {
  const { result } = await product(params);
  if (!result) return { title: "Product" };
  const p = result.data;
  return pageMeta(
    "/product/" + encodeURIComponent(p.slug),
    p.seoTitle || p.name,
    description(p),
    photo(coverImage(p)),
  );
}
function ProductSchema({ p }: { p: Product }) {
  const url = site + "/product/" + encodeURIComponent(p.slug);
  const price = optionPrice(p, defaultOption(p)).price;
  const images = [
    ...new Set([coverImage(p), ...p.images].map(photo).filter(Boolean)),
  ];
  return (
    <Schema
      value={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Product",
            name: p.name,
            sku: p.sku,
            url,
            description: description(p),
            image: images.length ? images : undefined,
            brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
            aggregateRating:
              p.reviewCount > 0 && p.rating > 0
                ? {
                    "@type": "AggregateRating",
                    ratingValue: p.rating,
                    reviewCount: p.reviewCount,
                  }
                : undefined,
            offers: {
              "@type": "Offer",
              url,
              priceCurrency: "INR",
              price: (price / 100).toFixed(2),
              availability:
                "https://schema.org/" +
                (p.available > 0 ? "InStock" : "OutOfStock"),
              seller: {
                "@type": "OnlineStore",
                "@id": site + "/#store",
                name: storeName,
              },
            },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              ["Home", site + "/"],
              ["Shop", site + "/shop"],
              [p.name, url],
            ].map(([name, item], index) => ({
              "@type": "ListItem",
              position: index + 1,
              name,
              item,
            })),
          },
        ],
      }}
    />
  );
}
export default async function Page({ params, searchParams }: Props) {
  const { slug, key, result } = await product(params);
  return (
    <StoreData fallback={result ? { [key]: result } : {}}>
      {result && <ProductSchema p={result.data} />}
      <Details slug={slug} move={(await searchParams).move === "1"} />
    </StoreData>
  );
}
