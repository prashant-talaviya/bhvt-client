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
export default function Home() {
  return (
    <>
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
      <Section title="Customer Reviews">
        <Reviews />
      </Section>
    </>
  );
}
