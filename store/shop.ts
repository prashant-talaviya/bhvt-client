"use client";
import { create } from "zustand";
import { useData } from "@/components/common";
import { write } from "@/services/api";
import { mutate } from "swr";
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
  return {
    session,
    user,
    saved,
    basket,
    wishlist: saved.data?.data || [],
    cart: basket.data?.data,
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
