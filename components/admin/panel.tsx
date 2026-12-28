"use client";
import { Brand } from "@/components/brand";
import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { User, Address, Order, Product } from "@/types";
import { Editor, type Row } from "./editor";
import {
  attempt,
  Action,
  Problem,
  Loading,
  Pager,
  Empty,
  useData,
} from "../common";
import { Logout } from "../auth";
import { write } from "@/services/api";
import {
  Inbox,
  LayoutDashboard,
  Package,
  Shapes,
  TicketPercent,
  ImageIcon,
  Tags,
  Warehouse,
  Star,
  Users,
  ShoppingBag,
  Settings2,
} from "lucide-react";
import { money, date, photo } from "@/lib/utils";
import { Button } from "../ui/button";
import { OrderView } from "../orders";
import { AddressText, OrderItems } from "../shopping";
const Dashboard = dynamic(
  () => import("./dashboard").then((m) => m.Dashboard),
  { loading: Loading },
);
const columns: Record<string, string[]> = {
  products: [
    "name",
    "sku",
    "price",
    "available",
    "featured",
    "bestSeller",
    "homepage",
    "active",
  ],
  categories: ["name", "slug", "priority", "active"],
  deals: ["title", "kind", "type", "end", "active"],
  coupons: ["code", "type", "used", "limit", "end", "active"],
  banners: ["title", "priority", "start", "end", "active"],
  inventory: ["name", "sku", "stock", "reserved", "available"],
  reviews: [
    "product",
    "displayName",
    "city",
    "source",
    "rating",
    "feedback",
    "status",
  ],
  customers: ["fullName", "email", "mobile", "active"],
  orders: [
    "number",
    "items",
    "createdAt",
    "total",
    "method",
    "payment",
    "status",
  ],
};
const icons: Record<string, typeof Package> = {
  enquiries: Inbox,
  dashboard: LayoutDashboard,
  products: Package,
  categories: Shapes,
  deals: Tags,
  coupons: TicketPercent,
  banners: ImageIcon,
  inventory: Warehouse,
  reviews: Star,
  customers: Users,
  orders: ShoppingBag,
  settings: Settings2,
};
function NavIcon({ name }: { name: string }) {
  const Icon = icons[name];
  return <Icon size={18} />;
}
function HomepageOptions({
  row,
  refresh,
}: {
  row: Row;
  refresh: () => Promise<unknown>;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <fieldset disabled={saving} className="grid gap-2 min-w-40">
      {(
        [
          ["dealOfTheDay", "Deals of the Day"],
          ["exclusiveOffer", "Exclusive Offers"],
        ] as const
      ).map(([key, label]) => (
        <label key={key} className="!flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={row[key] === true}
            aria-label={label + " for " + row.name}
            onChange={async (e) => {
              const checked = e.currentTarget.checked;
              setSaving(true);
              await attempt(async () => {
                await write(
                  "admin/products/" + row._id,
                  { [key]: checked },
                  "PATCH",
                );
                await refresh();
              }, "Homepage updated");
              setSaving(false);
            }}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
function Thumbnail({ row }: { row: Row }) {
  const src = photo(
    Array.isArray(row.images) ? row.images[0] : String(row.image || ""),
  );
  return (
    <span className="adminThumb">
      {src ? <img src={src} alt="" /> : <ImageIcon size={18} />}
    </span>
  );
}
const sections = [
  "dashboard",
  ...Object.keys(columns),
  "enquiries",
  "settings",
];
const transitions: Record<string, string[]> = {
  PENDING: ["CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  RETURN_REQUESTED: ["RETURNED", "DELIVERED"],
};
function Cell({ name, v }: { name: string; v: unknown }) {
  return (
    <>
      {v == null
        ? "—"
        : typeof v === "boolean"
          ? v
            ? "Yes"
            : "No"
          : ["price", "total"].includes(name)
            ? money(Number(v))
            : ["createdAt", "start", "end"].includes(name)
              ? date(String(v))
              : String(v)}
    </>
  );
}
export function Admin({ section }: { section: string }) {
  const me = useData<User>("admin/auth/me"),
    superAdmin = me.data?.data.role === "SUPER_ADMIN";
  return (
    <div className="adminShell bg-[#f3f6fa] min-h-screen lg:grid lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="bg-[#151c24] text-white p-5">
        <Brand />
        <p className="text-xs tracking-widest mt-2">ADMIN</p>
        <nav className="flex lg:grid overflow-x-auto my-6 gap-1">
          {sections
            .filter((s) => s !== "settings" || superAdmin)
            .map((s) => (
              <Link
                className={
                  "flex gap-3 items-center capitalize hover:!text-white text-sm rounded-lg px-4 py-3 hover:bg-white/10 " +
                  (s === section
                    ? "bg-white/15 border-l-2 border-[#ff3943]"
                    : "")
                }
                href={"/admin/" + s}
                key={s}
              >
                <NavIcon name={s} />
                {s}
              </Link>
            ))}
        </nav>
        <Logout admin />
      </aside>
      <div className="min-w-0 p-4 md:p-9">
        <h1 className="capitalize !text-[28px] mb-5">{section}</h1>
        {section === "dashboard" ? (
          <Dashboard />
        ) : section === "settings" ? (
          superAdmin ? (
            <Settings />
          ) : (
            <Empty>Super administrator access required.</Empty>
          )
        ) : section === "enquiries" ? (
          <Enquiries />
        ) : sections.includes(section) ? (
          <Records section={section} />
        ) : (
          <Empty>Unknown section</Empty>
        )}
      </div>
    </div>
  );
}
function Settings() {
  const { data, error, mutate } = useData<Row>("admin/settings");
  return error ? (
    <Problem error={error} retry={mutate} />
  ) : data ? (
    <Editor
      key={String(data.data?.updatedAt || "settings")}
      section="settings"
      row={data.data || {}}
      refresh={mutate}
    />
  ) : (
    <Loading />
  );
}
function NewReview({ done }: { done: () => Promise<void> }) {
  const [page, setPage] = useState(1),
    [saving, setSaving] = useState(false);
  const { data, error, mutate } = useData<Product[]>(
    "admin/products?page=" + page + "&limit=100",
  );
  if (error) return <Problem error={error} retry={mutate} />;
  if (!data) return <Loading />;
  return (
    <form
      className="panel space-y-4 max-w-2xl"
      onSubmit={async (event) => {
        event.preventDefault();
        if (saving) return;
        const form = new FormData(event.currentTarget);
        setSaving(true);
        await attempt(async () => {
          await write("admin/reviews", {
            product: form.get("product"),
            displayName: form.get("displayName"),
            city: String(form.get("city")).trim() || undefined,
            rating: Number(form.get("rating")),
            feedback: form.get("feedback"),
            publish: form.has("publish"),
          });
          await done();
        }, "Review saved");
        setSaving(false);
      }}
    >
      <h2>Add review</h2>
      <p className="muted">
        Use feedback you have permission to share. Staff entries are labeled and
        excluded from verified purchase ratings.
      </p>
      <label>
        Product
        <select key={page} required name="product" defaultValue="">
          <option value="">Choose a product</option>
          {data.data.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name} ({p.sku})
            </option>
          ))}
        </select>
      </label>
      {data.meta && data.meta.totalPages > 1 && (
        <Pager page={page} set={setPage} pages={data.meta.totalPages} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          Display name
          <input required name="displayName" maxLength={80} />
        </label>
        <label>
          City (optional)
          <input name="city" maxLength={80} />
        </label>
      </div>
      <label>
        Rating
        <select required name="rating" defaultValue="">
          <option value="">Choose a rating</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} out of 5
            </option>
          ))}
        </select>
      </label>
      <label>
        Feedback
        <textarea required rows={4} maxLength={200} name="feedback" />
      </label>
      <label className="!flex items-center gap-2">
        <input type="checkbox" name="publish" />
        Publish immediately
      </label>
      <p className="muted">Leave unchecked to save for approval.</p>
      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save review"}
      </Button>
    </form>
  );
}
function Records({ section }: { section: string }) {
  const query = useSearchParams(),
    [page, setPage] = useState(1),
    [filters, filter] = useState(""),
    [selected, set] = useState<Row | undefined>(
      query.has("add") ? {} : undefined,
    );
  const path = "admin/" + section,
    search = ["customers", "orders"].includes(section);
  const { data, error, mutate } = useData<Row[]>(
    "admin/" +
      (search ? "search-" : "") +
      section +
      "?page=" +
      page +
      "&limit=15" +
      filters,
  );
  const crud = [
    "categories",
    "products",
    "coupons",
    "banners",
    "deals",
  ].includes(section);
  function close() {
    set(undefined);
  }
  async function refresh() {
    await mutate();
    close();
  }
  return (
    <div className="space-y-5">
      {selected && (
        <div className="space-y-4">
          <button className="action" onClick={close}>
            ← Back to list
          </button>
          {section === "reviews" ? (
            <NewReview
              done={async () => {
                setPage(1);
                await refresh();
              }}
            />
          ) : crud ? (
            <Editor
              key={selected._id || "new"}
              section={section}
              row={selected}
              close={close}
              refresh={mutate}
            />
          ) : section === "orders" ? (
            <OrderTools
              order={selected as unknown as Order}
              refresh={refresh}
            />
          ) : section === "customers" ? (
            <Customer row={selected} />
          ) : (
            <Inventory row={selected} refresh={refresh} />
          )}
        </div>
      )}
      {!selected && (
        <>
          {(crud || section === "reviews") && (
            <Button onClick={() => set({})}>
              Add {section === "categories" ? "category" : section.slice(0, -1)}
            </Button>
          )}
          {section === "products" && (
            <p className="muted">
              Check any number of products for each homepage section. Each gets
              its own card. Prices stay unchanged.
            </p>
          )}
          {search && (
            <form
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
              onSubmit={(e) => {
                e.preventDefault();
                const params = new URLSearchParams();
                new FormData(e.currentTarget).forEach((v, k) => {
                  if (v) params.set(k, String(v));
                });
                filter("&" + params);
                setPage(1);
              }}
            >
              {section === "orders" ? (
                <>
                  <input name="number" placeholder="Exact order number" />
                  <select name="status" aria-label="Status">
                    <option value="">All statuses</option>
                    {[
                      ...Object.keys(transitions),
                      "CANCELLED",
                      "RETURNED",
                      "REFUNDED",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <input aria-label="Order date" name="day" type="date" />
                </>
              ) : (
                <input name="q" placeholder="Name, email or mobile" />
              )}
              <Button>Search</Button>
            </form>
          )}
          {section === "inventory" && (
            <p>
              Inventory is sorted from lowest available stock. Zero indicates
              out of stock.
            </p>
          )}
          {error ? (
            <Problem error={error} retry={mutate} />
          ) : !data ? (
            <Loading />
          ) : !data.data.length ? (
            <Empty>No records found.</Empty>
          ) : (
            <div className="recordGrid overflow-auto bg-white rounded-xl">
              <table className="w-full">
                <thead>
                  <tr>
                    {columns[section].map((n) => (
                      <th key={n} className="capitalize">
                        {n.replace(/[A-Z]/g, (v) => " " + v.toLowerCase())}
                      </th>
                    ))}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((row) => (
                    <tr key={row._id}>
                      {columns[section].map((n) => (
                        <td
                          data-name={n}
                          className="max-w-72 break-words"
                          key={n}
                        >
                          {section === "orders" && n === "items" ? (
                            <div className="sm:min-w-48">
                              <OrderItems
                                compact
                                items={row.items as Order["items"]}
                              />
                            </div>
                          ) : ["name", "title"].includes(n) &&
                            section !== "deals" ? (
                            <div className="flex items-center gap-3 min-w-40">
                              <Thumbnail row={row} />
                              <b>
                                {String(row[n])}
                                {section === "products" &&
                                  typeof row.topTag === "string" &&
                                  row.topTag !== "" && (
                                    <small className="block text-slate-500">
                                      {row.topTag}
                                    </small>
                                  )}
                              </b>
                            </div>
                          ) : section === "reviews" && n === "product" ? (
                            (row.product as Product | null)?.name ||
                            "Unavailable"
                          ) : n === "homepage" ? (
                            <HomepageOptions row={row} refresh={mutate} />
                          ) : n === "active" ? (
                            <span
                              className={
                                row.active
                                  ? "text-emerald-800 bg-emerald-50 px-2 py-1 rounded"
                                  : "text-slate-500"
                              }
                            >
                              {row.active ? "Active" : "Hidden"}
                            </span>
                          ) : (
                            <Cell name={n} v={row[n]} />
                          )}
                        </td>
                      ))}
                      <td>
                        <div className="recordActions flex gap-3 items-center whitespace-nowrap">
                          {section === "reviews" ? (
                            ["APPROVED", "REJECTED", "HIDDEN"].map((status) => (
                              <Action
                                variant="outline"
                                key={status}
                                disabled={row.status === status}
                                run={async () => {
                                  await write(
                                    path + "/" + row._id,
                                    { status },
                                    "PATCH",
                                  );
                                  await mutate();
                                }}
                              >
                                {status}
                              </Action>
                            ))
                          ) : (
                            <button
                              className="action"
                              onClick={() => {
                                set(row);
                                window.scrollTo(0, 0);
                              }}
                            >
                              {crud
                                ? "Edit"
                                : section === "inventory"
                                  ? "Adjust"
                                  : "View"}
                            </button>
                          )}
                          {(crud || section === "customers") && (
                            <Action
                              variant="outline"
                              confirm={
                                row.active
                                  ? "Disable this record?"
                                  : "Enable this record?"
                              }
                              confirmLabel={row.active ? "Disable" : "Enable"}
                              run={async () => {
                                await write(
                                  path + "/" + row._id,
                                  { active: !row.active },
                                  "PATCH",
                                );
                                await mutate();
                              }}
                            >
                              {row.active ? "Disable" : "Enable"}
                            </Action>
                          )}
                          {crud && (
                            <Action
                              variant="outline"
                              confirm="Archive this record?"
                              confirmLabel="Archive"
                              run={async () => {
                                await write(path + "/" + row._id, {}, "DELETE");
                                await mutate();
                              }}
                            >
                              Delete
                            </Action>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager
            page={page}
            pages={data?.meta?.totalPages || 1}
            set={setPage}
          />
        </>
      )}
    </div>
  );
}
type Refresh = () => Promise<void>;
function Inventory({ row, refresh }: { row: Row; refresh: Refresh }) {
  const [delta, set] = useState(0),
    [reason, why] = useState(""),
    path = "admin/inventory/" + row._id;
  const [page, go] = useState(1),
    { data, error, mutate } = useData<
      { delta: number; reserved: number; reason: string; createdAt: string }[]
    >(path + "?page=" + page);
  return (
    <div className="panel">
      <h3>
        {String(row.name)} · {String(row.available)} available
      </h3>
      <label>
        Stock change (+ or −)
        <input
          type="number"
          value={delta}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <label>
        Reason
        <input value={reason} onChange={(e) => why(e.target.value)} />
      </label>
      <Action
        disabled={!Number.isInteger(delta) || !delta || !reason.trim()}
        confirm="Apply this stock change?"
        confirmLabel="Apply change"
        run={async () => {
          await write(path, { delta, reason });
          await mutate();
          await refresh();
        }}
      >
        Apply adjustment
      </Action>
      <h3>Stock history</h3>
      {error ? (
        <Problem error={error} retry={mutate} />
      ) : !data ? (
        <Loading />
      ) : (
        data.data.map((h, i) => (
          <p key={i}>
            {date(h.createdAt)} · {h.reason} · Stock {h.delta} · Reserved{" "}
            {h.reserved || 0}
          </p>
        ))
      )}
      <Pager page={page} pages={data?.meta?.totalPages || 1} set={go} />
    </div>
  );
}
function Customer({ row }: { row: Row }) {
  const a = useData<Address[]>("admin/addresses/" + row._id + "?limit=100"),
    o = useData<Order[]>("admin/search-orders?limit=100&customer=" + row._id);
  return (
    <div className="panel">
      <h3>{String(row.fullName)}</h3>
      <p>
        {String(row.email)} · {String(row.mobile)}
      </p>
      <h3>Addresses</h3>
      {a.error ? (
        <Problem error={a.error} retry={a.mutate} />
      ) : (
        a.data?.data.map((v) => <AddressText a={v} key={v._id} />)
      )}
      <h3>Orders</h3>
      {o.error ? (
        <Problem error={o.error} retry={o.mutate} />
      ) : (
        o.data?.data.map((v) => (
          <div key={v._id} className="space-y-2 border-t border-stone-200 py-3">
            <OrderItems compact items={v.items} />
            <p>
              {v.number} · {v.status} · {money(v.total)}
            </p>
          </div>
        ))
      )}
    </div>
  );
}
function OrderTools({
  order: initial,
  refresh,
}: {
  order: Order;
  refresh: Refresh;
}) {
  const detail = useData<Order>("admin/orders/" + initial._id),
    o = detail.data?.data ?? initial;
  const [status, set] = useState(o.status),
    [tracking, track] = useState(o.tracking || ""),
    channels = useData<string[]>("admin/channels"),
    digits = o.address.mobile.replace(/\D/g, ""),
    whatsappNumber = digits.length === 10 ? "91" + digits : digits,
    hasUnsavedChanges = status !== o.status || tracking !== (o.tracking || ""),
    missingTrackingLink = !!o.tracking && !o.trackingUrl,
    sendBlocked = hasUnsavedChanges || missingTrackingLink,
    whatsappMessage = [
      "Hi " + o.address.fullName + ",",
      "Order " + o.number + " is " + o.status.replaceAll("_", " ") + ".",
      o.tracking ? "Tracking ID: " + o.tracking : "",
      o.trackingUrl ? "Tracking Link: " + o.trackingUrl : "",
    ]
      .filter(Boolean)
      .join("\n");
  return (
    <div className="space-y-5">
      <h3 className="break-all">{o.number}</h3>
      <OrderView o={o} />
      <div className="panel">
        <label>
          Order status
          <select value={status} onChange={(e) => set(e.target.value)}>
            {[o.status, ...(transitions[o.status] || [])].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Tracking ID
          <input
            value={tracking}
            placeholder="e.g. LUAP0001928398"
            onChange={(e) => track(e.target.value)}
          />
        </label>
        <Action
          confirm="Update this order?"
          confirmLabel="Update order"
          disabled={status === o.status && !tracking}
          run={async () => {
            await write(
              "admin/orders/" + o._id,
              { status, tracking: tracking || undefined },
              "PATCH",
            );
            await detail.mutate();
            await refresh();
          }}
        >
          Update order
        </Action>
        {o.payment === "REFUND_PENDING" && (
          <Action
            confirmLabel={o.method === "COD" ? "Mark refunded" : "Issue refund"}
            confirm={
              o.method === "COD"
                ? "Have you completed the manual reimbursement?"
                : "Issue full refund?"
            }
            run={async () => {
              await write("admin/orders/refund", { order: o._id });
              await refresh();
            }}
          >
            Process refund
          </Action>
        )}
        <h3>Send order update</h3>
        {hasUnsavedChanges ? (
          <p className="muted">Save order changes before sending an update.</p>
        ) : missingTrackingLink ? (
          <p className="muted">
            Configure the courier tracking URL template in Settings before
            sending tracking details.
          </p>
        ) : null}
        <div className="row">
          {channels.data?.data
            .filter((channel) => channel !== "whatsapp")
            .map((channel) => (
              <Action
                key={channel}
                variant="outline"
                disabled={
                  hasUnsavedChanges ||
                  (channel === "email" && missingTrackingLink)
                }
                confirm={"Send the order update via " + channel + "?"}
                confirmLabel="Send update"
                run={async () => {
                  if (channel !== "email")
                    return write("admin/notify/" + o._id, { channel });
                  const result = await write<{ sent: boolean }>(
                    "admin/notify/" + o._id,
                    { channel },
                  );
                  if (result.sent) toast.success("Order update email sent");
                  else
                    toast.info(
                      "Email queued; check Gmail settings and the notification worker for delivery.",
                    );
                }}
              >
                {channel}
              </Action>
            ))}
          <a
            className="btn !bg-[#25D366] hover:!bg-[#1da851]"
            href={
              sendBlocked
                ? undefined
                : "https://wa.me/" +
                  whatsappNumber +
                  "?text=" +
                  encodeURIComponent(whatsappMessage)
            }
            aria-disabled={sendBlocked}
            tabIndex={sendBlocked ? -1 : undefined}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

type Enquiry = {
  _id: string;
  fullName: string;
  mobile: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  resolved: boolean;
};
function Enquiries() {
  const [page, setPage] = useState(1);
  const { data, error, mutate } = useData<Enquiry[]>(
    "admin/enquiries?page=" + page,
  );
  if (error) return <Problem error={error} retry={mutate} />;
  if (!data) return <Loading />;
  return (
    <div className="space-y-4">
      <div className="row justify-between">
        <p>Contact form submissions, newest first</p>
        <Button variant="outline" onClick={() => mutate()}>
          Refresh
        </Button>
      </div>
      {!data.data.length && <Empty>No enquiries yet.</Empty>}
      {data.data.map((item) => (
        <article key={item._id} className="panel wrap-anywhere">
          <div className="row justify-between">
            <span
              className={
                "text-xs font-bold rounded-full px-3 py-1 " +
                (item.resolved
                  ? "bg-green-100 text-green-900"
                  : "bg-amber-100 text-amber-900")
              }
            >
              {item.resolved ? "Resolved" : "New"}
            </span>
            <time className="muted" dateTime={item.createdAt}>
              {new Date(item.createdAt).toLocaleString("en-IN")}
            </time>
          </div>
          <h2 className="font-bold text-xl">{item.subject}</h2>
          <div className="row text-sm">
            <b>{item.fullName}</b>
            <a className="action" href={"mailto:" + item.email}>
              {item.email}
            </a>
            <a className="action" href={"tel:+91" + item.mobile}>
              +91 {item.mobile}
            </a>
          </div>
          <p className="whitespace-pre-wrap rounded-xl bg-stone-50 p-4">
            {item.message}
          </p>
          <div className="row justify-between">
            <a
              className="action"
              href={
                "mailto:" +
                item.email +
                "?subject=" +
                encodeURIComponent("Re: " + item.subject)
              }
            >
              Reply by email
            </a>
            <Action
              variant="outline"
              run={async () => {
                await write(
                  "admin/enquiries/" + item._id,
                  { resolved: !item.resolved },
                  "PATCH",
                );
                await mutate();
              }}
            >
              {item.resolved ? "Reopen" : "Mark resolved"}
            </Action>
          </div>
        </article>
      ))}
      <Pager page={page} set={setPage} pages={data.meta?.totalPages || 1} />
    </div>
  );
}
