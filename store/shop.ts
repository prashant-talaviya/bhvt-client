"use client";
import { create } from "zustand";
import { useData } from "@/components/common";
import { write } from "@/services/api";
import useSWR, { mutate } from "swr";
import type { Cart, Product, User } from "@/types";
export const useMenu = create<{
  open: boolean;
  toggle: (open: boolean) => void;
}>((set) => ({ open: false, toggle: (open) => set({ open }) }));
export const useCartDrawer = create<{
  open: boolean;
  setOpen: (open: boolean) => void;
}>((set) => ({ open: false, setOpen: (open) => set({ open }) }));
export function openCartDrawer() {
  useCartDrawer.getState().setOpen(true);
}
export function useShop() {
  const status = useData<{ signedIn: boolean }>("auth/session");
  const session = useData<User>(status.data?.data.signedIn ? "auth/me" : null);
  const user = session.data?.data;
  const saved = useData<Product[]>(user ? "customers/wishlist" : null);
  const basket = useData<Cart>(user ? "cart" : null);
  const guest = status.data?.data.signedIn === false;
  const local = useSWR(
    guest ? "guest-cart" : null,
    async () => ({ data: await guestQuote(guestItems()) }),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
  return {
    guest,
    changeCart: async (data: GuestItem, method = "POST") => {
      if (guest) return changeGuest(data, method);
      if (!user) throw Error("Please wait for your session to load.");
      await changeCart(data, method);
    },
    session,
    user,
    saved,
    basket: guest ? local : basket,
    wishlist: saved.data?.data || [],
    cart: guest ? local.data?.data : basket.data?.data,
  };
}
export async function changeCart(data: object, method = "POST") {
  await write("cart/items", data, method);
  await mutate("cart");
}
export async function save(product: string, remove: boolean) {
  await write("customers/wishlist", { product }, remove ? "DELETE" : "POST");
  await mutate("customers/wishlist");
}

type GuestItem = { product: string; variant?: string; quantity?: number };
export function guestItems(): GuestItem[] {
  return JSON.parse(sessionStorage.getItem("guest-items") || "[]");
}
async function guestQuote(lines: GuestItem[]): Promise<Cart> {
  if (lines.length) return write<Cart>("checkout/quote", { lines });
  return {
    items: [],
    subtotal: 0,
    offers: 0,
    saving: 0,
    discount: 0,
    tax: 0,
    delivery: 0,
    total: 0,
  };
}
async function changeGuest(item: GuestItem, method: string) {
  const lines = guestItems();
  const i = lines.findIndex(
    (l) => l.product === item.product && l.variant === item.variant,
  );
  if (method === "DELETE") {
    if (i >= 0) lines.splice(i, 1);
  } else if (i < 0) lines.push(item);
  else
    lines[i].quantity =
      (method === "POST" ? lines[i].quantity || 0 : 0) + (item.quantity || 0);
  const data = await guestQuote(lines);
  sessionStorage.setItem("guest-items", JSON.stringify(lines));
  await mutate("guest-cart", { data }, false);
}
