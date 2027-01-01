"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SuccessMark } from "./notifications";
import { toast } from "sonner";
import { pay } from "@/services/payment";
import { write, read } from "@/services/api";
import { date, money } from "@/lib/utils";
import type { Order } from "@/types";
import { Loading, Problem, Empty, Action, Pager, useData } from "./common";
import { Form } from "./forms";
import { AddressText, OrderItems, Totals } from "./shopping";
export function Orders() {
  const [page, set] = useState(1),
    { data, error, mutate } = useData<Order[]>("orders?page=" + page);
  return (
    <div className="space-y-6">
      <h1>My orders</h1>
      {error ? (
        <Problem error={error} retry={mutate} />
      ) : !data ? (
        <Loading />
      ) : !data.data.length ? (
        <Empty>No orders yet.</Empty>
      ) : (
        data.data.map((o) => (
          <Link
            className="block panel break-words"
            href={"/account/orders/" + o._id}
            key={o._id}
          >
            <div className="row justify-between">
              <b>{o.number}</b>
              <span>{money(o.total)}</span>
            </div>
            <OrderItems items={o.items} />
            <p>
              {date(o.createdAt)} · {o.status.replaceAll("_", " ")} ·{" "}
              {o.payment}
            </p>
          </Link>
        ))
      )}
      <Pager page={page} pages={data?.meta?.totalPages || 1} set={set} />
    </div>
  );
}
export function Track() {
  const router = useRouter();
  return (
    <div className="panel max-w-xl mx-auto">
      <h1>Track your order</h1>
      <Form
        names={["number"]}
        label="Track order"
        submit={async (d) => {
          const result = await read<Order>(
            "orders/track?number=" + encodeURIComponent(d.number),
          );
          router.push("/account/orders/" + result.data._id);
        }}
      />
      <Link className="action" href="/account/orders">
        Find your order number
      </Link>
    </div>
  );
}
export function OrderView({ o }: { o: Order }) {
  return (
    <div className="grid2">
      <div className="panel">
        <h3>Order items</h3>
        <OrderItems items={o.items} />
        <Totals cart={o} />
        <p>
          {o.method} · {o.payment.replaceAll("_", " ")}
        </p>
      </div>
      <div className="panel">
        <h3>Order progress</h3>
        <ol className="orderTimeline">
          {o.history.map((s, i) => (
            <li
              key={i}
              aria-current={i === o.history.length - 1 ? "step" : undefined}
            >
              <b>{s.status.replaceAll("_", " ")}</b>
              <time dateTime={String(s.at)}>{date(s.at)}</time>
            </li>
          ))}
        </ol>
        {o.tracking && (
          <p>
            Tracking ID · {o.tracking}
            {o.trackingUrl && (
              <>
                {" · "}
                <a
                  className="action"
                  href={o.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Track package
                </a>
              </>
            )}
          </p>
        )}
        <h3>Delivery address</h3>
        <p>
          {o.address.fullName} · {o.address.mobile}
        </p>
        <AddressText a={o.address} />
      </div>
    </div>
  );
}
function ReviewForm({ product }: { product: string }) {
  const [sent, set] = useState(false);
  return sent ? (
    <p>Review submitted for approval.</p>
  ) : (
    <form className="panel" onSubmit={(e) => e.preventDefault()}>
      <label>
        Stars
        <select name="rating">
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label>
        Review
        <textarea id={"review-" + product} required maxLength={200} />
      </label>
      <Action
        run={async () => {
          const el = document.getElementById(
            "review-" + product,
          ) as HTMLTextAreaElement;
          if (!el.reportValidity()) return;
          await write("reviews", {
            product,
            rating: Number(new FormData(el.form!).get("rating")),
            feedback: el.value,
          });
          set(true);
        }}
      >
        Submit review
      </Action>
    </form>
  );
}
export function DetailOrder({ id, placed }: { id: string; placed: boolean }) {
  const { data, error, mutate } = useData<Order>("orders/" + id);
  if (error) return <Problem error={error} retry={mutate} />;
  if (!data) return <Loading />;
  const o = data.data,
    action =
      o.status === "DELIVERED"
        ? "return"
        : ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"].includes(o.status)
          ? "cancel"
          : "";
  return (
    <div className="space-y-6 break-words">
      {o.method === "ONLINE" && o.status === "PENDING" ? (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 p-5 text-amber-950"
        >
          <h1>Payment pending</h1>
          <div className="text-sm mt-2">
            If you have already paid, refresh the order status before trying
            again. Otherwise, complete payment below.
          </div>
        </div>
      ) : placed && ["CONFIRMED", "PROCESSING", "PACKED"].includes(o.status) ? (
        <div
          role="status"
          className="success-banner flex items-center gap-4 rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-5 text-emerald-950"
        >
          <SuccessMark large />
          <div>
            <h1>Order placed</h1>
            <div className="text-sm mt-1">
              {o.method === "ONLINE" && o.payment === "PAID"
                ? "Payment received. Thank you for shopping with Bhavyta."
                : "Thank you for shopping with Bhavyta."}
            </div>
          </div>
        </div>
      ) : (
        <h1>Order details</h1>
      )}
      <p>
        {o.number} · {o.status.replaceAll("_", " ")}
      </p>
      <OrderView o={o} />
      <div className="row">
        {action && (
          <Action
            confirm={
              action === "cancel"
                ? "Cancel order " + o.number + "?"
                : "Request a return for order " + o.number + "?"
            }
            confirmLabel={
              action === "cancel" ? "Yes, cancel" : "Request return"
            }
            run={async () => {
              await write("orders/" + action, { order: id });
              await mutate();
              toast.success(
                action === "cancel" ? "Order cancelled" : "Return requested",
              );
            }}
          >
            {action === "cancel" ? "Cancel order" : "Request return"}
          </Action>
        )}
        {o.status === "PENDING" && o.method === "ONLINE" && (
          <Action
            run={async () => {
              try {
                await pay(id);
                toast.success("Payment verified");
              } finally {
                await mutate();
              }
            }}
          >
            Pay with Razorpay
          </Action>
        )}
        <button className="action" onClick={() => mutate()}>
          Refresh status
        </button>
        <Link href="/contact" className="action">
          Customer support
        </Link>
      </div>
      {o.status === "DELIVERED" &&
        o.items.map((item) => (
          <details key={JSON.stringify([item.product, item.variant])}>
            <summary>
              Review {item.name} {item.variant}
            </summary>
            <ReviewForm product={item.product} />
          </details>
        ))}
    </div>
  );
}
