"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  Activity,
  Users,
  Eye,
  MousePointerClick,
  UserPlus,
} from "lucide-react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { read } from "@/services/api";
import { Loading, Problem } from "../common";
import { periods } from "./navigation";

type Count = { _id: string; count: number };
type Live = { active: number; total: number; pages: Count[]; asOf: string };
type Report = {
  visitors: number;
  views: number;
  sessions: number;
  single: number;
  first: number;
  trend: { _id: string; visitors: number; views: number }[];
  pages: Count[];
  products: Count[];
  sources: Count[];
  devices: Count[];
  browsers: Count[];
  shopping: Count[];
};
const number = (n: number) => n.toLocaleString("en-IN");
function label(value: string) {
  if (value === "/") return "Home";
  if (value === "direct") return "Direct or unknown";
  if (value.startsWith("/product/")) return value.slice(9).replaceAll("-", " ");
  return value;
}
export function LiveTraffic({ compact = false }: { compact?: boolean }) {
  const { data, error, mutate } = useSWR("admin/traffic/live", read<Live>, {
    refreshInterval: 15000,
    shouldRetryOnError: false,
  });
  const live = data?.data;
  if (error) return <Problem error={error} retry={mutate} />;
  if (!live) return <Loading />;
  return (
    <section className="rounded-2xl bg-[#123833] text-white p-5 space-y-4">
      <div className="row justify-between">
        <div className="row">
          <span className="size-2.5 rounded-full bg-emerald-300" />
          <strong>Live visitors</strong>
          <span className="text-3xl font-bold tabular-nums">
            {number(live.active)}
          </span>
        </div>
        <div className="row text-sm">
          <span>Total visitors since tracking began</span>
          <b className="text-xl">{number(live.total)}</b>
        </div>
        {compact && (
          <Link className="text-sm underline" href="/admin/analytics">
            View analytics →
          </Link>
        )}
      </div>
      {!compact && (
        <>
          <div className="flex flex-wrap gap-2">
            {live.pages.map((p) => (
              <span
                className="rounded-lg bg-white/10 px-3 py-2 text-sm break-all"
                key={p._id}
              >
                {label(p._id)} <b className="ml-2">{number(p.count)}</b>
              </span>
            ))}
            {!live.active && (
              <span>No visible storefront tabs in the last 90 seconds.</span>
            )}
          </div>
          <p className="text-xs text-emerald-100">
            Visible in the past 90 seconds · Refreshes every 15 seconds ·
            Updated{" "}
            {new Date(live.asOf).toLocaleTimeString("en-IN", {
              timeZone: "Asia/Kolkata",
            })}{" "}
            IST
          </p>
        </>
      )}
    </section>
  );
}
function Ranking({
  title,
  rows,
  unit,
}: {
  title: string;
  rows: Count[];
  unit: string;
}) {
  return (
    <section className="panel min-w-0">
      <div className="row justify-between">
        <h3>{title}</h3>
        <span className="muted text-sm">{unit}</span>
      </div>
      {rows.length === 0 && (
        <p className="muted">No activity in this period.</p>
      )}
      {rows.map((r) => (
        <div key={r._id} className="space-y-1">
          <div className="flex justify-between gap-3 text-sm">
            <span className="break-all" title={r._id}>
              {label(r._id)}
            </span>
            <b>{number(r.count)}</b>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100">
            <div
              className="h-full bg-[#168576] rounded-full"
              style={{ width: (100 * r.count) / rows[0].count + "%" }}
            />
          </div>
        </div>
      ))}
    </section>
  );
}
export function Analytics() {
  const [period, setPeriod] = useState("7d");
  const { data, error, mutate } = useSWR(
    "admin/traffic?period=" + period,
    read<Report>,
    { refreshInterval: 60000, shouldRetryOnError: false },
  );
  const d = data?.data;
  return (
    <div className="dashboard space-y-6">
      <LiveTraffic />
      <div className="row justify-between">
        <h2 className="!text-xl">Website traffic</h2>
        <select
          className="max-w-48"
          aria-label="Traffic period"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        >
          {Object.entries(periods)
            .filter(([key]) => key !== "all")
            .map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
        </select>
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
                ["Unique visitors", d.visitors, Users],
                ["New visitors", d.first, UserPlus],
                ["Page views", d.views, Eye],
                ["Sessions", d.sessions, MousePointerClick],
              ] as const
            ).map(([title, n, Icon]) => (
              <div key={title} className="metric">
                <div>
                  <Icon size={18} />
                  {title}
                </div>
                <strong>{number(n)}</strong>
              </div>
            ))}
          </div>
          <section className="panel min-w-0">
            <div className="row justify-between">
              <h3>Traffic over time</h3>
              <div className="row text-sm">
                <span className="text-teal-800">● Visitors</span>
                <span className="text-blue-700">● Page views</span>
              </div>
            </div>
            {d.views ? (
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={d.trend} margin={{ left: -20, right: 12 }}>
                  <CartesianGrid vertical={false} stroke="#edf1f4" />
                  <XAxis
                    dataKey="_id"
                    fontSize={12}
                    minTickGap={24}
                    tickFormatter={(v) => (v.length === 10 ? v.slice(5) : v)}
                  />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Area
                    name="Page views"
                    dataKey="views"
                    stroke="#356cd2"
                    fill="#356cd2"
                    fillOpacity={0.08}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    isAnimationActive={false}
                  />
                  <Area
                    name="Visitors"
                    dataKey="visitors"
                    stroke="#116e66"
                    fill="#116e66"
                    fillOpacity={0.14}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="muted">No tracked visits yet for this period.</p>
            )}
            <div className="row text-sm justify-between">
              <span>
                Views per session{" "}
                <b>{d.sessions ? (d.views / d.sessions).toFixed(2) : "—"}</b>
              </span>
              <span>
                Single-page sessions{" "}
                <b>
                  {d.sessions
                    ? Math.round((d.single / d.sessions) * 100) + "%"
                    : "—"}
                </b>
              </span>
              {["/cart", "/checkout"].map((path) => (
                <span key={path}>
                  {path === "/cart" ? "Cart" : "Checkout"} visitors{" "}
                  <b>
                    {number(d.shopping.find((x) => x._id === path)?.count || 0)}
                  </b>
                </span>
              ))}
            </div>
          </section>
          <div className="grid gap-5 xl:grid-cols-2 items-start">
            <Ranking title="Top pages" rows={d.pages} unit="Views" />
            <Ranking
              title="Most viewed products"
              rows={d.products}
              unit="Views"
            />
            <Ranking
              title="Referral sources"
              rows={d.sources}
              unit="Sessions"
            />
            <Ranking title="Devices" rows={d.devices} unit="Views" />
            <Ranking title="Browsers" rows={d.browsers} unit="Views" />
            <div className="panel text-sm">
              <h3 className="flex items-center gap-2">
                <Activity size={18} /> How visits are counted
              </h3>
              <p>
                A visitor is one browser profile. Clearing storage or switching
                devices can count a person again. Admin pages and opted-out
                browsers are excluded.
              </p>
              <p>
                Sessions restart after 30 minutes of inactivity. Reports use
                India time and refresh every minute. The live and lifetime
                counts above are independent of the selected period.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
