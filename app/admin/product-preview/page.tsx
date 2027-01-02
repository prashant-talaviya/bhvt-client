"use client";
import { useEffect, useState } from "react";
import { useData, Loading } from "@/components/common";
import { ProductView } from "@/components/products";
import type { Product, User } from "@/types";

type Draft = { product: Product; active: boolean };
export default function PreviewPage() {
  const { data, error } = useData<User>("admin/auth/me");
  const [draft, setDraft] = useState<Draft | null>();
  const [copied, setCopied] = useState("");
  const admin = data?.data._id;
  useEffect(() => {
    if (!admin || error) return;
    const id = window.location.hash.slice(1);
    if (!id) {
      setDraft(null);
      return;
    }
    const channel = new BroadcastChannel("product-preview-" + id);
    const timeout = setTimeout(() => setDraft(null), 4000);
    channel.onmessage = ({ data }) => {
      if (data === "ready") return;
      clearTimeout(timeout);
      setDraft(data);
    };
    channel.postMessage("ready");
    return () => {
      clearTimeout(timeout);
      channel.close();
    };
  }, [admin, error]);
  if (error)
    return (
      <p className="wrap section">
        Sign in as an administrator to preview products.
      </p>
    );
  if (!admin || draft === undefined) return <Loading />;
  if (!draft)
    return (
      <p className="wrap section">
        This preview has ended. Open Live preview from the product editor in
        this browser.
      </p>
    );
  const { product, active } = draft;
  const url = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(product.slug)
    ? new URL(
        "/product/" + product.slug,
        process.env.NEXT_PUBLIC_SITE_URL || window.location.origin,
      ).href
    : "";
  return (
    <>
      <div className="bg-slate-100 border-b border-slate-200">
        <div className="wrap py-4 space-y-2">
          <div className="row">
            <strong>Live preview</strong>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              Admin only
            </span>
          </div>
          <p className="text-sm">
            Changes are unsaved.{" "}
            {active
              ? "Customers can see them after you save."
              : "This product will remain hidden while Active is off."}
          </p>
          <div className="row text-sm">
            <span className="font-medium">Customer URL</span>
            <code className="break-all">
              {url || "Enter a valid slug in the editor."}
            </code>
            {url && (
              <button
                type="button"
                className="action"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    setCopied(url);
                  } catch {
                    setCopied("manual");
                  }
                }}
              >
                {copied === url
                  ? "Copied"
                  : copied === "manual"
                    ? "Select the URL to copy"
                    : "Copy URL"}
              </button>
            )}
          </div>
        </div>
      </div>
      <ProductView key={product.defaultVariant} p={product} preview />
    </>
  );
}
