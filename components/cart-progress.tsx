import { Banknote, Check, Truck, BadgePercent } from "lucide-react";
import { money } from "@/lib/utils";
import type { Cart } from "@/types";

export function CartProgress({ cart }: { cart: Cart }) {
  const rules = cart.checkout;
  if (!rules || !cart.items.length) return null;
  const { net, rewardPercent, rewardMinimum, codMinimum, freeAbove } = rules;
  const steps = [
    {
      amount: rewardPercent ? rewardMinimum : 0,
      label: rewardPercent + "% off",
      Icon: BadgePercent,
    },
    { amount: codMinimum, label: "COD", Icon: Banknote },
    { amount: freeAbove, label: "Free shipping", Icon: Truck },
  ]
    .filter((s) => s.amount > 0)
    .sort((a, b) => a.amount - b.amount);
  if (!steps.length) return null;
  const next = steps.find((s) => s.amount > net);
  const amounts = [...new Set(steps.map((s) => s.amount))];
  const headline = next
    ? "Spend " +
      money(next.amount - net) +
      " more for " +
      steps
        .filter((s) => s.amount === next.amount)
        .map((s) => (s.Icon === Truck ? "free shipping" : s.label))
        .join(" and ")
    : "All cart benefits unlocked";
  return (
    <section
      aria-label="Cart benefits"
      className="border-b border-stone-200 pb-4 mb-3 text-center text-ink"
    >
      <div
        role="status"
        aria-atomic="true"
        className="font-semibold text-sm sm:text-base"
      >
        {headline}
      </div>
      <div
        className="mt-3 grid pr-10"
        style={{
          gridTemplateColumns: "repeat(" + amounts.length + ", minmax(0,1fr))",
        }}
      >
        {amounts.map((amount, index) => {
          const benefits = steps.filter((s) => s.amount === amount);
          const { Icon } = benefits[0];
          const reached = net >= amount;
          const previous = amounts[index - 1] ?? 0;
          const fraction = Math.max(
            0,
            Math.min(1, (net - previous) / (amount - previous)),
          );
          return (
            <div
              key={amount}
              className="relative min-w-0 text-xs flex flex-col items-end gap-1"
            >
              <b className="w-20 translate-x-1/2 wrap-anywhere">
                {money(amount)}
              </b>
              <div
                aria-hidden
                className="relative flex w-full items-center justify-end h-10"
              >
                <div
                  className="absolute left-0 right-0 h-2 bg-yellow-300 overflow-hidden"
                  style={{
                    borderRadius: index ? "0" : "1rem 0 0 1rem",
                  }}
                >
                  <div
                    className="h-full bg-black rounded-r-full transition-[width] motion-reduce:transition-none"
                    style={{ width: fraction * 100 + "%" }}
                  />
                </div>
                <span
                  className={
                    "relative z-10 translate-x-1/2 rounded-full bg-white border-2 p-2 " +
                    (reached ? "border-black" : "border-yellow-400")
                  }
                >
                  <Icon size={19} strokeWidth={1.7} />
                  {reached && (
                    <Check
                      className="absolute -bottom-1 -right-1 rounded-full bg-black text-white p-0.5"
                      size={16}
                    />
                  )}
                </span>
              </div>
              <div className="w-20 translate-x-1/2 font-medium">
                {benefits.map(({ label }) => (
                  <div
                    key={label}
                    className={reached ? "text-emerald-800" : ""}
                  >
                    {label}
                    {reached ? " unlocked" : ""}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
