"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
export function Specifications({
  initial,
  convert,
}: {
  initial: unknown;
  convert: (names: string[]) => boolean;
}) {
  const [pairs, set] = useState<{ id: number; key: string; value: string }[]>(
    () =>
      Array.isArray(initial)
        ? initial.map((v, i) => ({ id: i, key: v.key, value: v.value }))
        : [],
  );
  const kind = "specification";
  return (
    <div className="space-y-3">
      <div className="row justify-between">
        <b className="capitalize">{kind}s</b>
        <button
          type="button"
          className="action inline-flex items-center gap-1"
          onClick={() =>
            set([...pairs, { id: Date.now(), key: "", value: "" }])
          }
        >
          <Plus size={16} />
          Add {kind}
        </button>
      </div>
      <p className="muted">
        Specifications describe the whole product. To create choices, enter an
        attribute like Colour and values like Red, Blue, then convert them to
        variants.
      </p>
      {pairs.map((v, i) => (
        <div
          className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"
          key={v.id}
        >
          <label className="col-span-full min-w-0">
            Attribute
            <input
              required
              placeholder="Material"
              value={v.key}
              onChange={(e) =>
                set(
                  pairs.map((p) =>
                    p === v ? { ...v, key: e.target.value } : p,
                  ),
                )
              }
            />
          </label>
          <label className="col-span-full min-w-0">
            Value
            <input
              required
              value={v.value}
              placeholder="Steel"
              onChange={(e) =>
                set(
                  pairs.map((p) =>
                    p === v ? { ...v, value: e.target.value } : p,
                  ),
                )
              }
            />
          </label>
          <button
            type="button"
            className="action justify-self-start py-2"
            disabled={!v.key.trim() || !v.value.trim()}
            onClick={() => {
              const names = v.value
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
                .map((x) => v.key.trim() + ": " + x);
              if (convert(names)) set(pairs.filter((p) => p !== v));
            }}
          >
            Convert to variants
          </button>
          <button
            type="button"
            className="py-3"
            aria-label={"Remove " + kind + " " + (i + 1)}
            onClick={() => set(pairs.filter((p) => p !== v))}
          >
            <X size={18} />
          </button>
        </div>
      ))}
      <input
        type="hidden"
        name={kind + "s"}
        value={JSON.stringify(pairs.map(({ key, value }) => ({ key, value })))}
      />
    </div>
  );
}
export function Selection({
  single = false,
  name,
  initial,
  options,
  required,
}: {
  name: string;
  initial: string;
  options: { name: string; _id: string }[];
  required: boolean;
  single?: boolean;
}) {
  const [ids, set] = useState(initial.split(",").filter(Boolean)),
    [q, search] = useState("");
  return (
    <div className="space-y-2">
      <b className="capitalize">
        {name}
        {required ? " *" : ""}
      </b>
      <input type="hidden" name={name} value={ids.join(",")} />
      <input
        placeholder={"Find " + name}
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div className="max-h-48 overflow-auto rounded-lg border border-slate-200">
        {options
          .filter((o) => o.name.toLowerCase().includes(q.toLowerCase()))
          .map((o) => (
            <label key={o._id} className="!flex p-3 hover:bg-slate-50">
              <input
                type={single ? "radio" : "checkbox"}
                name={single ? "selectedProduct" : undefined}
                checked={
                  single
                    ? ids.length === 1 && ids[0] === o._id
                    : ids.includes(o._id)
                }
                onChange={(e) =>
                  set(
                    single
                      ? [o._id]
                      : e.target.checked
                        ? [...ids, o._id]
                        : ids.filter((id) => id !== o._id),
                  )
                }
              />
              {o.name}
            </label>
          ))}
        {!options.length && (
          <p className="muted p-2">No choices available yet</p>
        )}
      </div>
      <small>
        {single && ids.length !== 1
          ? "Choose one product per deal."
          : ids.length + " selected"}
      </small>
    </div>
  );
}
