"use client";
import { useState } from "react";
import { money } from "@/lib/utils";
import type { Cart } from "@/types";
import { useShop } from "@/store/shop";
import { Action, useData } from "./common";
import { Picture } from "./products";

type Available = { cod: boolean; online: boolean; testMode: boolean };
export function useCheckoutPricing(base: Cart, available?: Available) {
  const [choice, choose] = useState("");
  const [adding, setAdding] = useState(false);
  const rules = base.checkout;
  const codGap = rules ? Math.max(0, rules.codMinimum - rules.net) : 0;
  const codAllowed = available?.cod && !codGap;
  const onlineAllowed =
    available?.online && (rules?.online.total ?? base.total) > 0;
  const method =
    choice === "ONLINE" && onlineAllowed
      ? "ONLINE"
      : codAllowed
        ? "COD"
        : onlineAllowed
          ? "ONLINE"
          : "";
  const cart =
    method === "ONLINE" && rules ? { ...base, ...rules.online } : base;
  return { cart, method, choose, codGap, adding, setAdding, onlineAllowed };
}
type Pricing = ReturnType<typeof useCheckoutPricing>;
export function PaymentOptions({
  pricing,
  available,
}: {
  pricing: Pricing;
  available: Available;
}) {
  const { cart, method, choose, codGap, onlineAllowed } = pricing;
  const rules = cart.checkout;
  return (
    <div className="space-y-2">
      {[
        {
          id: "COD",
          show: available.cod,
          title: "Cash on delivery",
          disabled: !!codGap,
          hint: codGap
            ? "Add " +
              money(codGap) +
              " more for COD (minimum " +
              money(rules!.codMinimum) +
              ")"
            : "Pay when your order arrives",
        },
        {
          id: "ONLINE",
          show: available.online,
          title: "Pay online",
          disabled: !onlineAllowed,
          hint:
            (rules?.onlinePercent
              ? "Extra " +
                rules.onlinePercent +
                "% off · Save " +
                money(rules.online.onlineSaving) +
                ". "
              : "") +
            (available.testMode
              ? "Razorpay test mode. No real charges."
              : "Complete payment with Razorpay"),
        },
      ].map(
        ({ id, show, title, disabled, hint }) =>
          show && (
            <label
              key={id}
              className="flex items-center gap-3 rounded-xl border border-stone-200 p-3 has-checked:border-slate-700 has-checked:bg-blush has-disabled:bg-stone-50"
            >
              <input
                type="radio"
                name="payment"
                checked={method === id}
                disabled={disabled}
                onChange={() => choose(id)}
              />
              <span>
                <b>{title}</b>
                <span
                  className={
                    "block text-xs mt-1 " +
                    (disabled ? "text-amber-800" : "text-slate-600")
                  }
                >
                  {hint}
                </span>
              </span>
            </label>
          ),
      )}
      {!method && !codGap && <p>No payment method available.</p>}
    </div>
  );
}
type Suggestion = {
  _id: string;
  name: string;
  variant?: string;
  price: number;
  image?: string;
};
export function CheckoutOffers({
  pricing,
  cod,
}: {
  pricing: Pricing;
  cod: boolean;
}) {
  const { cart, codGap, adding, setAdding } = pricing;
  const { changeCart } = useShop();
  const rules = cart.checkout;
  const goal = rules?.rewardPercent ? rules.rewardMinimum : 0;
  const remaining = Math.max(0, goal - (rules?.net ?? 0));
  const gaps = [
    remaining,
    cod ? codGap : 0,
    rules ? rules.freeAbove - rules.net : 0,
  ].filter((n) => n > 0);
  const target = gaps.length ? Math.min(...gaps) : 0;
  const exclude = cart.items.map((i) => i.product).join(",");
  const suggestions = useData<Suggestion[]>(
    rules?.suggestionCount
      ? "checkout/suggestions?target=" + target + "&exclude=" + exclude
      : null,
  );
  if (!rules) return null;
  return (
    <>
      {!!suggestions.data?.data.length && (
        <section className="space-y-3">
          <h3 className="text-base font-bold">You may also like</h3>
          <div className="max-h-60 overflow-y-auto space-y-3">
            {suggestions.data.data.map((p) => (
              <div key={p._id} className="flex items-center gap-3">
                <div className="w-12 shrink-0">
                  <Picture id={p.image} alt={p.name} />
                </div>
                <div className="flex-1 min-w-0 wrap-anywhere">
                  <b>{p.name}</b> {p.variant}
                  <div>{money(p.price)}</div>
                </div>
                <Action
                  variant="outline"
                  aria-label={"Add " + p.name}
                  disabled={adding}
                  run={async () => {
                    setAdding(true);
                    try {
                      await changeCart({
                        product: p._id,
                        quantity: 1,
                        variant: p.variant,
                      });
                    } finally {
                      setAdding(false);
                    }
                  }}
                >
                  + Add
                </Action>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
