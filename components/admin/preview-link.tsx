"use client";
import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { Product } from "@/types";
import type { Upload } from "./media";
import { variantValues, type VariantDraft } from "./variants";

export function PreviewLink({
  assets,
  variants,
  preferred,
  available,
  rating,
  reviewCount,
}: {
  assets: Record<string, Upload[]>;
  variants: VariantDraft[];
  preferred?: string;
  available: number;
  rating: number;
  reviewCount: number;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [id, setId] = useState("");
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    const key = crypto.randomUUID();
    const bus = new BroadcastChannel("product-preview-" + key);
    channel.current = bus;
    setId(key);
    const end = () => bus.postMessage(null);
    window.addEventListener("pagehide", end);
    return () => {
      window.removeEventListener("pagehide", end);
      end();
      bus.close();
      channel.current = null;
    };
  }, []);

  useEffect(() => {
    const form = button.current?.form;
    const bus = channel.current;
    if (!form || !bus) return;
    const send = () => {
      if (form.querySelector("fieldset:disabled")) return;
      const fields = new FormData(form);
      const text = (name: string) => String(fields.get(name) || "").trim();
      const photos = (key: string) =>
        assets[key].flatMap((item) => (item.src ? [item.src] : []));
      const price = Math.round(Number(text("price")) * 100);
      const regularPrice = Math.round(Number(text("regularPrice")) * 100);
      const product: Product = {
        _id: "preview",
        name: text("name") || "Product name",
        slug: text("slug"),
        sku: text("sku"),
        brand: text("brand"),
        shortDescription: text("shortDescription"),
        description: text("description"),
        descriptionHtml: text("descriptionHtml"),
        images: photos("images"),
        topTag: text("topTag"),
        bottomTag: text("bottomTag"),
        featured: fields.has("featured"),
        bestSeller: fields.has("bestSeller"),
        specifications: JSON.parse(text("specifications") || "[]"),
        price,
        regularPrice,
        discount: regularPrice
          ? Math.floor(100 * (1 - price / regularPrice))
          : 0,
        available: fields.has("stock") ? Number(text("stock")) : available,
        rating,
        reviewCount,
        defaultVariant: preferred?.trim(),
        variants: variants.map((v) => ({
          ...variantValues(v),
          images: photos(v.id),
        })),
      };
      bus.postMessage({ product, active: fields.has("active") });
    };
    bus.onmessage = (event) => {
      if (event.data === "ready") send();
    };
    // Rich text and specifications are maintained by child editors in hidden fields.
    const observer = new MutationObserver(send);
    form
      .querySelectorAll('input[type="hidden"]')
      .forEach((input) =>
        observer.observe(input, {
          attributes: true,
          attributeFilter: ["value"],
        }),
      );
    const timer = setTimeout(send, 100);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      bus.onmessage = null;
    };
  });
  return (
    <button
      ref={button}
      type="button"
      className="action mr-auto inline-flex items-center gap-1"
      disabled={!id}
      onClick={() =>
        window.open("/admin/product-preview#" + id, "_blank", "noopener")
      }
    >
      <ExternalLink size={16} /> Live preview
    </button>
  );
}
