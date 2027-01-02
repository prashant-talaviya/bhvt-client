"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Trash2,
  Minus,
  Plus,
  MapPin,
  CreditCard,
  ChevronDown,
  ShoppingBag,
  X,
  Tag,
} from "lucide-react";
import { Notifications, notificationTarget } from "./notifications";
import { toast } from "sonner";
import { useShop } from "@/store/shop";
import { write } from "@/services/api";
import {
  CheckoutOffers,
  PaymentOptions,
  useCheckoutPricing,
} from "./checkout-offers";
import { pay } from "@/services/payment";
import { CartProgress } from "./cart-progress";
import { money } from "@/lib/utils";
import { Form, addressFields } from "./forms";
import { Button } from "./ui/button";
import { Cards, Picture } from "./products";
import {
  Action,
  Empty,
  Loading,
  Problem,
  useData,
  Pager,
  attempt,
} from "./common";
import type { Address, Cart, Order } from "@/types";
export function Wishlist() {
  const { saved, wishlist } = useShop();
  return (
    <>
      <h1 className="mb-8">Wishlist</h1>
      {saved.error ? (
        <Problem error={saved.error} retry={saved.mutate} />
      ) : !saved.data ? (
        <Loading />
      ) : wishlist.length ? (
        <Cards move items={wishlist} />
      ) : (
        <Empty>
          Save your favourites here.{" "}
          <Link className="action" href="/shop">
            Start browsing
          </Link>
        </Empty>
      )}
    </>
  );
}
export function AddressText({ a }: { a: Address }) {
  return (
    <span className="block">
      {[a.house, a.address, a.landmark, a.city, a.state, a.pincode, "India"]
        .filter(Boolean)
        .join(", ")}
    </span>
  );
}
export function Addresses({
  choose,
  selected,
  onEditing,
}: {
  choose?: (v: string) => void;
  selected?: string;
  onEditing?: (editing: boolean) => void;
}) {
  const { user, session } = useShop(),
    [page, setPage] = useState(1),
    { data, error, mutate } = useData<Address[]>(
      "customers/addresses?limit=20&page=" + page,
    ),
    [edit, set] = useState<Address | null>();
  function editAddress(value: Address | null | undefined) {
    set(value);
    onEditing?.(value !== undefined);
  }
  async function refresh() {
    await mutate();
    await session.mutate();
  }
  if (error) return <Problem error={error} retry={mutate} />;
  if (!data) return <Loading />;
  return (
    <div className="space-y-5">
      <div className="row justify-between">
        {choose ? (
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <MapPin size={19} />
            Delivery address
          </h2>
        ) : (
          <h1 className="text-2xl sm:text-3xl">Delivery addresses</h1>
        )}
        {!!data.data.length && edit === undefined && (
          <button className="action" onClick={() => editAddress(null)}>
            + Add address
          </button>
        )}
      </div>
      {(edit !== undefined || !data.data.length) && (
        <div className="panel">
          {edit !== undefined && (
            <div className="row justify-between">
              <h3>{edit ? "Edit address" : "New address"}</h3>
              <button className="action" onClick={() => editAddress(undefined)}>
                {choose ? "Close" : "Cancel"}
              </button>
            </div>
          )}
          <Form
            compact={!!choose}
            key={edit?._id || "new"}
            names={
              choose
                ? ["house", "pincode", "address", "city", "state", "landmark"]
                : addressFields
            }
            initial={edit || {}}
            label="Save address"
            submit={async (d) => {
              const a = await write<Address>(
                "customers/addresses" + (edit ? "/" + edit._id : ""),
                d,
                edit ? "PUT" : "POST",
              );
              await refresh();
              editAddress(undefined);
              choose?.(a._id);
              toast.success("Address saved", notificationTarget());
            }}
          />
        </div>
      )}
      {edit === undefined &&
        data.data.map((a) => (
          <div
            key={a._id}
            className={
              choose
                ? "rounded-xl border p-3 space-y-2 " +
                  (selected === a._id
                    ? "border-slate-700 bg-blush"
                    : "border-stone-200")
                : "panel wrap-anywhere " +
                  (user?.defaultAddress === a._id
                    ? "border-emerald-800/30 bg-blush/40"
                    : "")
            }
          >
            <label className="flex items-start gap-3 has-[input]:cursor-pointer">
              {choose && (
                <input
                  aria-label={"Select " + a.address}
                  type="radio"
                  className="mt-2"
                  checked={selected === a._id}
                  onChange={() => choose(a._id)}
                />
              )}
              <AddressText a={a} />
            </label>
            <div className="row">
              {user?.defaultAddress === a._id ? (
                <span className="eyebrow">Default</span>
              ) : (
                !choose && (
                  <Action
                    variant="outline"
                    success="Default address updated"
                    run={async () => {
                      await write("customers/addresses/" + a._id, {}, "PATCH");
                      await refresh();
                    }}
                  >
                    Set default
                  </Action>
                )
              )}
              <button className="action" onClick={() => editAddress(a)}>
                Edit
              </button>
              {!choose && (
                <Action
                  variant="outline"
                  success="Address removed"
                  confirm="Delete this saved address?"
                  confirmLabel="Delete address"
                  run={async () => {
                    await write("customers/addresses/" + a._id, {}, "DELETE");
                    if (page > 1 && data.data.length === 1) setPage(page - 1);
                    await refresh();
                  }}
                >
                  Delete
                </Action>
              )}
            </div>
          </div>
        ))}
      <Pager set={setPage} page={page} pages={data.meta?.totalPages || 1} />
    </div>
  );
}
export function OrderItems({
  items,
  compact = false,
}: {
  items: Cart["items"];
  compact?: boolean;
}) {
  return (
    <ul
      className={
        compact
          ? "space-y-2"
          : "divide-y divide-stone-100 border-b border-stone-100"
      }
    >
      {items.map((item) => (
        <li
          key={JSON.stringify([item.product, item.variant])}
          className={"flex items-center gap-3 " + (compact ? "" : "py-4")}
        >
          <div className={compact ? "w-11 shrink-0" : "w-16 sm:w-20 shrink-0"}>
            <Picture id={item.image} alt={item.name} />
          </div>
          <div className="min-w-0 flex-1 wrap-anywhere">
            <div className="font-semibold text-sm text-ink">{item.name}</div>
            {item.variant && (
              <div className="text-xs text-slate-600">{item.variant}</div>
            )}
            {!compact && item.sku && (
              <div className="text-xs text-stone-500">SKU {item.sku}</div>
            )}
            <div className="flex flex-wrap gap-x-3 justify-between text-sm mt-1">
              <span className="text-slate-600">
                {compact ? (
                  "Qty " + item.quantity
                ) : (
                  <>
                    {money(item.price)} &times; {item.quantity}
                  </>
                )}
              </span>
              {!compact && <b className="tabular-nums">{money(item.total)}</b>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
function CartItems({ cart }: { cart: Cart }) {
  const { changeCart } = useShop();
  return (
    <ul className="divide-y divide-stone-200">
      {cart.items.map((item, index) => {
        const key = { product: item.product, variant: item.variant };
        const label = [item.name, item.variant].filter(Boolean).join(" ");
        return (
          <li
            key={JSON.stringify(key)}
            className="grid grid-cols-[76px_minmax(0,1fr)] sm:grid-cols-[116px_minmax(0,1fr)] gap-x-4 gap-y-3 py-6 sm:gap-x-6"
          >
            <div className="sm:row-span-2">
              <Picture id={item.image} alt={item.name} eager={index === 0} />
            </div>
            <div className="grid sm:grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div className="space-y-1 wrap-anywhere">
                <h2 className="font-semibold text-base sm:text-lg leading-snug">
                  {item.name}
                </h2>
                {item.variant && (
                  <span className="inline-block bg-blush px-2 py-1 rounded-md text-xs font-medium">
                    {item.variant}
                  </span>
                )}
                {item.sku && (
                  <p className="text-xs text-stone-500">SKU {item.sku}</p>
                )}
                <p className="text-sm text-slate-600">
                  {money(item.price)} each
                </p>
              </div>
              <div className="sm:text-right tabular-nums">
                <p className="font-bold text-lg">
                  <span className="sr-only">Item subtotal </span>
                  {money(item.total)}
                </p>
                {!!item.deal && (
                  <p className="text-xs font-semibold text-emerald-700">
                    Offer saves {money(item.deal)}
                  </p>
                )}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1 flex flex-wrap gap-2 justify-between items-center">
              <div
                role="group"
                aria-label={"Quantity for " + label}
                className="inline-flex items-center rounded-xl border border-stone-300"
              >
                {[-1, 1].map((d) => (
                  <div className="flex items-center" key={d}>
                    {d === 1 && (
                      <span
                        className="w-10 text-center text-sm font-bold tabular-nums"
                        aria-live="polite"
                      >
                        {item.quantity}
                      </span>
                    )}
                    <Action
                      className="!bg-transparent !text-ink hover:!bg-blush !px-0 w-11 overflow-hidden disabled:text-xs"
                      aria-label={
                        (d < 0 ? "Decrease " : "Increase ") +
                        label +
                        " quantity"
                      }
                      disabled={item.quantity + d < 1 || item.quantity + d > 99}
                      run={() =>
                        changeCart(
                          { ...key, quantity: item.quantity + d },
                          "PATCH",
                        )
                      }
                    >
                      {d < 0 ? <Minus size={16} /> : <Plus size={16} />}
                    </Action>
                  </div>
                ))}
              </div>
              <Action
                className="!bg-transparent !px-1 !text-stone-600 hover:!text-red-700"
                aria-label={"Remove " + label}
                success="Item removed"
                confirm={"Remove " + label + " from your cart?"}
                confirmLabel="Remove"
                run={() => changeCart(key, "DELETE")}
              >
                <Trash2 size={16} /> Remove
              </Action>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
export function Totals({ cart }: { cart: Cart }) {
  return (
    <div className="grid gap-3">
      {Object.entries({
        Subtotal: cart.subtotal,
        "Offer savings": -cart.offers,
        "Coupon savings": -cart.saving,
        "Spend goal savings": -(cart.rewardSaving ?? 0),
        "Online payment savings": -(cart.onlineSaving ?? 0),
        Delivery: cart.delivery,
        Tax: cart.tax,
        Total: cart.total,
      })
        .filter(([k, v]) => v !== 0 || !k.includes("savings"))
        .map(([k, v]) => (
          <div
            key={k}
            className={
              "flex justify-between items-baseline gap-3 tabular-nums " +
              (v < 0 ? "text-emerald-700 " : "") +
              (k === "Total" ? "border-t pt-4 text-xl font-bold" : "")
            }
          >
            {k}
            <span className="font-semibold">
              {k === "Delivery" && !v ? "Free" : money(v)}
            </span>
          </div>
        ))}
    </div>
  );
}
function Coupon() {
  const { cart, basket } = useShop();
  return cart?.coupon ? (
    <Action
      variant="outline"
      run={async () => {
        await write("coupons/remove");
        toast.success("Coupon removed", notificationTarget());
        await basket.mutate();
      }}
    >
      Remove {cart.coupon}
    </Action>
  ) : (
    <Form
      names={["code"]}
      label="Apply coupon"
      submit={async (d) => {
        await write("coupons/apply", d);
        await basket.mutate();
        toast.success("Coupon applied", notificationTarget());
      }}
    />
  );
}
export function Basket({ checkout = false }: { checkout?: boolean }) {
  const { cart, basket, guest } = useShop();
  if (basket.error)
    return (
      <>
        <Problem error={basket.error} retry={basket.mutate} />
        <Action
          confirm="Remove all items from your unavailable cart?"
          confirmLabel="Clear cart"
          run={async () => {
            if (guest) sessionStorage.removeItem("guest-items");
            else await write("cart", {}, "DELETE");
            await basket.mutate();
          }}
        >
          Clear cart
        </Action>
      </>
    );
  if (!cart) return <Loading />;
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  if (!count)
    return (
      <section className="mx-auto max-w-lg text-center space-y-5 py-14">
        <ShoppingBag className="mx-auto text-slate-500" size={48} />
        <h1>Your cart is empty</h1>
        <p className="text-slate-600">Add a product to see it here.</p>
        <Link className="btn" href="/shop">
          Explore products <ArrowRight size={17} />
        </Link>
      </section>
    );
  if (!checkout)
    return (
      <div className="mx-auto max-w-7xl">
        <div className="row justify-between mb-6">
          <h1 className="flex items-center gap-3">
            Your cart{" "}
            <span className="text-sm tracking-normal font-medium rounded-full bg-blush px-3 py-1">
              {count} {count === 1 ? "item" : "items"}
            </span>
          </h1>
          <Link
            className="flex items-center gap-2 text-sm font-semibold"
            href="/shop"
          >
            <ArrowLeft size={16} />
            Continue shopping
          </Link>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
          <section
            aria-label="Cart items"
            className="min-w-0 rounded-2xl border border-stone-200 px-4 sm:px-6"
          >
            <CartItems cart={cart} />
            <div className="border-t border-stone-200 flex justify-end py-2">
              <Action
                className="!bg-transparent !text-red-700 !px-1"
                success="Cart cleared"
                confirm="Remove all items from your cart?"
                confirmLabel="Clear cart"
                run={async () => {
                  if (guest) sessionStorage.removeItem("guest-items");
                  else await write("cart", {}, "DELETE");
                  await basket.mutate();
                }}
              >
                Clear cart
              </Action>
            </div>
          </section>
          <aside
            aria-label="Order summary"
            className="min-w-0 rounded-2xl bg-slate-50 border border-slate-200 p-5 sm:p-6 space-y-5 text-sm lg:sticky lg:top-32"
          >
            <h2 className="text-xl font-bold">Order summary</h2>
            <CartProgress cart={cart} />
            <Totals cart={cart} />
            {cart.discount > 0 && (
              <p className="flex gap-2 items-center bg-emerald-50 text-emerald-800 font-semibold px-3 py-2 rounded-lg">
                <Tag size={16} />
                You save {money(cart.discount)} on this order
              </p>
            )}
            <div className="border-t border-slate-200 pt-5 [&_form]:flex [&_form]:items-end [&_form]:gap-2 [&_form>div]:mb-0 [&_form>div]:min-w-0 [&_form>div]:flex-1 [&_button]:px-3 [&_button]:max-w-full [&_button]:wrap-anywhere">
              {!guest && <Coupon />}
            </div>
            <Link className="btn w-full min-h-13 text-base" href="/checkout">
              Checkout <ArrowRight size={18} />
            </Link>
            <p className="text-center text-xs text-slate-600">
              Review your delivery address and payment method at checkout.
            </p>
          </aside>
        </div>
      </div>
    );
  return guest ? <GuestCheckout cart={cart} /> : <CheckoutDialog cart={cart} />;
}
function CheckoutItems({ cart }: { cart: Cart }) {
  return (
    <details className="group text-sm">
      <summary className="flex items-center justify-between py-2 font-medium text-wine">
        View items ({cart.items.reduce((sum, i) => sum + i.quantity, 0)}){" "}
        <span className="group-open:rotate-180">
          <ChevronDown size={18} />
        </span>
      </summary>
      <div className="max-h-52 overflow-y-auto space-y-3 py-2">
        {cart.items.map((i) => (
          <div key={i.product + i.variant} className="flex gap-3 items-center">
            <div className="w-14 shrink-0">
              <Picture id={i.image} alt={i.name} />
            </div>
            <div className="flex-1 min-w-0 wrap-anywhere">
              <b>{i.name}</b> {i.variant}
              <div className="muted">
                {money(i.price)} × {i.quantity}
              </div>
            </div>
            <b>{money(i.total)}</b>
          </div>
        ))}
      </div>
    </details>
  );
}
function CheckoutDialog({ cart: base }: { cart: Cart }) {
  const { user, basket } = useShop(),
    router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [address, pick] = useState<string>(),
    [editing, setEditing] = useState(false),
    [busy, setBusy] = useState(false);
  const options = useData<{ online: boolean; cod: boolean; testMode: boolean }>(
    "checkout/options",
  );
  const addresses = useData<Address[]>("customers/addresses?limit=20&page=1");
  const saved = addresses.data?.data;
  const selected = address ?? user?.defaultAddress ?? saved?.[0]?._id;
  const available = options.data?.data;
  const pricing = useCheckoutPricing(base, available);
  const { cart, method, adding } = pricing;
  const ready =
    selected &&
    saved?.length &&
    !editing &&
    !addresses.error &&
    !options.error &&
    !!method &&
    !adding;

  useEffect(() => {
    const el = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, []);
  function close() {
    if (!busy) router.replace("/cart");
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="checkout-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="m-auto w-full max-w-4xl max-h-dvh rounded-t-3xl sm:rounded-3xl sm:w-[94vw] sm:max-h-[92dvh] overflow-hidden shadow-2xl backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm text-ink max-sm:mb-0"
    >
      <Notifications checkout />
      <div className="flex flex-col max-h-dvh sm:max-h-[92dvh]">
        <header className="flex items-center justify-between border-b border-stone-200 px-5 py-3 sm:px-7">
          <h1 id="checkout-title" className="text-2xl">
            Checkout
          </h1>
          <button
            disabled={busy}
            aria-label="Close checkout and return to cart"
            className="rounded-full bg-blush p-2.5"
            onClick={close}
          >
            <X size={20} />
          </button>
        </header>
        <div inert={busy} className="overflow-y-auto overscroll-contain">
          <div className="grid md:grid-cols-[1.2fr_1fr] text-sm">
            <section className="min-w-0 p-4 sm:p-6 space-y-4">
              <div>
                <b>{user?.fullName}</b>
                <span className="block muted">{user?.mobile}</span>
              </div>
              <Addresses
                choose={pick}
                selected={selected}
                onEditing={setEditing}
              />
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <CreditCard size={19} />
                Payment method
              </h2>
              {options.error ? (
                <Problem error={options.error} retry={options.mutate} />
              ) : !available ? (
                <Loading />
              ) : (
                <PaymentOptions pricing={pricing} available={available} />
              )}
            </section>
            <aside className="min-w-0 bg-stone-50 p-4 sm:p-6 space-y-3">
              <div className="row justify-between">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <ShoppingBag size={18} />
                  Order summary
                </h2>
                <button className="action" onClick={close}>
                  Edit cart
                </button>
              </div>
              <CheckoutItems cart={cart} />
              {cart.coupon ? (
                <Coupon />
              ) : (
                <details className="border-y border-stone-200 py-4 open:space-y-3">
                  <summary className="font-semibold">
                    <Tag className="inline mx-1" size={16} />
                    Add a coupon
                  </summary>
                  <Coupon />
                </details>
              )}
              <CartProgress cart={cart} />
              <Totals cart={cart} />
              <CheckoutOffers pricing={pricing} cod={!!available?.cod} />
            </aside>
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-5 py-4 sm:px-7">
          <span className="text-sm text-slate-600" role="status">
            {editing || !selected
              ? "Save a delivery address to continue"
              : method === "COD"
                ? "Pay on delivery"
                : method === "ONLINE"
                  ? "Pay via Razorpay"
                  : "Select a payment method"}
          </span>
          <Action
            className="w-full sm:w-auto min-h-12"
            disabled={!ready || busy || basket.isValidating}
            run={async () => {
              if (!ready) return;
              setBusy(true);
              try {
                const key =
                  "checkout-" +
                  user?._id +
                  "-" +
                  JSON.stringify([
                    method,
                    selected,
                    cart.items.map((i) => [i.product, i.variant, i.quantity]),
                    cart.total,
                  ]);
                const uuid = sessionStorage.getItem(key) || crypto.randomUUID();
                sessionStorage.setItem(key, uuid);
                const order = await write<Order>(
                  "orders",
                  { address: selected, method, total: cart.total },
                  "POST",
                  uuid,
                );
                sessionStorage.removeItem(key);
                dialog.current?.close();
                if (order.method === "ONLINE")
                  await attempt(() => pay(order._id), "Payment verified");
                router.replace("/account/orders/" + order._id + "?placed=1");
                await basket.mutate();
              } finally {
                setBusy(false);
              }
            }}
          >
            {method === "ONLINE" ? "Place order & pay" : "Place order"} ·{" "}
            {money(cart.total)}
          </Action>
        </footer>
      </div>
    </dialog>
  );
}
export function Checkout() {
  return <Basket checkout />;
}

function GuestCheckout({ cart: base }: { cart: Cart }) {
  const options = useData<{ cod: boolean; online: boolean; testMode: boolean }>(
    "checkout/options",
  );
  const available = options.data?.data;

  const pricing = useCheckoutPricing(base, available);
  const { cart, method, adding } = pricing;
  const [details, setDetails] = useState<Record<string, string>>({});
  const [step, setStep] = useState<
    "details" | "payment" | "email" | "otp" | "verified"
  >("details");
  const [email, setEmail] = useState("");
  const [seconds, count] = useState(0);
  const [token, setToken] = useState("");
  const [placing, setPlacing] = useState(false);
  const key = useRef("");
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, []);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => count(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  async function send(value: string) {
    await write("auth/send-otp", { email: value });
    setEmail(value);
    count(60);
    setToken("");
    setStep("otp");
  }
  const placeLabel =
    (method === "ONLINE" ? "Place order & pay" : "Place order") +
    " · " +
    money(cart.total);
  async function place() {
    key.current ||= crypto.randomUUID();
    const lines = cart.items.map(({ product, quantity, variant }) => ({
      product,
      quantity,
      variant,
    }));
    const order = await write<Order>(
      "orders",
      { delivery: details, method, lines, total: cart.total },
      "POST",
      key.current,
    );
    sessionStorage.removeItem("guest-items");
    dialog.current?.close();
    if (order.method === "ONLINE")
      await attempt(() => pay(order._id), "Payment verified");
    location.replace("/account/orders/" + order._id + "?placed=1");
  }
  async function verify(otp: string) {
    let registrationToken = token;
    if (!registrationToken) {
      const result = await write<{ registrationToken?: string }>(
        "auth/verify-otp",
        { email, otp },
      );
      registrationToken = result.registrationToken || "";
      setToken(registrationToken);
    }
    if (registrationToken)
      await write("auth/register", { ...details, registrationToken });
    setStep("verified");
    setPlacing(true);
    try {
      await place();
    } catch (error) {
      setPlacing(false);
      throw error;
    }
  }
  const stage = step === "details" ? 0 : step === "payment" ? 1 : 2;
  const back = () => {
    if (step === "details") router.replace("/cart");
    else if (step === "payment") setStep("details");
    else if (step === "email" || step === "otp") setStep("payment");
  };
  return (
    <dialog
      ref={dialog}
      aria-labelledby="checkout-title"
      onCancel={(e) => {
        e.preventDefault();
        if (step !== "verified") back();
      }}
      className="m-auto w-full max-w-4xl max-h-dvh overflow-hidden text-ink sm:w-[94vw] sm:rounded-3xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
    >
      <Notifications checkout />
      <div className="flex flex-col max-h-dvh sm:max-h-[92dvh]">
        <header className="shrink-0 border-b border-stone-200 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {step !== "verified" && (
              <button
                aria-label={stage ? "Previous step" : "Return to cart"}
                onClick={back}
                className="rounded-full bg-blush p-2"
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <h1 id="checkout-title" className="text-xl">
              Checkout
            </h1>
            <b className="ml-auto text-lg tabular-nums">{money(cart.total)}</b>
            {step !== "verified" && (
              <button
                aria-label="Close checkout"
                onClick={() => router.replace("/cart")}
                className="p-1"
              >
                <X size={20} />
              </button>
            )}
          </div>
          <ol className="grid grid-cols-3 gap-2 mt-3">
            {["Delivery", "Payment", "Verify"].map((title, i) => (
              <li
                key={title}
                aria-current={stage === i ? "step" : undefined}
                className={
                  "pt-1.5 border-t-[3px] rounded-sm text-xs font-semibold " +
                  (i <= stage
                    ? "border-wine text-wine"
                    : "border-stone-200 text-stone-500")
                }
              >
                {i + 1}. {title}
              </li>
            ))}
          </ol>
        </header>
        <div ref={scroller} className="overflow-y-auto overscroll-contain">
          <div className="grid md:grid-cols-[1.25fr_1fr]">
            <section className="min-w-0 p-4 sm:p-6 space-y-4 text-sm [&_form>.btn]:w-full">
              <h2
                ref={heading}
                tabIndex={-1}
                className="text-lg font-bold outline-none"
              >
                {
                  [
                    "Delivery details",
                    "Payment method",
                    step === "verified"
                      ? "Email verified"
                      : "Verify your email",
                  ][stage]
                }
              </h2>
              {step === "details" ? (
                <Form
                  key="details"
                  compact
                  initial={details}
                  names={[
                    "fullName",
                    "mobile",
                    "house",
                    "pincode",
                    "address",
                    "city",
                    "state",
                    "landmark",
                  ]}
                  label="Continue to payment"
                  submit={async (d) => {
                    setDetails(d);
                    setStep("payment");
                  }}
                />
              ) : step === "payment" ? (
                <>
                  {options.error ? (
                    <Problem error={options.error} retry={options.mutate} />
                  ) : !available ? (
                    <Loading />
                  ) : (
                    <PaymentOptions pricing={pricing} available={available} />
                  )}
                  <div className="rounded-xl bg-blush p-3 wrap-anywhere">
                    <div className="row justify-between">
                      <b>{details.fullName}</b>
                      <button
                        className="action"
                        onClick={() => setStep("details")}
                      >
                        Edit details
                      </button>
                    </div>
                    <p>{details.mobile}</p>
                    <p>
                      {[
                        details.house,
                        details.address,
                        details.landmark,
                        details.city,
                        details.state,
                        details.pincode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </>
              ) : step === "email" ? (
                <>
                  <p>
                    We'll send a six-digit code to confirm your email before
                    placing your order.
                  </p>
                  <Form
                    key="email"
                    names={["email"]}
                    initial={{ email }}
                    label="Send verification code"
                    submit={(d) => send(d.email)}
                  />
                </>
              ) : step === "otp" ? (
                <>
                  <p>
                    Enter the six-digit code sent to <b>{email}</b> to sign in
                    or create your account and place this order.
                  </p>
                  <Form
                    key="otp"
                    names={["otp"]}
                    label={"Verify & " + placeLabel}
                    submit={(d) => verify(d.otp)}
                  />
                  <div className="flex flex-wrap gap-4 items-center">
                    <Action disabled={seconds > 0} run={() => send(email)}>
                      {seconds ? "Resend in " + seconds + "s" : "Resend code"}
                    </Action>
                    <button
                      className="underline"
                      onClick={() => setStep("email")}
                    >
                      Change email
                    </button>
                  </div>
                </>
              ) : placing ? (
                <p role="status">Placing your order…</p>
              ) : (
                <div className="row">
                  <Action run={place}>{placeLabel}</Action>
                  <Link className="action" href="/cart">Review cart</Link>
                </div>
              )}
            </section>
            <aside className="min-w-0 bg-stone-50 px-4 py-3 sm:p-6 space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <h3 className="text-base">Order summary</h3>
                {step !== "verified" && (
                  <Link href="/cart" className="action">
                    Edit cart
                  </Link>
                )}
              </div>
              <CheckoutItems cart={cart} />
              <Totals cart={cart} />
              {stage === 2 && (
                <p className="font-semibold">
                  {method === "COD" ? "Cash on delivery" : "Pay online"}
                </p>
              )}
              {step === "payment" && (
                <>
                  <CartProgress cart={cart} />
                  <CheckoutOffers pricing={pricing} cod={!!available?.cod} />
                </>
              )}
            </aside>
          </div>
        </div>
        {step === "payment" && (
          <footer className="shrink-0 border-t border-stone-200 bg-white px-4 py-3">
            <Button
              className="w-full min-h-12"
              disabled={!method || adding}
              onClick={() => setStep("email")}
            >
              Continue to email verification <ArrowRight size={18} />
            </Button>
          </footer>
        )}
      </div>
    </dialog>
  );
}
