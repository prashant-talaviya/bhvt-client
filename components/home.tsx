"use client";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  PackageSearch,
  Headphones,
  Heart,
} from "lucide-react";
import { useState } from "react";
import type { Banner, Category } from "@/types";
import { photo } from "@/lib/utils";
import { useData, Loading, Problem } from "./common";
export function Hero() {
  const { data, error, mutate } = useData<Banner[]>("banners"),
    [index, set] = useState(0);
  if (error) return <Problem error={error} retry={mutate} />;
  if (!data)
    return (
      <div className="heroSkeleton">
        <Loading />
      </div>
    );
  const slides = data.data.filter((x) => photo(x.image));
  if (!slides.length) return <h1 className="wrap pt-6">Kitchen tools and everyday essentials for Indian homes</h1>;
  const n = index % slides.length,
    b = slides[n],
    src = photo(b.image)!,
    mobile = photo(b.mobileImage || undefined);
  return (
    <section
      aria-label="Store highlights"
      aria-roledescription="carousel"
      className="hero relative overflow-hidden"
      data-side={b.desktopPosition || "left"}
      data-mobile={b.mobilePosition || "bottom"}
      data-portrait={!!mobile}
    >
      <picture className="heroArt" key={src + mobile}>
        {mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
        <img src={src} alt="" fetchPriority="high" className="heroPicture" />
      </picture>
      <div className="heroText relative" aria-live="polite" key={n}>
        <h1>{b.title}</h1>
        {b.subtitle && <p>{b.subtitle}</p>}
        <Link href={b.url} className="btn">
          {b.cta || "Explore"}
          <ArrowRight size={18} />
        </Link>
      </div>
      {slides.length > 1 && (
        <>
          <div className="slideDots">
            {slides.map((_, i) => (
              <button
                key={i}
                aria-label={"Slide " + (i + 1)}
                onClick={() => set(i)}
                aria-pressed={i === n}
              />
            ))}
          </div>
          <div className="sliderControls">
            {[ChevronLeft, ChevronRight].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? "Next slide" : "Previous slide"}
                className="p-2 bg-ink/85 text-white hover:bg-black rounded-full"
                onClick={() =>
                  set((n + (i ? 1 : -1) + slides.length) % slides.length)
                }
              >
                <Icon size={18} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
export function Categories() {
  const { data } = useData<Category[]>("categories?limit=100");
  const rows = data?.data.filter((x) => !x.parent) || [];
  if (!rows.length) return null;
  return (
    <section className="categoryShelf wrap pt-7">
      <div className="flex justify-between items-center mb-6">
        <h2>
          Shop by <strong className="accentTitle">Category</strong>
        </h2>
        <Link className="action row !gap-2" href="/shop">
          View all <ArrowRight size={17} />
        </Link>
      </div>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-x-3 md:gap-x-3 gap-y-5">
        {rows.map((c) => {
          const path = "category=" + c._id;
          const url = photo(c.image);
          return (
            <Link
              key={c._id}
              href={"/shop?" + path}
              className="group text-center font-bold text-[13px] md:text-base"
            >
              <div className="relative aspect-square rounded-xl overflow-hidden mb-3">
                {url ? (
                  <Image
                    src={url}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="20vw"
                  />
                ) : (
                  <span className="grid place-items-center h-full bg-slate-100 text-3xl">
                    {c.name[0]}
                  </span>
                )}
              </div>
              {c.name}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function Benefits() {
  return (
    <div className="benefits">
      <div className="wrap">
        {[
          {
            icon: ShieldCheck,
            first: "Secure",
            last: "Checkout",
            href: "/cart",
          },
          {
            icon: PackageSearch,
            first: "Order",
            last: "Tracking",
            href: "/track-order",
          },
          {
            icon: Heart,
            first: "Saved",
            last: "Favourites",
            href: "/wishlist",
          },
          {
            icon: Headphones,
            first: "Customer",
            last: "Support",
            href: "/contact",
          },
        ].map(({ icon: Icon, first, last, href }) => (
          <Link key={first} href={href}>
            <Icon aria-hidden />
            <span>
              <b>{first}</b>
              <br />
              {last}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function AboutImage() {
  const { data } = useData<Banner[]>("banners");
  const banner = data?.data.at(-1);
  const src = photo(banner?.image);
  return src ? (
    <Image
      width={2172}
      height={724}
      className="rounded-2xl"
      src={src}
      alt={banner?.title || ""}
    />
  ) : null;
}
