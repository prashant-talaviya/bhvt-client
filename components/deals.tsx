"use client";
import { useEffect, useState } from "react";

import Link from "next/link";
import { Action, Empty, Loading, Problem, useData, Pager } from "./common";
import { read } from "@/services/api";
import { money, date } from "@/lib/utils";
import { openCartDrawer, useShop } from "@/store/shop";
import { Picture, coverImage, defaultOption, optionPrice } from "./products";
import type { Product, Deal } from "@/types";
function Offer({ d }: { d: Deal }) {
  const [items, set] = useState<Product[]>(),
    [failed, fail] = useState(false),
    { changeCart } = useShop();
  useEffect(() => {
    Promise.all(
      d.products.map((id) =>
        read<Product>("products/" + id).then((r) => r.data),
      ),
    )
      .then(set)
      .catch(() => fail(true));
  }, [d]);
  if (failed) return <Empty>{d.title} is currently unavailable.</Empty>;
  if (!items) return <Loading />;
  return (
    <div className="offerPanel panel">
      <div className="eyebrow">{d.kind}</div>
      <h3>{d.title}</h3>
      <div className="grid grid-cols-2 gap-3">
        {items.map((p) => (
          <Link key={p._id} href={"/product/" + p.slug}>
            <Picture id={coverImage(p)} alt={p.name} />
            {p.name} · {money(optionPrice(p, defaultOption(p)).price)}
          </Link>
        ))}
      </div>
      <p>
        {d.type === "COMBO" ? (
          <>
            <del>
              {money(
                items.reduce(
                  (n, p) => n + optionPrice(p, defaultOption(p)).price,
                  0,
                ),
              )}
            </del>{" "}
            Combo {money(d.value)}
          </>
        ) : d.type === "FIXED" ? (
          money(d.value) + " off"
        ) : (
          d.value + "% off"
        )}{" "}
        · Ends {date(d.end)}
      </p>
      <div className="row">
        <Link href={"/product/" + items[0].slug} className="action">
          Shop now
        </Link>
        {items.every((i) => !i.variants.length && i.available > 0) && (
          <Action
            run={async () => {
              for (const p of items)
                await changeCart({ product: p._id, quantity: 1 });
              openCartDrawer();
            }}
          >
            Add all to cart
          </Action>
        )}
      </div>
    </div>
  );
}
export function Deals({ kind }: { kind?: string }) {
  const [page, set] = useState(1);
  const { data, error, mutate } = useData<Deal[]>(
    "deals?limit=" + (kind ? 100 : 8) + "&page=" + page,
  );
  if (error) return <Problem error={error} retry={mutate} />;
  if (!data) return <Loading />;
  const list = data.data.filter((x) => !kind || kind === x.kind);
  return list.length ? (
    <>
      <div className="grid2">
        {list.map((d) => (
          <Offer key={d._id} d={d} />
        ))}
      </div>
      {!kind && (
        <Pager page={page} set={set} pages={data.meta?.totalPages || 1} />
      )}
    </>
  ) : (
    <Empty>
      No active offers right now.{" "}
      <Link className="action" href="/shop">
        Browse the shop
      </Link>
    </Empty>
  );
}
