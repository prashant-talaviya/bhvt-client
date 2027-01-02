"use client";
import {
  IndianRupee,
  TrendingUp,
  Undo2,
  CalendarDays,
  Package,
  Users,
  AlertTriangle,
  ShoppingBag,
} from "lucide-react";
import { periods, orderStates } from "./navigation";
import { LiveTraffic } from "./analytics";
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
  const total = d?.statuses.reduce((sum, s) => sum + s.count, 0) || 0;
  return (
    <div className="dashboard space-y-6">
      <LiveTraffic compact />
      <div className="row">
        <select
          className="max-w-48"
          value={period}
          aria-label="Reporting period"
          onChange={(e) => set(e.target.value)}
        >
          {Object.entries(periods).map(([k, v]) => (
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
          <div className="metrics">
            {(
              [
                ["Net revenue", d.totals.net, IndianRupee],
                ["Gross sales", d.totals.gross, TrendingUp],
                ["Refunds", d.totals.refunds, Undo2],
                ["Today's revenue", d.todayRevenue.net, CalendarDays],
              ] as const
            ).map(([label, value, Icon]) => (
              <div className="metric" key={label}>
                <div>
                  <Icon size={18} />
                  {label}
                </div>
                <strong>{money(value)}</strong>
              </div>
            ))}
          </div>
          <div className="dashboardOverview">
            <div className="panel min-w-0">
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
                    <Bar
                      dataKey="sales"
                      fill="#116e66"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={46}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Empty>No paid orders in this period.</Empty>
              )}
            </div>
            <section className="panel">
              <h3>Order status</h3>
              <div className="row justify-between">
                <b>
                  {d.orders} {d.orders === 1 ? "order" : "orders"}
                </b>
                <span className="muted">{d.todayOrders} today</span>
              </div>
              {orderStates
                .filter(
                  (key) =>
                    [
                      "PENDING",
                      "CONFIRMED",
                      "PROCESSING",
                      "DELIVERED",
                      "CANCELLED",
                    ].includes(key) || d.statuses.some((s) => s._id === key),
                )
                .map((key) => {
                  const count =
                    d.statuses.find((s) => s._id === key)?.count || 0;
                  return (
                    <Link
                      className="statusMeter"
                      key={key}
                      href={
                        "/admin/orders?status=" +
                        key +
                        (period === "all" ? "" : "&period=" + period)
                      }
                      title="View orders with this status for the selected period"
                    >
                      <div>
                        {key.replaceAll("_", " ").toLowerCase()}
                        <b>{count}</b>
                      </div>
                      <div>
                        <i
                          data-state={key}
                          style={{
                            width: (total ? (count / total) * 100 : 0) + "%",
                          }}
                        />
                      </div>
                    </Link>
                  );
                })}
            </section>
          </div>
          <div className="storeCounts">
            {(
              [
                ["Customers", d.customers, Users, "customers"],
                ["Products", d.products, Package, "products"],
                ["Categories", d.categories, ShoppingBag, "categories"],
                ["Low stock", d.lowStock, AlertTriangle, "inventory?stock=low"],
                [
                  "Out of stock",
                  d.outOfStock,
                  AlertTriangle,
                  "inventory?stock=out",
                ],
              ] as const
            ).map(([label, count, Icon, url]) => (
              <Link
                key={label}
                href={"/admin/" + url}
                data-warning={url.startsWith("inventory") && count > 0}
              >
                <Icon size={17} />
                <span>{label}</span>
                <b>{count}</b>
              </Link>
            ))}
          </div>
          <div className="grid lg:grid-cols-3 gap-4">
            {Object.entries({
              "Recent orders": d.recentOrders.map((o) => (
                <div
                  key={o._id}
                  className="space-y-2 border-t border-stone-100 pt-3"
                >
                  <div className="flex flex-wrap justify-between">
                    <Link
                      className="action"
                      href={
                        "/admin/orders?number=" + encodeURIComponent(o.number)
                      }
                    >
                      #{o.number}
                    </Link>
                    {money(o.total)}
                  </div>
                  <OrderItems compact items={o.items} />
                </div>
              )),
              "Recent customers": d.recentCustomers.map((u) => (
                <Link
                  className="action"
                  href={"/admin/customers?q=" + encodeURIComponent(u.fullName)}
                  key={u._id}
                >
                  {u.fullName}
                </Link>
              )),
              "Best sellers": d.bestSellers.map((b) => (
                <Link
                  key={b.name}
                  className="action"
                  href={"/admin/products?q=" + encodeURIComponent(b.name)}
                >
                  {b.name} &times; {b.units}
                </Link>
              )),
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
