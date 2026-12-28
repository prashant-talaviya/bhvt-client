import { Details } from "@/components/products";
import { base } from "@/services/api";
import { photo } from "@/lib/utils";
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ move?: string }>;
};
export async function generateMetadata({ params }: Props) {
  try {
    const r = await fetch(
      base + "/products/slug?slug=" + encodeURIComponent((await params).slug),
      { next: { revalidate: 120 }, signal: AbortSignal.timeout(4000) },
    );
    const { data } = await r.json();
    const src = photo(data.images[0]);
    return {
      title: data.seoTitle || data.name,
      description: data.seoDescription || data.shortDescription,
      openGraph: { title: data.name, images: src ? [src] : [] },
    };
  } catch {
    return { title: "Product" };
  }
}
export default async function Page({ params, searchParams }: Props) {
  return (
    <Details
      slug={(await params).slug}
      move={(await searchParams).move === "1"}
    />
  );
}
