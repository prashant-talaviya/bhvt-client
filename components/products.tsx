"use client";
import {
  defaultOption,
  optionPrice,
  coverImage,
  type Pricing,
  type Variant,
} from "@/lib/product-pricing";
export { defaultOption, optionPrice, coverImage } from "@/lib/product-pricing";

import { ProductDescription } from "./product-description";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { Heart, ImageIcon, Star, ShoppingBag } from "lucide-react";
import { money, photo } from "@/lib/utils";
import { save, useShop, openCartDrawer } from "@/store/shop";
import { Action, Loading, Empty, Problem, useData, attempt } from "./common";
import type { Product, Review } from "@/types";
export function Picture({
  id,
  alt,
  eager,
  preview,
}: {
  id?: string;
  alt: string;
  eager?: boolean;
  preview?: boolean;
}) {
  const src = preview ? id : photo(id);
  const [failed, setFailed] = useState<string>();
  return (
    <div className="relative grid place-items-center bg-stone-100 rounded-xl overflow-hidden aspect-square">
      {src && failed !== src ? (
        <Image
          onError={() => setFailed(src)}
          loading={eager ? "eager" : "lazy"}
          fill
          sizes="(max-width:700px) 50vw, 30vw"
          className="object-cover"
          src={src}
          alt={alt}
        />
      ) : (
        <ImageIcon className="text-stone-400" />
      )}
    </div>
  );
}
export function Rating({ p }: { p: Product }) {
  return (
    <span className="inline-flex text-sm items-center gap-1">
      <Star size={15} fill="#e39930" color="#e39930" />
      {p.reviewCount
        ? p.rating.toFixed(1) + " (" + p.reviewCount + ")"
        : "No reviews"}
    </span>
  );
}
export function Price({ p, selected }: { p: Pricing; selected?: Variant }) {
  const { price, regularPrice } = optionPrice(p, selected ?? defaultOption(p));
  return (
    <div className="row !gap-2">
      <b>{money(price)}</b>
      {regularPrice > price && (
        <>
          <del className="muted">{money(regularPrice)}</del>
          <span className="text-xs font-bold text-[#087a58]">
            {Math.floor(((regularPrice - price) * 100) / regularPrice)}% off
          </span>
        </>
      )}
    </div>
  );
}
export function Wish({ p }: { p: Product }) {
  const { user, wishlist } = useShop(),
    router = useRouter(),
    path = usePathname();
  const active = wishlist.some((x) => x._id === p._id);
  return (
    <button
      aria-pressed={active}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      className="bg-white p-2 rounded-full text-ink aria-pressed:text-red-600"
      onClick={() =>
        user
          ? attempt(
              () => save(p._id, active),
              active ? "Removed from wishlist" : "Saved to wishlist",
            )
          : router.push("/login?next=" + encodeURIComponent(path))
      }
    >
      <Heart size={19} fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Add({
  p,
  selected,
  quantity = 1,
  buy = false,
  move = false,
}: {
  p: Product;
  selected?: string;
  quantity?: number;
  buy?: boolean;
  move?: boolean;
}) {
  const { user, changeCart } = useShop(),
    router = useRouter();
  const choice =
    p.variants.find((v) => v.name === selected) ?? defaultOption(p);
  const action = buy ? "Buy now" : move ? "Move to cart" : "Add to cart";
  return (
    <Action
      disabled={
        quantity > 99 ||
        !p.available ||
        quantity > p.available ||
        quantity < 1 ||
        !Number.isInteger(quantity)
      }
      className={
        "!px-3 w-full " +
        (buy ? "!bg-[#fcc50b] !text-black !border-transparent" : "")
      }
      confirm={
        choice
          ? p.name +
            " - " +
            choice.name +
            " (" +
            quantity +
            " x " +
            money(optionPrice(p, choice).price) +
            "). Continue with this variant?"
          : undefined
      }
      confirmLabel={action}
      variant={buy ? "outline" : "default"}
      run={async () => {
        const page = "/product/" + p.slug + (move ? "?move=1" : "");
        if (move && !user)
          return router.push("/login?next=" + encodeURIComponent(page));
        await changeCart({
          product: p._id,
          ...(choice ? { variant: choice.name } : {}),
          quantity,
        });
        if (move) await save(p._id, true);
        if (buy) router.push("/checkout");
        else {
          openCartDrawer();
          toast.success(move ? "Moved to cart" : "Added to cart", {
            position: "top-center",
            duration: 1800,
          });
        }
      }}
    >
      <ShoppingBag size={16} />
      {!p.available ? "Sold out" : action}
    </Action>
  );
}
function ProductBadge({
  p,
}: {
  p: Pick<Product, "topTag" | "available" | "bestSeller" | "featured">;
}) {
  const badge =
    p.topTag?.trim() ||
    (!p.available
      ? "Sold out"
      : p.bestSeller
        ? "Bestseller"
        : p.featured
          ? "Featured"
          : "");
  return badge ? <span className="productBadge">{badge}</span> : null;
}
export function ProductCaption({
  p,
}: {
  p: Pick<
    Product,
    | "name"
    | "specifications"
    | "shortDescription"
    | "brand"
    | "available"
    | "reviewCount"
    | "rating"
    | "featured"
    | "topTag"
    | "bottomTag"
    | "bestSeller"
  >;
}) {
  const words = p.name.trim().split(/\s+/);
  const title = words.length > 10 ? words.slice(0, 10).join(" ") + "…" : p.name;
  return (
    <>
      <div
        className={
          p.bottomTag?.trim() ? "featureStrip yellowCaption" : "featureStrip"
        }
      >
        <span>
          {p.bottomTag?.trim() ||
            (p.specifications[0]
              ? p.specifications[0].value
              : p.shortDescription ||
                p.brand ||
                (p.available ? "In stock" : "Sold out"))}
        </span>
        {p.reviewCount > 0 && (
          <small>
            <Star size={12} fill="#fcc50b" color="#d99a00" />
            {p.rating.toFixed(1)}
          </small>
        )}
      </div>
      <ProductBadge p={p} />
      <h3 title={p.name} aria-label={p.name}>
        {title}
      </h3>
    </>
  );
}
export function Cards({
  items,
  move = false,
}: {
  items: Product[];
  move?: boolean;
}) {
  return items.length ? (
    <div className="cards">
      {items.map((p) => (
        <article key={p._id} className="productCard relative flex flex-col">
          <Link href={"/product/" + p.slug}>
            <Picture id={coverImage(p)} alt={p.name} />
            <ProductCaption p={p} />
          </Link>
          <div className="absolute right-2 top-2">
            <Wish p={p} />
          </div>
          <Price p={p} />
          <div className="mt-auto p-2">
            <Add p={p} move={move} />
          </div>
        </article>
      ))}
    </div>
  ) : (
    <Empty>No products available here yet.</Empty>
  );
}
export function Collection({ path, move }: { path: string; move?: boolean }) {
  const { data, error, mutate } = useData<Product[]>(path);
  return error ? (
    <Problem error={error} retry={mutate} />
  ) : data ? (
    <Cards move={move} items={data.data} />
  ) : (
    <Loading />
  );
}
function ReviewCards({ reviews }: { reviews: Review[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {reviews.map((r) => (
        <figure className="panel flex flex-col gap-3" key={r._id}>
          <div className="flex items-center justify-between gap-2">
            <b
              className="text-amber-600"
              aria-label={r.rating + " out of 5 stars"}
            >
              {"\u2605".repeat(r.rating)}
            </b>
            <span className="text-xs font-medium text-slate-600">
              {r.source === "SAMPLE"
                ? "Fictional sample"
                : r.source === "ADMIN"
                  ? "Added by staff"
                  : "Verified purchase"}
            </span>
          </div>
          <blockquote>{r.feedback}</blockquote>
          {(r.displayName || r.productName) && (
            <figcaption className="mt-auto border-t border-slate-200 pt-3 text-sm">
              <b>{r.displayName}</b>
              {r.city && ", " + r.city}
              <div className="muted">{r.productName}</div>
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}
export function Reviews({ product }: { product?: string }) {
  const { data, error, mutate } = useData<Review[]>(
    product ? "reviews?product=" + product : "reviews/latest",
  );
  return error ? (
    <Problem error={error} retry={mutate} />
  ) : !data ? (
    <Loading />
  ) : !data.data.length ? (
    <Empty>No customer reviews yet.</Empty>
  ) : (
    <ReviewCards reviews={data.data} />
  );
}
export function Details({ slug, move }: { slug: string; move: boolean }) {
  const { data, error, mutate } = useData<Product>(
    "products/slug?slug=" + encodeURIComponent(slug),
  );
  if (error) return <Problem error={error} retry={mutate} />;
  if (!data) return <Loading />;
  return <ProductView p={data.data} move={move} />;
}
export function ProductView({
  p,
  move = false,
  preview = false,
}: {
  p: Product;
  move?: boolean;
  preview?: boolean;
}) {
  const [i, set] = useState(0),
    [variant, pick] = useState(""),
    [qty, count] = useState(1);
  const selected =
    p.variants.find((v) => v.name === variant) ?? defaultOption(p);
  const gallery = selected?.images?.length
    ? selected.images
    : p.images.length
      ? p.images
      : (p.variants.find((v) => v.images?.length)?.images ?? []);
  return (
    <div className="productDetails wrap section space-y-10">
      <nav aria-label="Breadcrumb" className="crumbs">
        {preview ? <span>Home</span> : <Link href="/">Home</Link>}
        <span>/</span>
        {preview ? <span>Shop</span> : <Link href="/shop">Shop</Link>}
        <span>/</span>
        <span aria-current="page">{p.name}</span>
      </nav>
      <div className="grid2 md:!gap-14 items-start">
        <div>
          <div className="relative">
            <Picture
              eager
              preview={preview}
              key={gallery[i]}
              id={gallery[i] ?? gallery[0]}
              alt={[p.name, selected?.name].filter(Boolean).join(" ")}
            />
            <ProductBadge p={p} />
            {p.bottomTag?.trim() && (
              <div className="yellowCaption">{p.bottomTag.trim()}</div>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="row mt-3">
              {gallery.map((img, n) => (
                <button
                  className={
                    "w-16 rounded-xl " +
                    (i === n ? "ring-2 ring-black ring-offset-2" : "")
                  }
                  key={img}
                  aria-pressed={i === n}
                  onClick={() => set(n)}
                >
                  <Picture preview={preview} id={img} alt={"View " + (n + 1)} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-5">
          <div className="row justify-between">
            <span className="eyebrow">
              {p.brand && p.brand + " / "}SKU {p.sku}
            </span>
            {preview ? <Heart aria-hidden size={20} /> : <Wish p={p} />}
          </div>
          <h1>{p.name}</h1>
          <Rating p={p} />
          <div
            aria-live="polite"
            className="text-3xl rounded-lg p-4 bg-[#f4f7f9]"
          >
            <Price p={p} selected={selected} />
          </div>
          <p>{p.shortDescription}</p>
          {p.variants.length > 0 && (
            <div>
              <h3 className="!text-base mb-3">Available options</h3>
              <div className="row">
                {p.variants.map((v) => (
                  <button
                    key={v.name}
                    aria-pressed={selected?.name === v.name}
                    onClick={() => {
                      pick(v.name);
                      set(0);
                    }}
                    className="px-4 py-2 text-sm border rounded-lg border-stone-300 aria-pressed:bg-ink aria-pressed:text-white"
                  >
                    {v.name} <b>{money(optionPrice(p, v).price)}</b>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="row">
            <div className="flex items-center border border-slate-200 rounded-lg">
              <button
                className="p-3"
                aria-label="Decrease"
                disabled={qty <= 1}
                onClick={() => count(qty - 1)}
              >
                −
              </button>
              <b className="w-9 text-center">{qty}</b>
              <button
                className="p-3"
                aria-label="Increase"
                disabled={qty >= Math.min(99, p.available)}
                onClick={() => count(qty + 1)}
              >
                +
              </button>
            </div>
            <span className="text-sm text-emerald-700">
              {p.available} in stock
            </span>
          </div>
          {preview ? (
            <div className="grid2">
              <button className="btn" disabled>
                Add to cart
              </button>
              <button className="btn !bg-[#fcc50b] !text-black" disabled>
                Buy now
              </button>
            </div>
          ) : (
            <div className="grid2">
              <Add p={p} selected={variant} quantity={qty} move={move} />
              <Add p={p} selected={variant} quantity={qty} buy />
            </div>
          )}
          <p className="muted">Delivery charges are calculated at checkout.</p>
          <ProductDescription text={p.description} html={p.descriptionHtml} />
          {!!p.specifications.length && (
            <section className="specifications">
              <h3>Specifications</h3>
              <dl>
                {p.specifications.map((s) => (
                  <div key={s.key}>
                    <dt>{s.key}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
      {!preview && (
        <>
          <h2>Customer reviews</h2>
          <Reviews product={p._id} />
          <h2>You may also like</h2>
          <Collection path={"products/related/" + p._id + "?limit=4"} />
        </>
      )}
    </div>
  );
}
