import { Schema, site, storeName, pageMeta, publicData } from "@/lib/seo";
import { StoreData } from "@/components/store-data";
import { Hero, Categories, Benefits } from "@/components/home";
import { Collection, Reviews } from "@/components/products";
import Link from "next/link";
function Section({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="shelf wrap pt-8">
      <div className="row mb-6 justify-between">
        <h2>
          {title.split(" ").slice(0, -1).join(" ")}{" "}
          <strong className="accentTitle">{title.split(" ").at(-1)}</strong>
        </h2>
        {href && (
          <Link href={href} className="action">
            View all →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
export const metadata = pageMeta(
  "/",
  "Kitchen Tools & Home Essentials",
  "Shop Bhavyta Enterprises for kitchen tools, storage, home accessories and personal care products. Explore best sellers and offers with delivery across India.",
);
export default async function Home() {
  const paths = [
    "banners",
    "categories?limit=100",
    "products/featured?limit=6",
    "products/best-sellers?limit=6",
    "products/exclusive-offers?limit=6",
    "products/deals-of-the-day?limit=6",
  ];
  const fallback = Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => [path, (await publicData(path)) || undefined]),
    ),
  );

  return (
    <>
      <Schema
        value={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "OnlineStore",
              "@id": site + "/#store",
              name: storeName,
              url: site + "/",
              logo: site + "/bhavyta-logo.png",
              areaServed: "IN",
            },
            {
              "@type": "WebSite",
              url: site + "/",
              name: storeName,
              alternateName: "Bhavyta",
              publisher: { "@id": site + "/#store" },
            },
          ],
        }}
      />
      <StoreData fallback={fallback}>
        <Hero />
        <Benefits />
        <Categories />
        <Section title="Featured Products" href="/shop">
          <Collection path="products/featured?limit=6" />
        </Section>
        <Section title="Best Sellers" href="/best-sellers">
          <Collection path="products/best-sellers?limit=6" />
        </Section>
        <Section title="Exclusive Offers" href="/shop?mode=exclusive-offers">
          <Collection path="products/exclusive-offers?limit=6" />
        </Section>
        <Section title="Deals of the Day" href="/shop?mode=deals-of-the-day">
          <Collection path="products/deals-of-the-day?limit=6" />
        </Section>
      </StoreData>
      <Section title="Customer Reviews">
        <Reviews />
      </Section>
    </>
  );
}
