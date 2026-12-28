"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { money } from "@/lib/utils";
import { changeCart, useCartDrawer, useShop } from "@/store/shop";
import { Action, Empty, Loading, Problem } from "./common";
import { Picture } from "./products";

export function CartDrawer() {
  const open = useCartDrawer((s) => s.open),
    setOpen = useCartDrawer((s) => s.setOpen),
    { basket, cart, user } = useShop(),
    closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow,
      previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, [open, setOpen]);

  if (!open) return null;
  const hasItems = !!cart?.items.length;

  return (
    <div className="cart-drawer-layer">
      <button
        type="button"
        className="cart-drawer-backdrop"
        aria-label="Close cart"
        onClick={() => setOpen(false)}
      />
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <div className="cart-drawer-header">
          <h2 id="cart-drawer-title">Your Cart</h2>
          <button
            ref={closeButton}
            type="button"
            aria-label="Close cart"
            className="cart-drawer-close"
            onClick={() => setOpen(false)}
          >
            <X size={24} />
          </button>
        </div>
        <div className="cart-drawer-content">
          {!user ? (
            <div className="cart-sign-in">
              <p>Sign in to view your cart and check out.</p>
              <Link
                className="btn"
                href="/login?next=%2Fcart"
                onClick={() => setOpen(false)}
              >
                Sign in
              </Link>
            </div>
          ) : basket.error ? (
            <Problem error={basket.error} retry={basket.mutate} />
          ) : !cart ? (
            <Loading />
          ) : cart.items.length ? (
            cart.items.map((item) => {
              const key = { product: item.product, variant: item.variant };
              return (
                <article
                  className="cart-drawer-item"
                  key={item.product + item.variant}
                >
                  <Picture id={item.image} alt={item.name} />
                  <div className="cart-drawer-item-info">
                    <div className="cart-drawer-item-title">
                      <h3>{item.name}</h3>
                      <Action
                        className="cart-remove"
                        confirm={
                          "Remove " +
                          [item.name, item.variant].filter(Boolean).join(" ") +
                          " from your cart?"
                        }
                        confirmLabel="Remove"
                        aria-label={"Remove " + item.name}
                        run={() => changeCart(key, "DELETE")}
                      >
                        <Trash2 size={18} />
                      </Action>
                    </div>
                    <b>{money(item.price)}</b>
                    {item.variant && (
                      <span className="cart-variant">{item.variant}</span>
                    )}
                    <div className="cart-quantity">
                      <Action
                        variant="outline"
                        aria-label={"Decrease " + item.name + " quantity"}
                        disabled={item.quantity <= 1}
                        run={() =>
                          changeCart(
                            { ...key, quantity: item.quantity - 1 },
                            "PATCH",
                          )
                        }
                      >
                        −
                      </Action>
                      <span>{String(item.quantity).padStart(2, "0")}</span>
                      <Action
                        variant="outline"
                        aria-label={"Increase " + item.name + " quantity"}
                        disabled={item.quantity >= 99}
                        run={() =>
                          changeCart(
                            { ...key, quantity: item.quantity + 1 },
                            "PATCH",
                          )
                        }
                      >
                        +
                      </Action>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <Empty>
              <ShoppingBag className="mx-auto mb-3" />
              Your cart is empty.{" "}
              <Link
                className="action"
                href="/shop"
                onClick={() => setOpen(false)}
              >
                Browse the shop
              </Link>
            </Empty>
          )}
        </div>
        {user && hasItems && cart && (
          <div className="cart-drawer-footer">
            <div className="cart-drawer-subtotal">
              <span>Subtotal</span>
              <b>{money(cart.subtotal)}</b>
            </div>
            {(cart.offers > 0 || cart.saving > 0) && (
              <div className="cart-drawer-savings">
                You save {money(cart.offers + cart.saving)}
              </div>
            )}
            <div className="cart-drawer-total">
              <span>Total</span>
              <b>{money(cart.total)}</b>
            </div>
            <p className="muted">
              Tax and delivery are included where applicable.
            </p>
            <Link
              className="btn w-full"
              href="/checkout"
              onClick={() => setOpen(false)}
            >
              Checkout
            </Link>
            <Link
              className="cart-view-full"
              href="/cart"
              onClick={() => setOpen(false)}
            >
              View full cart
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
