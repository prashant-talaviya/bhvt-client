import type { Product } from "@/types";
export type Pricing = Pick<Product, "price" | "regularPrice"> &
  Partial<Pick<Product, "variants" | "defaultVariant">>;
export type Variant = Product["variants"][number];
export function optionPrice(p: Pricing, v?: Variant) {
  const extra = v?.price ? 0 : (v?.extra ?? 0);
  const price = v?.price ?? p.price + extra;
  return {
    price,
    regularPrice: v?.regularPrice ?? Math.max(price, p.regularPrice + extra),
  };
}
export function defaultOption(p: Pricing) {
  return (
    p.variants?.find((v) => v.name === p.defaultVariant) ?? p.variants?.[0]
  );
}
export function coverImage(p: Product) {
  return (
    defaultOption(p)?.images?.[0] ??
    p.images[0] ??
    p.variants.find((v) => v.images?.length)?.images?.[0]
  );
}
