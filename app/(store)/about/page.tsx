import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import {
  ArrowUpRight,
  CookingPot,
  House,
  Headphones,
  HeartHandshake,
} from "lucide-react";

export const metadata = pageMeta(
  "/about",
  "About Us",
  "Meet Bhavyta Enterprises, a Surat business offering kitchen tools, home essentials and everyday accessories since 2021.",
);

export default function About() {
  return (
    <article className="wrap section max-w-6xl space-y-12">
      <section className="grid md:grid-cols-[1.4fr_1fr] overflow-hidden rounded-3xl bg-blush">
        <div className="p-7 sm:p-12 space-y-6">
          <p className="eyebrow">About Bhavyta Enterprises</p>
          <h1 className="text-4xl sm:text-5xl leading-tight">
            Everyday essentials for Indian homes
          </h1>
          <p className="text-slate-700">
            We started Bhavyta Enterprises in Surat in 2021 with a simple goal.
            We wanted families to find practical products for their homes at
            wholesale prices, all in one place.
          </p>
          <Link href="/shop" className="btn">
            Explore the shop <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="relative overflow-hidden bg-ink text-white grid content-center gap-3 p-8 sm:p-12">
          <House
            aria-hidden
            className="absolute -bottom-12 -right-10 text-white/10"
            size={280}
            strokeWidth={1}
          />
          <span className="uppercase tracking-widest text-sm">
            Established in
          </span>
          <strong className="text-7xl sm:text-8xl tracking-tighter">
            2021<span className="text-red-500">.</span>
          </strong>
          <p>Surat, Gujarat &middot; India</p>
        </div>
      </section>
      <section className="space-y-5">
        <h2 className="text-3xl font-bold">What you can find here</h2>
        <div className="grid sm:grid-cols-3 gap-5">
          {[
            {
              Icon: CookingPot,
              title: "Kitchen tools",
              body: "Utensils and small tools for preparing meals, cooking and cleaning up.",
            },
            {
              Icon: House,
              title: "Home essentials",
              body: "Household supplies, organisers and decorative pieces for the spaces you use most.",
            },
            {
              Icon: Headphones,
              title: "Personal accessories",
              body: "Gadgets, accessories and personal care products for home and on the go.",
            },
          ].map(({ Icon, title, body }) => (
            <div key={title} className="panel">
              <Icon className="text-red-600" size={30} />
              <h3>{title}</h3>
              <p className="text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="row justify-between rounded-2xl p-6 sm:p-9 bg-blush">
        <div className="max-w-xl space-y-2">
          <h2 className="font-bold">Choosing between products?</h2>
          <p>
            Send us the product names and tell us what you need. Our team can
            help you compare features and check availability.
          </p>
        </div>
        <Link className="btn" href="/contact">
          <HeartHandshake size={19} />
          Contact our team
        </Link>
      </section>
    </article>
  );
}
