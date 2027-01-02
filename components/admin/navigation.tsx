"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Search, X, Plus, ListFilter } from "lucide-react";
import { Button } from "../ui/button";

export const groups = [
  ["Overview", "dashboard", "analytics"],
  ["Sales", "orders", "customers", "enquiries"],
  ["Catalogue", "products", "inventory", "categories", "reviews"],
  ["Promotions", "deals", "coupons", "banners"],
  ["Store", "settings"],
];
export const sections = groups.flatMap((group) => group.slice(1));
export const createSections = [
  "products",
  "categories",
  "deals",
  "coupons",
  "banners",
  "reviews",
];
export const singular = (section: string) =>
  section === "categories" ? "category" : section.slice(0, -1);
const titles: Record<string, string> = {
  dashboard: "Sales reports and store activity",
  analytics: "Live traffic, visitors, pages and referral sources",
  orders: "Payments, delivery, returns and refunds",
  customers: "Profiles and addresses",
  enquiries: "Customer messages",
  products: "Prices, variants and photos",
  inventory: "Adjust stock levels",
  categories: "Organise the catalogue",
  reviews: "Moderate feedback",
  deals: "Offers and bundles",
  coupons: "Discount codes",
  banners: "Homepage campaigns",
  settings: "Shipping, tax, tracking and payment options",
};

export function Finder({ superAdmin }: { superAdmin: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState("");
  const router = useRouter();
  function open() {
    setTerm("");
    ref.current?.showModal();
    input.current?.focus();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        open();
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const q = term.trim();
  const actions = [
    ...sections
      .filter((s) => s !== "settings" || superAdmin)
      .map((s) => ({ label: s, hint: titles[s], href: "/admin/" + s })),
    ...createSections.map((s) => ({
      label: "Add " + singular(s),
      hint: "Create",
      href: "/admin/" + s + "?add=1",
    })),
    {
      label: "Low stock",
      hint: "Inventory",
      href: "/admin/inventory?stock=low",
    },
    {
      label: "Pending reviews",
      hint: "Moderation",
      href: "/admin/reviews?status=PENDING",
    },
    {
      label: "New enquiries",
      hint: "Inbox",
      href: "/admin/enquiries?state=new",
    },
  ].filter((a) =>
    (a.label + " " + a.hint).toLowerCase().includes(q.toLowerCase()),
  );
  if (q) {
    if (/^#?\d+$/.test(q))
      actions.unshift({
        label: "Order " + q,
        hint: "Exact order number",
        href: "/admin/orders?number=" + q.replace("#", ""),
      });
    for (const s of ["products", "inventory", "customers", "enquiries"])
      actions.push({
        label: "Search " + s,
        hint: q,
        href: "/admin/" + s + "?q=" + encodeURIComponent(q),
      });
  }
  return (
    <>
      <button className="finderTrigger" onClick={open} aria-haspopup="dialog">
        <Search size={17} />
        Quick find <kbd>Ctrl K</kbd>
      </button>
      <dialog
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          const links = Array.from(
            event.currentTarget.querySelectorAll<HTMLAnchorElement>(
              ".finderResults a",
            ),
          );
          const current = links.findIndex(
            (link) => link === document.activeElement,
          );
          const next = current + (event.key === "ArrowDown" ? 1 : -1);
          event.preventDefault();
          if (next === -1) input.current?.focus();
          else links[(next + links.length) % links.length]?.focus();
        }}
        className="finder"
        ref={ref}
        aria-label="Quick find"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (actions[0]) {
              ref.current?.close();
              router.push(actions[0].href);
            }
          }}
        >
          <Search size={20} />
          <input
            type="search"
            ref={input}
            maxLength={200}
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            aria-label="Find sections and records"
            placeholder="Section, order number, product or customer"
          />
          <button
            aria-label="Close quick find"
            type="button"
            onClick={() => ref.current?.close()}
          >
            <X size={19} />
          </button>
        </form>
        <div className="finderResults" key={term}>
          {actions.map(({ label, hint, href }) => (
            <Link
              key={href}
              href={href}
              onClick={() => ref.current?.close()}
              prefetch={false}
            >
              <span>
                {label}
                <small>{hint}</small>
              </span>
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </div>
      </dialog>
    </>
  );
}

const hints: Record<string, string> = {
  products: "Product name, SKU or brand",
  inventory: "Product name, SKU or brand",
  categories: "Category name or slug",
  deals: "Offer title",
  banners: "Banner title or subtitle",
  coupons: "Coupon code",
  customers: "Name, email or mobile",
  reviews: "Reviewer, city or feedback",
  enquiries: "Name, contact details or message",
  orders: "Exact order number",
};
export const periods: Record<string, string> = {
  all: "All time",
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  month: "This month",
  previous: "Previous month",
};
export const orderStates = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "RETURN_REQUESTED",
  "RETURNED",
  "CANCELLED",
  "REFUNDED",
];
const options: Record<string, [string, string, string[]]> = {
  inventory: ["stock", "All stock levels", ["low", "out", "available"]],
  reviews: [
    "status",
    "All review statuses",
    ["PENDING", "APPROVED", "REJECTED", "HIDDEN"],
  ],
  enquiries: ["state", "All enquiries", ["new", "resolved"]],
  orders: ["status", "All statuses", orderStates],
};
const labels: Record<string, string> = {
  low: "Low stock",
  out: "Out of stock",
  available: "In stock",
  active: "Active",
  hidden: "Hidden",
};
function fields(section: string): [string, string, string[]] | undefined {
  if (section === "customers") return;
  return (
    options[section] ?? ["visibility", "All visibility", ["active", "hidden"]]
  );
}
export function initialFilters(section: string, query: URLSearchParams) {
  const p = new URLSearchParams();
  const key = section === "orders" ? "number" : "q";
  const term = query.get(key)?.trim();
  if (term) p.set(key, term.slice(0, 200));
  const choices = fields(section);
  if (choices) {
    const value = query.get(choices[0]);
    if (value && choices[2].includes(value)) p.set(choices[0], value);
  }
  if (section === "orders" && query.get("ekartIssues") === "1")
    p.set("ekartIssues", "1");
  const day = query.get("day");
  if (section === "orders" && day && /^\d{4}-\d{2}-\d{2}$/.test(day))
    p.set("day", day);
  const period = query.get("period");
  if (section === "orders" && !day && period && Object.hasOwn(periods, period))
    p.set("period", period);
  return p.toString();
}
export function RecordFilters({
  section,
  filters,
  apply,
}: {
  section: string;
  filters: string;
  apply: (v: string) => void;
}) {
  const choices = fields(section);
  const name = section === "orders" ? "number" : "q";
  const params = new URLSearchParams(filters);
  const period = params.get("period");
  return (
    <form
      key={filters}
      className="staffFilters"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const query = new URLSearchParams();
        new FormData(e.currentTarget).forEach((v, k) => {
          const s = String(v).trim();
          if (s) query.set(k, s);
        });
        if (period && !query.has("day")) query.set("period", period);
        apply(query.toString());
      }}
    >
      {period && (
        <button
          className="periodFilter"
          type="button"
          aria-label="Remove reporting period"
          onClick={() => {
            params.delete("period");
            apply(params.toString());
          }}
        >
          {periods[period]} <X size={14} />
        </button>
      )}
      <div className="filterQuery">
        <Search size={17} />
        <input
          type="search"
          name={name}
          aria-label={hints[section]}
          placeholder={hints[section]}
          defaultValue={params.get(name) || ""}
          maxLength={200}
        />
      </div>
      {choices && (
        <select
          name={choices[0]}
          aria-label={choices[1]}
          defaultValue={params.get(choices[0]) || ""}
        >
          <option value="">{choices[1]}</option>
          {choices[2].map((v) => (
            <option key={v} value={v}>
              {labels[v] ||
                v[0] + v.slice(1).replaceAll("_", " ").toLowerCase()}
            </option>
          ))}
        </select>
      )}
      {section === "orders" && (
        <input
          aria-label="Order date"
          name="day"
          type="date"
          defaultValue={params.get("day") || ""}
        />
      )}
      {section === "orders" && (
        <label className="inline-flex items-center gap-2 rounded-lg bg-amber-50 p-2 text-sm font-medium text-amber-950">
          <input
            type="checkbox"
            className="!w-4 !h-4"
            name="ekartIssues"
            value="1"
            defaultChecked={params.has("ekartIssues")}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          />
          Ekart issues only
        </label>
      )}
      <div className="row">
        <Button type="submit">
          <ListFilter size={16} />
          Search
        </Button>
        {filters && (
          <button type="button" className="action" onClick={() => apply("")}>
            Clear filters
          </button>
        )}
      </div>
    </form>
  );
}
export function CreateButton({
  section,
  create,
}: {
  section: string;
  create: () => void;
}) {
  return (
    <Button onClick={create}>
      <Plus size={17} />
      Add {singular(section)}
    </Button>
  );
}
