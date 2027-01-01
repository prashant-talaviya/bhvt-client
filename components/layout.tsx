"use client";
import { Brand } from "@/components/brand";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useCartDrawer, useMenu, useShop } from "@/store/shop";
import { CartDrawer } from "@/components/cart-drawer";
import { useState, useEffect, useRef } from "react";
const links = [
  ["Home", "/"],
  ["Shop", "/shop"],
  ["Deals", "/deals"],
  ["Best Sellers", "/best-sellers"],
  ["About Us", "/about"],
  ["Contact Us", "/contact"],
];
export function Header() {
  const { open, toggle } = useMenu(),
    setCartOpen = useCartDrawer((s) => s.setOpen),
    { user, wishlist, cart } = useShop(),
    path = usePathname(),
    router = useRouter();
  const [search, set] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const profile = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (search) input.current?.focus();
    function dismiss(e: KeyboardEvent) {
      if (e.key === "Escape") {
        set(false);
        toggle(false);
        if (profile.current) profile.current.open = false;
      }
    }
    function outside(e: PointerEvent) {
      if (profile.current && !profile.current.contains(e.target as Node))
        profile.current.open = false;
    }
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", outside);
    };
  }, [search, toggle]);
  useEffect(() => {
    if (profile.current) profile.current.open = false;
    set(false);
    toggle(false);
  }, [path, toggle]);
  const nav = links.map(([label, url]) => (
    <Link
      key={url}
      aria-current={path === url ? "page" : undefined}
      href={url}
      onClick={() => toggle(false)}
      className={
        path === url
          ? "text-ink font-bold decoration-[#ed1c24] underline underline-offset-[9px] decoration-2"
          : ""
      }
    >
      {label}
    </Link>
  ));
  return (
    <>
      <div className="announcement text-center text-[12px] py-2.5">
        Discover our <b>everyday essentials</b>{" "}
        <Link className="underline ml-2 font-semibold" href="/shop">
          Shop Now
        </Link>
      </div>
      <header className="storeHeader sticky top-0 z-40 bg-white shadow-[0_1px_0_#4111220c]">
        <div className="wrap relative h-[74px] md:h-[82px] flex items-center justify-between gap-3">
          <button
            className="lg:hidden"
            aria-expanded={open}
            onClick={() => {
              toggle(!open);
              set(false);
            }}
            aria-label="Menu"
          >
            {open ? <X /> : <Menu />}
          </button>
          <Brand className="max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2" />
          <nav className="hidden lg:flex gap-[clamp(14px,2vw,36px)] text-[15px] font-medium">
            {nav}
          </nav>
          <div className="flex items-center gap-3 md:gap-5 ml-auto lg:ml-0">
            <form
              className={
                (search
                  ? "absolute top-full left-0 w-full bg-white p-3 flex"
                  : "hidden xl:flex") + " items-center relativeSearch"
              }
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get("q")).trim();
                router.push("/shop?q=" + encodeURIComponent(q));
                set(false);
                toggle(false);
              }}
            >
              <label className="relative w-full">
                <Search
                  size={18}
                  className="absolute top-3 left-4 text-stone-500"
                />
                <input
                  ref={input}
                  name="q"
                  aria-label="Search products"
                  placeholder="Search products..."
                  className="!rounded-full !pl-11 !py-2.5 !bg-[#f4f5f7] !border-transparent xl:!w-[17vw] xl:max-w-[280px]"
                />
              </label>
            </form>
            <button
              aria-label={search ? "Close search" : "Search"}
              aria-expanded={search}
              className="max-lg:absolute max-lg:left-10 xl:hidden"
              onClick={() => {
                set(!search);
                toggle(false);
              }}
            >
              {search ? <X size={21} /> : <Search size={21} />}
            </button>
            {[["Wishlist", "/wishlist", Heart, wishlist.length]].map(
              (entry) => {
                const [label, url, Icon, count] = entry as [
                  string,
                  string,
                  typeof Heart,
                  number,
                ];
                return (
                  <Link
                    key={url}
                    href={url}
                    aria-label={label}
                    className="relative"
                  >
                    <Icon className="size-[21px] md:size-6" strokeWidth={1.7} />
                    {(count > 0 || label === "Cart") && (
                      <span className="absolute text-[10px] bg-[#ed1c24] text-white rounded-full min-w-4 h-4 text-center -top-1.5 -right-2">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              },
            )}
            <button
              type="button"
              aria-label="Cart"
              className="relative"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag
                className="size-[21px] md:size-6"
                strokeWidth={1.7}
              />
              <span className="absolute text-[10px] bg-[#ed1c24] text-white rounded-full min-w-4 h-4 text-center -top-1.5 -right-2">
                {cart?.items.reduce((n, l) => n + l.quantity, 0) || 0}
              </span>
            </button>
            {user ? (
              <details ref={profile} className="relative">
                <summary className="list-none" aria-label="Profile">
                  <UserRound />
                </summary>
                <div className="absolute right-0 top-10 panel w-48 grid">
                  <Link href="/account" className="break-words">
                    <b className="block truncate">{user.fullName}</b>
                    <span className="text-sm text-wine underline">
                      Manage profile
                    </span>
                  </Link>
                  <Link href="/account/orders">My orders</Link>
                  <Link href="/account/addresses">Addresses</Link>
                </div>
              </details>
            ) : (
              <Link href="/login" aria-label="Login">
                <UserRound
                  className="size-[21px] md:size-6"
                  strokeWidth={1.7}
                />
              </Link>
            )}
          </div>
        </div>
        {open && (
          <nav className="mobileLinks wrap grid gap-5 pb-6 lg:hidden">
            {nav}
          </nav>
        )}
      </header>
      <CartDrawer />
    </>
  );
}
export function Footer() {
  return (
    <footer className="storeFooter mt-14 pt-14">
      <div className="wrap grid grid-cols-2 lg:grid-cols-4 gap-8 pb-12">
        <div className="col-span-2 lg:col-span-1">
          <Brand />
          <p className="muted mt-4 max-w-64">
            Thoughtful finds for your home, your family and your daily routine.
          </p>
        </div>
        {[
          ["Explore", ...links.slice(1, 5)],
          [
            "Support",
            ["Contact Us", "/contact"],
            ["Track order", "/track-order"],
            ["My account", "/account"],
            ["Wishlist", "/wishlist"],
          ],
          [
            "Policies",
            ["Privacy policy", "/privacy"],
            ["Terms and conditions", "/terms"],
            ["Shipping policy", "/shipping"],
            ["Returns and refunds", "/returns"],
          ],
        ].map(([title, ...items]) => (
          <div key={String(title)} className="space-y-3">
            <h3>{title}</h3>
            {items.map(([name, url]) => (
              <Link key={url} href={url} className="block text-sm">
                {name}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="wrap text-sm border-t border-slate-200 py-5">
        © {new Date().getFullYear()} Bhavyta Enterprises
      </div>
    </footer>
  );
}
