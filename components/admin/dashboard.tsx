"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { money } from "@/lib/utils";
import { Loading, Problem, Empty, useData } from "../common";
import { OrderItems } from "../shopping";
import type { Order, User } from "@/types";
type Revenue = {
  net: number;
  gross: number;
  refunds: number;
  sales: { _id: string; total: number }[];
};
type Stats = {
  customers: number;
  products: number;
  categories: number;
  orders: number;
  todayOrders: number;
  lowStock: number;
  outOfStock: number;
  totals: Revenue;
  todayRevenue: Revenue;
  statuses: { _id: string; count: number }[];
  recentOrders: Order[];
  recentCustomers: User[];
  bestSellers: { name: string; units: number }[];
};
export function Dashboard() {
  const [period, set] = useState("all"),
    { data, error, mutate } = useData<Stats>(
      "admin/dashboard?period=" + period,
    );
  const d = data?.data;
  return (
    <div className="space-y-6">
      <div className="row">
        <select
          className="max-w-48"
          value={period}
          aria-label="Reporting period"
          onChange={(e) => set(e.target.value)}
        >
          {Object.entries({
            all: "All time",
            today: "Today",
            yesterday: "Yesterday",
            "7d": "Last 7 days",
            "30d": "Last 30 days",
            month: "This month",
            previous: "Previous month",
          }).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <Link className="btn" href="/admin/products?add=1">
          Add product
        </Link>
        <Link href="/admin/orders" className="action">
          Manage orders →
        </Link>
      </div>
      {error ? (
        <Problem error={error} retry={mutate} />
      ) : !d ? (
        <Loading />
      ) : (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {Object.entries({
              "Net revenue": money(d.totals.net),
              Gross: money(d.totals.gross),
              Refunds: money(d.totals.refunds),
              "Today’s revenue": money(d.todayRevenue.net),
              Customers: d.customers,
              Products: d.products,
              Categories: d.categories,
              Orders: d.orders,
              "Today’s orders": d.todayOrders,
              "Low stock": d.lowStock,
              "Out of stock": d.outOfStock,
              ...Object.fromEntries(
                [
                  "PENDING",
                  "CONFIRMED",
                  "PROCESSING",
                  "DELIVERED",
                  "CANCELLED",
                ].map((s) => [
                  s,
                  d.statuses.find((x) => x._id === s)?.count || 0,
                ]),
              ),
            }).map(([k, v]) => (
              <div className="panel !space-y-2 !p-4" key={k}>
                <p className="muted capitalize">{k.toLowerCase()}</p>
                <strong className="text-xl">{v}</strong>
              </div>
            ))}
          </div>
          <div className="panel">
            <h3>Gross sales · ₹</h3>
            {d.totals.sales.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={d.totals.sales.map((x) => ({
                    day: x._id,
                    sales: x.total / 100,
                  }))}
                >
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="sales" fill="#e6212e" radius={5} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty>No paid orders in this period.</Empty>
            )}
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            {Object.entries({
              "Recent orders": d.recentOrders.map((o) => (
                <div
                  key={o._id}
                  className="space-y-2 border-t border-stone-100 pt-3"
                >
                  <div className="flex flex-wrap justify-between">
                    <b>#{o.number}</b>
                    {money(o.total)}
                  </div>
                  <OrderItems compact items={o.items} />
                </div>
              )),
              "Recent customers": d.recentCustomers.map((u) => u.fullName),
              "Best sellers": d.bestSellers.map(
                (b) => b.name + " × " + b.units,
              ),
            }).map(([title, rows]) => (
              <div className="panel break-words" key={title}>
                <h3>{title}</h3>
                {rows.length ? (
                  rows.map((v, i) => (
                    <div key={i} className="muted">
                      {v}
                    </div>
                  ))
                ) : (
                  <p>No records</p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
