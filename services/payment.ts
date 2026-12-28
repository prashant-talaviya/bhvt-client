import { write } from "./api";
import type { Order } from "@/types";
type Handler = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};
type Checkout = new (options: object) => {
  open(): void;
  on: (name: string, fn: () => void) => void;
};
declare global {
  interface Window {
    Razorpay?: Checkout;
  }
}
async function script() {
  if (!window.Razorpay)
    await new Promise<void>((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = "https://checkout.razorpay.com/v1/checkout.js";
      tag.onload = () => resolve();
      tag.onerror = () => reject(new Error("Razorpay could not load"));
      document.head.appendChild(tag);
    });
  return window.Razorpay!;
}
export async function pay(order: string) {
  const Razorpay = await script();
  const options = await write<{
    key: string;
    amount: number;
    order_id: string;
    currency: string;
  }>("payments/create", { order });
  return new Promise<Order>((resolve, reject) => {
    const widget = new Razorpay({
      ...options,
      name: "Bhavyta Enterprises",
      retry: { enabled: false },
      handler: ({
        razorpay_payment_id,
        razorpay_order_id,
        razorpay_signature,
      }: Handler) =>
        write<Order>("payments/verify", {
          order,
          razorpay_payment_id,
          razorpay_order_id,
          razorpay_signature,
        }).then(resolve, reject),
      modal: {
        ondismiss: () =>
          reject(
            new Error("Checkout closed. Check your order before retrying."),
          ),
      },
    });
    widget.on("payment.failed", () =>
      reject(new Error("Payment failed. Retry from your order.")),
    );
    widget.open();
  });
}
