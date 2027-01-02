"use client";
import { catalog } from "@/lib/catalog";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useData, Empty, Loading, Problem } from "./common";
import { Cards } from "./products";
import { Button } from "./ui/button";
import type { Product, Category } from "@/types";
export function Shop() {
  const [show, toggle] = useState(false);
  const path = usePathname(),
    params = useSearchParams(),
    router = useRouter(),
    best = path === "/best-sellers";
  const { data: categories } = useData<Category[]>("categories?limit=100");
  const { offerTitle, mode, query, key } = catalog(best, params);
  const { data, error, mutate } = useData<Product[]>(key);
  function update(values: Record<string, string>) {
    const q = new URLSearchParams({
      ...Object.fromEntries(params),
      page: "1",
      ...values,
    });
    for (const [k, v] of [...q]) if (!v) q.delete(k);
    router.push(path + "?" + q);
  }
  const val = (name: string) => params.get(name) || "";
  const current = data?.meta?.page || 1,
    pages = data?.meta?.totalPages || 1;
  const href = (n: number) => {
    const q = new URLSearchParams(params);
    if (n === 1) q.delete("page");
    else q.set("page", String(n));
    return path + (q.size ? "?" + q : "");
  };
  const category = categories?.data.find(
    (c) => c._id === (val("subcategory") || val("category")),
  );
  return (
    <div className="catalog wrap section space-y-8">
      <h1>
        {best ? "Best Sellers" : offerTitle || category?.name || "Shop"}{" "}
        {val("q") && "· " + val("q")}
      </h1>
      {best && (
        <div className="row">
          {["best-sellers", "popular", "featured"].map((m) => (
            <button
              aria-pressed={(mode || "best-sellers") === m}
              className="modeLink capitalize"
              key={m.replaceAll("-", " ")}
              onClick={() => update({ mode: m, sort: "" })}
            >
              {m}
            </button>
          ))}
        </div>
      )}
      <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-5 lg:gap-9">
        <Button
          className="lg:hidden"
          variant="outline"
          aria-expanded={show}
          aria-controls="filters"
          onClick={() => toggle(!show)}
        >
          <SlidersHorizontal size={17} />
          {show ? "Hide filters" : "Show filters"}
        </Button>
        <form
          id="filters"
          key={params.toString()}
          className={"space-y-3 lg:block " + (show ? "" : "hidden")}
          onSubmit={(e) => {
            e.preventDefault();
            toggle(false);
            update({
              available: "",
              ...(Object.fromEntries(new FormData(e.currentTarget)) as Record<
                string,
                string
              >),
            });
          }}
        >
          <div className="row justify-between">
            <h3>Filters</h3>
            <button
              type="button"
              className="action"
              onClick={() =>
                router.push(offerTitle ? path + "?mode=" + mode : path)
              }
            >
              Clear all
            </button>
          </div>
          <input
            name="q"
            defaultValue={val("q")}
            placeholder="Search products"
            aria-label="Keywords"
          />
          {["category", "subcategory"].map((name, i) => (
            <label className="capitalize" key={name}>
              {name}
              <select
                name={name}
                value={val(name)}
                onChange={(e) =>
                  update(
                    i
                      ? { subcategory: e.target.value }
                      : { category: e.target.value, subcategory: "" },
                  )
                }
              >
                <option value="">All</option>
                {categories?.data
                  .filter((c) =>
                    i
                      ? c.parent &&
                        (!val("category") || c.parent === val("category"))
                      : !c.parent,
                  )
                  .map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
          ))}
          <input
            name="brand"
            placeholder="Brand"
            aria-label="Brand"
            defaultValue={val("brand")}
          />
          <div className="flex gap-1">
            {["min", "max"].map((n) => (
              <input
                key={n}
                type="number"
                step=".01"
                min="0"
                name={n}
                defaultValue={val(n)}
                placeholder={n + " ₹"}
                aria-label={n}
              />
            ))}
          </div>
          {["rating", "discount"].map((n) => (
            <select key={n} name={n} aria-label={n} defaultValue={val(n)}>
              <option value="">Any {n}</option>
              {(n === "rating" ? [4, 3, 2, 1] : [10, 20, 30, 40, 50]).map(
                (v) => (
                  <option key={v} value={v}>
                    {v}
                    {n === "rating" ? " stars" : "%"} & above
                  </option>
                ),
              )}
            </select>
          ))}
          <label className="!flex gap-2">
            <input
              name="available"
              type="checkbox"
              value="true"
              defaultChecked={!!val("available")}
            />{" "}
            In stock only
          </label>
          <Button>Apply filters</Button>
        </form>
        <div>
          <div className="flex justify-between items-center mb-5">
            <span>
              {data?.meta?.total ?? "—"}{" "}
              {data?.meta?.total === 1 ? "product" : "products"}
            </span>
            <select
              aria-label="Sort products"
              className="max-w-48"
              value={query.get("sort") || "new"}
              onChange={(e) => update({ sort: e.target.value })}
            >
              {Object.entries({
                new: "Newest",
                low: "Price low to high",
                high: "Price high to low",
                popular: "Popularity",
                rating: "Highest rated",
              }).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="filterTags">
            {[
              "q",
              "category",
              "subcategory",
              "brand",
              "min",
              "max",
              "rating",
              "discount",
              "available",
            ]
              .filter((k) => val(k))
              .map((k) => {
                const value = val(k);
                const label =
                  k === "available"
                    ? "In stock"
                    : k.includes("category")
                      ? categories?.data.find((c) => c._id === value)?.name || k
                      : k === "q" || k === "brand"
                        ? value
                        : k === "rating"
                          ? value + " stars and up"
                          : k === "discount"
                            ? value + "% off and up"
                            : (k === "min" ? "From " : "Up to ") +
                              "Rs. " +
                              value;
                return (
                  <button
                    key={k}
                    aria-label={"Remove " + label}
                    onClick={() =>
                      update(
                        k === "category"
                          ? { category: "", subcategory: "" }
                          : { [k]: "" },
                      )
                    }
                  >
                    {label}
                    <X size={14} />
                  </button>
                );
              })}
          </div>
          {error ? (
            <Problem error={error} retry={mutate} />
          ) : !data ? (
            <Loading />
          ) : data.data.length ? (
            <Cards items={data.data} />
          ) : (
            <Empty>No products found. Try another filter.</Empty>
          )}
          {pages > 1 && (
            <nav aria-label="Catalog pages" className="row justify-center py-6">
              {current > 1 && (
                <Button asChild>
                  <Link href={href(current - 1)}>Previous</Link>
                </Button>
              )}
              {current} / {pages}
              {current < pages && (
                <Button asChild>
                  <Link href={href(current + 1)}>Next</Link>
                </Button>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
