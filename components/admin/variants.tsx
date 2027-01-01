import type { Dispatch, SetStateAction } from "react";
import { Plus, Trash2 } from "lucide-react";
import { money } from "@/lib/utils";
import { Media, type Upload } from "./media";

export type VariantDraft = {
  id: string;
  name: string;
  price: string;
  regularPrice: string;
  extra: number;
};

export function variantValues(v: VariantDraft) {
  return {
    name: v.name.trim(),
    price: v.price ? Math.round(Number(v.price) * 100) : undefined,
    regularPrice: v.regularPrice
      ? Math.round(Number(v.regularPrice) * 100)
      : undefined,
    extra: v.price ? 0 : v.extra,
    images: [] as string[],
  };
}

export function VariantFields({
  variants,
  defaultId,
  chooseDefault,
  change,
  add,
  assets,
  update,
  selling,
  regular,
}: {
  variants: VariantDraft[];
  defaultId?: string;
  chooseDefault: (id: string) => void;
  change: (items: VariantDraft[]) => void;
  add: () => void;
  assets: Record<string, Upload[]>;
  update: Dispatch<SetStateAction<Record<string, Upload[]>>>;
  selling: number;
  regular: number;
}) {
  return (
    <div className="space-y-3">
      <div className="row justify-between">
        <b>Variants ({variants.length}/50)</b>
        <button
          type="button"
          className="action inline-flex items-center gap-1"
          onClick={add}
          disabled={variants.length >= 50}
        >
          <Plus size={16} />
          Add variant
        </button>
      </div>
      <p className="muted">
        Enter the final selling price for each option. Empty fields use the
        product prices and photos. All variants share stock.
      </p>
      {!!variants.length && (
        <label>
          Default variant
          <select
            value={defaultId}
            onChange={(e) => chooseDefault(e.target.value)}
          >
            {variants.map((v, i) => (
              <option key={v.id} value={v.id}>
                {v.name.trim() || "Option " + (i + 1)}
              </option>
            ))}
          </select>
          <small className="muted">
            Shown first in the shop. Customers can change it on the product
            page.
          </small>
        </label>
      )}
      {variants.map((v, i) => {
        const edit = (patch: Partial<VariantDraft>) =>
          change(
            variants.map((item) => (item === v ? { ...item, ...patch } : item)),
          );
        const extra = v.price ? 0 : v.extra / 100;
        const price = Number(v.price || selling + extra);
        const photos = assets[v.id];
        return (
          <fieldset
            key={v.id}
            aria-label={"Variant " + (i + 1)}
            className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-3"
          >
            <div className="row justify-between">
              <b>
                Option {i + 1} · {money(Math.round(price * 100))}
              </b>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-sm text-red-700"
                aria-label={"Remove variant " + (i + 1)}
                onClick={() => {
                  change(variants.filter((item) => item !== v));
                  update((prev) => {
                    const copy = { ...prev };
                    delete copy[v.id];
                    return copy;
                  });
                }}
              >
                <Trash2 size={15} />
                Remove
              </button>
            </div>
            <label>
              Option name
              <input
                required
                maxLength={200}
                placeholder="Blue / Large"
                value={v.name}
                onChange={(e) => edit({ name: e.target.value })}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="min-w-0">
                Selling price (₹)
                <input
                  type="number"
                  min=".01"
                  max="1000000"
                  step=".01"
                  placeholder={String(selling + extra)}
                  value={v.price}
                  onChange={(e) => edit({ price: e.target.value })}
                />
              </label>
              <label className="min-w-0">
                Regular price (₹)
                <input
                  type="number"
                  min=".01"
                  max="1000000"
                  step=".01"
                  placeholder={String(Math.max(price, regular + extra))}
                  value={v.regularPrice}
                  onChange={(e) => edit({ regularPrice: e.target.value })}
                />
              </label>
            </div>
            {!!extra && (
              <p className="muted">
                Includes the existing {money(v.extra)} surcharge. Enter a
                selling price to replace it.
              </p>
            )}
            <details open={!!photos.length}>
              <summary className="cursor-pointer py-2 font-medium text-sm">
                {photos.length
                  ? photos.length +
                    (photos.length === 1 ? " variant photo" : " variant photos")
                  : "Add variant photos"}
              </summary>
              <Media
                title={"Variant " + (i + 1) + " photos"}
                kind="product"
                max={12}
                items={photos}
                change={(items) =>
                  update((prev) => ({ ...prev, [v.id]: items }))
                }
              />
            </details>
          </fieldset>
        );
      })}
    </div>
  );
}
