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
  if (!data) return <Loading />;
  const slides = data.data.filter((x) => photo(x.image));
  if (!slides.length) return null;
  const n = index % slides.length,
    b = slides[n],
    src = photo(b.image)!;
  return (
    <section
      aria-label="Store highlights"
      className={"hero relative overflow-hidden " + (n % 2 === 1 ? "care" : "")}
    >
      <Image
        key={src}
        src={src}
        alt=""
        fill
        priority
        sizes="100vw"
        className={
          "heroPicture object-cover " +
          (photo(b.mobileImage) ? "hidden md:block" : "")
        }
      />
      {photo(b.mobileImage) && (
        <Image
          src={photo(b.mobileImage)!}
          alt=""
          fill
          sizes="100vw"
          className="heroPicture md:hidden object-cover"
        />
      )}
      <div className="heroText wrap relative">
        <div className="heroTag">In the spotlight</div>
        <h1>{b.title}</h1>
        {b.subtitle && <p>{b.subtitle}</p>}
        <Link href={b.url} className="btn mt-6 md:mt-8 !px-8 !min-h-12 !gap-4">
          {b.cta || "Explore"}
          <ArrowRight size={18} />
        </Link>
      </div>
      {slides.length > 1 && (
        <>
          <div className="flex items-center gap-2 absolute bottom-5 left-1/2 -translate-x-1/2">
            {slides.map((_, i) => (
              <button
                key={i}
                aria-label={"Slide " + (i + 1)}
                onClick={() => set(i)}
                className={
                  "h-2 rounded-full " +
                  (i === n ? "w-6 bg-white" : "w-2 bg-black/40")
                }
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
    <section className="wrap pt-7">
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
