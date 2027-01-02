"use client";
import { DescriptionEditor } from "./description-editor";
import { PreviewLink } from "./preview-link";
import { useState } from "react";
import { toast } from "sonner";
import { write, message } from "@/services/api";
import { Price, ProductCaption } from "../products";
import { money } from "@/lib/utils";
import { mutate } from "swr";
import { useData } from "../common";
import { Button } from "../ui/button";
import type { Category, Product } from "@/types";
import { Media, savedImages, sendImage, type Upload } from "./media";
import { Specifications, Selection } from "./attributes";
import { VariantFields, type VariantDraft, variantValues } from "./variants";
export type Row = Record<string, unknown> & { _id?: string; active?: boolean };
type Group = [string, string];
const catalog: Group[] = [
  ["Details", "name slug description"],
  ["Search appearance", "seoTitle seoDescription"],
];
const schedule: Group = ["Schedule", "start end"];
const groups: Record<string, Group[]> = {
  products: [
    [
      "Product information",
      "name sku brand slug topTag bottomTag category subcategory shortDescription description",
    ],
    ["Pricing & inventory", "regularPrice price stock"],
    ["Options & specifications", "variants specifications"],
    ["Shipping details", "weight dimensions"],
    ["Discovery", "tags seoTitle seoDescription"],
  ],
  categories: [catalog[0], ["Organisation", "parent priority"], catalog[1]],
  banners: [
    ["Banner content", "title subtitle cta url priority"],
    ["Text placement", "desktopPosition mobilePosition"],
    schedule,
  ],
  deals: [
    ["Offer details", "title kind type value priority"],
    ["Included products", "products"],
    schedule,
  ],
  coupons: [
    ["Discount", "code type value minimum maximum"],
    ["Usage limits", "limit perCustomer"],
    ["Restrictions · leave empty for all", "products categories"],
    schedule,
  ],
  settings: [
    ["Shipping & tax", "delivery freeAbove taxBps"],
    [
      "Checkout offers",
      "codMinimum rewardMinimum rewardPercent onlinePercent suggestionCount",
    ],
    ["Inventory alerts", "lowStock"],
    ["Courier tracking", "courierTrackingUrl"],
    [
      "Ekart shipments",
      "ekartSeller ekartAddress ekartGst ekartPickup ekartCategory ekartWeight ekartLength ekartWidth ekartHeight",
    ],
  ],
};
const numeric =
  "rewardPercent onlinePercent suggestionCount ekartWeight ekartLength ekartWidth ekartHeight stock priority weight limit perCustomer lowStock taxBps".split(
    " ",
  );
const currency =
  "codMinimum rewardMinimum regularPrice price minimum maximum delivery freeAbove".split(
    " ",
  );
const optional =
  "description parent priority topTag bottomTag brand subcategory shortDescription seoTitle seoDescription subtitle cta tags weight maximum minimum courierTrackingUrl".split(
    " ",
  );
const labels: Record<string, string> = {
  regularPrice: "regular price",
  price: "price",
  sku: "sku",
  topTag: "Top tag",
  bottomTag: "Bottom tag (yellow strip)",
  shortDescription: "Short description",
  seoTitle: "Search title",
  seoDescription: "Search description",
  url: "Destination URL",
  cta: "Button label",
  desktopPosition: "Desktop text",
  mobilePosition: "Mobile text",
  priority: "Display priority",
  cod: "Cash on delivery",
  codMinimum: "Minimum for cash on delivery",
  rewardMinimum: "Spend goal",
  rewardPercent: "Spend goal discount (%)",
  onlinePercent: "Online payment discount (%)",
  suggestionCount: "Quick add suggestions (0–6)",
  ekartAuto: "Automatically forward new orders to Ekart",
  ekartSeller: "Seller name",
  ekartAddress: "Seller billing address",
  ekartGst: "Seller GSTIN",
  ekartPickup: "Ekart pickup alias",
  ekartCategory: "Category of goods",
  ekartWeight: "Default weight per item (g)",
  ekartLength: "Default length (cm)",
  ekartWidth: "Default width (cm)",
  ekartHeight: "Default height per item (cm)",
  bestSeller: "Best seller",
  dealOfTheDay: "Deals of the Day",
  exclusiveOffer: "Exclusive Offers",
  minimum: "Minimum spend",
  maximum: "Maximum discount",
  limit: "Total uses",
  perCustomer: "Uses per customer",
  delivery: "Delivery fee",
  freeAbove: "Free delivery from",
  taxBps: "Tax in basis points (100 = 1%)",
  lowStock: "Low stock threshold",
  courierTrackingUrl: "Courier tracking URL template",
  kind: "Campaign",
  type: "Discount type",
  weight: "Weight (g)",
  value: "Discount",
};
const mediaFields: Record<string, string[]> = {
  products: ["images"],
  categories: ["image"],
  banners: ["image", "mobileImage"],
};
const schedules = ["start", "end"];
const caption = (v: string) => v.toLowerCase().replaceAll("_", " ");
const slugify = (v: string) =>
  v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 120)
    .replace(/^-+|-+$/g, "");
export function Editor({
  section,
  row,
  close,
  refresh,
}: {
  section: string;
  row: Row;
  close?: () => void;
  refresh: () => Promise<unknown>;
}) {
  const product = section === "products",
    settings = section === "settings",
    banner = section === "banners";
  const kind = product ? "product" : banner ? "banner" : "category";
  const images = mediaFields[section] || [];
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    ((row.variants as Product["variants"]) || []).map((v, i) => ({
      id: "variant-" + i,
      name: v.name,
      price: v.price ? String(v.price / 100) : "",
      regularPrice: v.regularPrice ? String(v.regularPrice / 100) : "",
      extra: v.extra || 0,
    })),
  );
  const [defaultId, chooseDefault] = useState(
    () => variants.find((v) => v.name === row.defaultVariant)?.id,
  );
  const preferred = variants.find((v) => v.id === defaultId) ?? variants[0];
  function addVariants(names: string[]) {
    if (!names.length || variants.length + names.length > 50) {
      toast.error("Choose between 1 and 50 variants.");
      return false;
    }
    const additions = names.map((name, index) => ({
      id: "variant-" + Date.now() + "-" + index,
      name,
      price: "",
      regularPrice: "",
      extra: 0,
    }));
    setVariants([...variants, ...additions]);
    update((prev) => ({
      ...prev,
      ...Object.fromEntries(additions.map((v) => [v.id, []])),
    }));
    return true;
  }
  const [assets, update] = useState<Record<string, Upload[]>>(() =>
    Object.fromEntries([
      ...images.map((n) => [n, savedImages(row[n])]),
      ...variants.map((v, i) => [
        v.id,
        savedImages((row.variants as Product["variants"])[i].images),
      ]),
    ]),
  );
  const [saving, set] = useState(""),
    [error, fail] = useState(""),
    [type, select] = useState(String(row.type || "FIXED")),
    [campaign, choose] = useState(String(row.kind || "DAY"));
  const [category, pick] = useState(String(row.category || "")),
    [slug, setSlug] = useState(String(row.slug || "")),
    [manual, touch] = useState(!!row._id);
  const [draft, preview] = useState<Row>(row);
  const [regular, mrp] = useState(Number(row.regularPrice || 0) / 100),
    [selling, price] = useState(Number(row.price || 0) / 100);
  const previewCover =
    (preferred && assets[preferred.id][0]?.src) ??
    assets.images?.[0]?.src ??
    variants.map((v) => assets[v.id][0]?.src).find(Boolean);
  const cats = useData<Category[]>(
    ["categories", "coupons", "products"].includes(section)
      ? "admin/categories?limit=100"
      : null,
  );
  const products = useData<Product[]>(
    ["deals", "coupons"].includes(section) ? "admin/products?limit=100" : null,
  );
  const switches = settings
    ? ["cod", "ekartAuto"]
    : product
      ? ["active", "featured", "bestSeller", "dealOfTheDay", "exclusiveOffer"]
      : section === "categories"
        ? ["active", "featured"]
        : ["active"];
  const isMoney = (n: string) =>
    currency.includes(n) || (n === "value" && type !== "PERCENT");
  const enums: Record<string, string[]> = {
    kind: ["DAY", "EXCLUSIVE", "COMBO", "CAMPAIGN"],
    type: campaign === "COMBO" ? ["COMBO"] : ["FIXED", "PERCENT"],
  };
  function initial(n: string) {
    const v = row[n];
    if (
      v == null &&
      settings &&
      [
        "codMinimum",
        "rewardMinimum",
        "rewardPercent",
        "onlinePercent",
        "suggestionCount",
      ].includes(n)
    )
      return n === "suggestionCount" ? "3" : "0";
    if (v == null) return n === "ekartPickup" ? "radhe campus" : "";
    if (isMoney(n)) return String(Number(v) / 100);
    if (schedules.includes(n))
      return new Date(v as string).toISOString().slice(0, 16);
    return String(v);
  }
  function field(n: string) {
    if (product && n === "description")
      return (
        <DescriptionEditor
          key={n}
          text={initial(n)}
          html={initial("descriptionHtml")}
        />
      );
    if (n === "stock" && row._id)
      return (
        <p key={n} className="muted col-span-full">
          {String(row.available)} available · Adjust existing stock in
          Inventory.
        </p>
      );
    if (n === "variants" || n === "specifications")
      return (
        <div key={n} className="col-span-full">
          {n === "specifications" ? (
            <Specifications initial={row[n]} convert={addVariants} />
          ) : (
            <VariantFields
              variants={variants}
              defaultId={preferred?.id}
              chooseDefault={chooseDefault}
              change={setVariants}
              add={() => addVariants([""])}
              assets={assets}
              update={update}
              selling={selling}
              regular={regular}
            />
          )}
        </div>
      );
    if (n === "dimensions")
      return (
        <div className="grid grid-cols-3 col-span-full gap-2" key={n}>
          {["length", "width", "height"].map((k) => (
            <label className="capitalize" key={k}>
              {k} (cm)
              <input
                type="number"
                min=".01"
                step=".01"
                name={k}
                defaultValue={(row.dimensions as Record<string, number>)?.[k]}
              />
            </label>
          ))}
        </div>
      );
    if (n === "products" || n === "categories")
      return (
        <Selection
          key={n}
          name={n}
          initial={initial(n)}
          single={
            section === "deals" && ["DAY", "EXCLUSIVE"].includes(campaign)
          }
          required={section === "deals"}
          options={(n === "products" ? products : cats).data?.data || []}
        />
      );
    const date = schedules.includes(n),
      number = numeric.includes(n) || isMoney(n) || n === "value";
    const required =
      !n.startsWith("ekart") &&
      !optional.includes(n) &&
      !(n === "slug" && product);
    const label =
      (n === "value" && type === "COMBO" ? "Combo price" : labels[n] || n) +
      (isMoney(n) ? " (₹)" : date ? " (UTC)" : n === "value" ? " (%)" : "");
    const options = cats.data?.data.filter(
      (o) =>
        o._id !== row._id && (n !== "subcategory" || o.parent === category),
    );
    return (
      <label
        key={n}
        className={
          [
            "description",
            "shortDescription",
            "tags",
            "seoDescription",
          ].includes(n)
            ? "col-span-full"
            : ""
        }
      >
        <span className="capitalize">
          {label}
          {required ? " *" : ""}
        </span>
        {n === "desktopPosition" || n === "mobilePosition" ? (
          <select
            name={n}
            defaultValue={
              initial(n) || (n === "desktopPosition" ? "left" : "bottom")
            }
          >
            {(n === "desktopPosition"
              ? ["left", "right"]
              : ["bottom", "top"]
            ).map((value) => (
              <option key={value} value={value}>
                {value[0].toUpperCase() + value.slice(1)}
              </option>
            ))}
          </select>
        ) : enums[n] ? (
          <select
            value={n === "kind" ? campaign : type}
            name={n}
            onChange={(e) => {
              const val = e.target.value;
              if (n === "kind") {
                choose(val);
                select(val === "COMBO" ? "COMBO" : "FIXED");
              } else select(val);
            }}
          >
            {enums[n].map((s) => (
              <option key={s} value={s}>
                {caption(s)}
              </option>
            ))}
          </select>
        ) : ["category", "subcategory", "parent"].includes(n) ? (
          <select
            name={n}
            required={required}
            defaultValue={
              n === "subcategory" && category !== row.category ? "" : initial(n)
            }
            key={
              String(options?.length) + (n === "subcategory" ? category : "")
            }
            onChange={(e) => {
              if (n === "category") pick(e.target.value);
            }}
          >
            <option value="">
              {n === "category" ? "Select category" : "None"}
            </option>
            {options?.map((o) => (
              <option key={o._id} value={o._id}>
                {o.name}
              </option>
            ))}
          </select>
        ) : n === "description" || n === "seoDescription" ? (
          <textarea name={n} defaultValue={initial(n)} rows={3} />
        ) : n === "slug" ? (
          <input
            name={n}
            required={required}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            placeholder="Generated from the name"
            value={slug}
            onChange={(e) => {
              touch(true);
              setSlug(e.target.value);
            }}
          />
        ) : (
          <input
            name={n}
            type={
              date
                ? "datetime-local"
                : number
                  ? "number"
                  : n === "url"
                    ? "text"
                    : "text"
            }
            required={required}
            defaultValue={initial(n)}
            maxLength={n === "topTag" || n === "bottomTag" ? 40 : undefined}
            placeholder={
              n === "bottomTag"
                ? "Silicone texture"
                : n === "topTag"
                  ? "New arrival, Limited edition?"
                  : n === "tags"
                    ? "Separate with commas"
                    : n === "url"
                      ? "/shop or https://…"
                      : n === "courierTrackingUrl"
                        ? "https://ekartlogistics.com/ekartlogistics-web/shipmenttrack/{trackingId}"
                        : undefined
            }
            step={isMoney(n) || n === "weight" ? 0.01 : undefined}
            min={number && n !== "priority" ? 0 : undefined}
            max={
              n === "suggestionCount"
                ? 6
                : n === "rewardPercent" || n === "onlinePercent"
                  ? 99
                  : n === "value" && type === "PERCENT"
                    ? 100
                    : undefined
            }
            onChange={(e) => {
              const v = e.target.value;
              if (n === "name" && !manual) setSlug(slugify(v));
              if (n === "price") price(+v);
              if (n === "regularPrice") mrp(+v);
            }}
          />
        )}
      </label>
    );
  }
  async function save(form: FormData) {
    const body: Row = {};
    for (const name of switches) body[name] = form.has(name);
    for (const [, names] of groups[section])
      for (const name of names.split(" ")) {
        const v = String(form.get(name) || "").trim();
        if (name === "dimensions") {
          const values = ["length", "width", "height"].map((k) =>
            Number(form.get(k)),
          );
          if (values.some(Boolean) && !values.every(Boolean))
            throw Error("Enter all three dimensions or leave them all blank.");
          if (values.every(Boolean))
            body.dimensions = {
              length: values[0],
              width: values[1],
              height: values[2],
            };
          else if (row.dimensions) body.dimensions = null;
        } else if (["products", "categories", "tags"].includes(name))
          body[name] = v
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);
        else if (name === "topTag" || name === "bottomTag") body[name] = v;
        else if (product && name === "description") {
          if (v.length > 10000 || /[<>]/.test(v))
            throw Error(
              "Use up to 10,000 characters without angle brackets in the description.",
            );
          body.description = v;
          body.descriptionHtml = String(form.get("descriptionHtml") || "");
        } else if (!v && settings && name === "courierTrackingUrl")
          body[name] = null;
        else if (!v) continue;
        else if (isMoney(name)) body[name] = Math.round(Number(v) * 100);
        else if (numeric.includes(name) || name === "value")
          body[name] = Number(v);
        else if (schedules.includes(name))
          body[name] = new Date(v + "Z").toISOString();
        else if (name === "specifications") body[name] = JSON.parse(v);
        else body[name] = v;
      }
    if (product && (selling <= 0 || selling > regular))
      throw Error(
        "Enter a positive selling price no higher than the regular price.",
      );
    if (body.start && String(body.start) >= String(body.end))
      throw Error("End must be after the start date.");
    if (
      section === "deals" &&
      (body.products as string[]).length < (campaign === "COMBO" ? 2 : 1)
    )
      throw Error(
        "Select the products for this offer. Combos need at least two.",
      );
    if (
      section === "deals" &&
      ["DAY", "EXCLUSIVE"].includes(campaign) &&
      (body.products as string[]).length !== 1
    )
      throw Error("Choose one product per deal.");
    if (banner && !assets.image.length)
      throw Error("Choose a desktop banner before saving.");
    const choices = variants.map(variantValues);
    if (product) {
      if (
        choices.some((v) => !v.name) ||
        new Set(choices.map((v) => v.name.toLowerCase())).size !==
          choices.length
      )
        throw Error("Give every variant a different name.");
      for (const v of choices)
        if (
          v.regularPrice &&
          v.regularPrice < (v.price ?? Math.round(selling * 100) + v.extra)
        )
          throw Error(v.name + ": selling price exceeds regular price.");
      body.variants = choices;
      body.defaultVariant = preferred?.name.trim() ?? null;
    }
    for (const name of [...images, ...variants.map((v) => v.id)]) {
      const ids: string[] = [];
      for (const [i, item] of assets[name].entries()) {
        function mark(fields: Partial<Upload>) {
          update((prev) => ({
            ...prev,
            [name]: prev[name].map((p) =>
              p.key === item.key ? { ...p, ...fields } : p,
            ),
          }));
        }
        if (!item.publicId) {
          set("Uploading " + (i + 1) + " of " + assets[name].length + "…");
          mark({ status: "sending" });
        }
        try {
          const publicId = await sendImage(item, kind);
          ids.push(publicId);
          mark({ publicId, status: "saved" });
        } catch (e) {
          mark({ status: "failed" });
          throw e;
        }
      }
      const variantIndex = variants.findIndex((v) => v.id === name);
      if (variantIndex >= 0) choices[variantIndex].images = ids;
      else if (name === "images") body[name] = ids;
      else if (ids.length || row[name]) body[name] = ids[0] || null;
    }
    set("Saving…");
    const saved = await write<Row>(
      "admin/" + section + (row._id && !settings ? "/" + row._id : ""),
      body,
      row._id || settings ? "PUT" : "POST",
    );
    if (product && (saved.bottomTag ?? "") !== body.bottomTag)
      throw Error(
        "The yellow strip was not saved. Reload the product and try again.",
      );
    if (product && (saved.topTag ?? "") !== body.topTag)
      throw Error(
        "The top tag was not saved. Reload the product and try again.",
      );
    await refresh();
    void mutate(
      (k) =>
        typeof k === "string" &&
        (k.startsWith("admin/assets?") ||
          k.startsWith("admin/products?limit") ||
          k.startsWith("admin/categories?limit") ||
          k.startsWith(section)),
    );
    toast.success("Changes saved");
    close?.();
  }
  return (
    <form
      className="editor"
      onChange={(e) => {
        if (product || banner) {
          const f = e.currentTarget;
          queueMicrotask(() => preview(Object.fromEntries(new FormData(f))));
        }
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (saving) return;
        const form = new FormData(e.currentTarget);
        set("Saving…");
        fail("");
        try {
          await save(form);
        } catch (e) {
          const reason = message(e);
          fail(reason);
          toast.error(reason);
        } finally {
          set("");
        }
      }}
    >
      <h2 className="!text-xl !font-bold mb-4">
        {settings
          ? "Store settings"
          : (row._id ? "Edit " : "New ") +
            (section === "categories" ? "category" : section.slice(0, -1))}
      </h2>
      <nav className="editorJump" aria-label="Jump to form section">
        {groups[section].map(([title], i) => (
          <a key={title} href={"#fields-" + i}>
            {title.split(" " + String.fromCharCode(183))[0]}
          </a>
        ))}
        {!!images.length && <a href="#media-fields">Images</a>}
        <a href="#visibility-fields">
          {settings ? "Payment options" : "Visibility"}
        </a>
      </nav>
      <fieldset
        disabled={!!saving}
        className="grid xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)] gap-5 min-w-0"
      >
        <div className="space-y-4 min-w-0">
          {groups[section].map(([title, names], i) => (
            <section id={"fields-" + i} key={title} className="panel">
              <h3>{title}</h3>
              {title === "Checkout offers" && (
                <p className="muted mb-4">
                  The COD minimum and spend goal use the item subtotal after
                  deals and coupons, before tax and delivery. The online
                  discount applies after the spend discount. Enter whole
                  percentages up to 99. Set a value to 0 to disable that
                  feature.
                </p>
              )}
              {title === "Ekart shipments" && (
                <>
                  <label className="!flex justify-between gap-3 mb-3">
                    {labels.ekartAuto}
                    <input
                      type="checkbox"
                      className="size-5 shrink-0"
                      name="ekartAuto"
                      defaultChecked={!!row.ekartAuto}
                    />
                  </label>
                  <p className="muted">
                    COD orders go immediately and online orders after payment.
                    Surface shipping uses one parcel, stacking item heights.
                    Defaults apply where product measurements are missing. The
                    pickup alias is also used for returns. Turning this off
                    pauses queued shipments. New orders placed while off stay
                    manual.
                  </p>
                </>
              )}
              <div className="grid sm:grid-cols-2 gap-4 items-start">
                {names.split(" ").map(field)}
              </div>
              {banner && title === "Text placement" && (
                <div className="bannerPreviews">
                  {["desktop", "mobile"].map((device) => {
                    const portrait = device === "mobile";
                    const desktop = assets.image[0]?.src;
                    const phone = assets.mobileImage[0]?.src;
                    const src = portrait ? phone || desktop : desktop;
                    return (
                      <figure key={device}>
                        <figcaption>
                          {portrait ? "Mobile" : "Desktop"}
                        </figcaption>
                        <div
                          className="bannerMock"
                          data-device={device}
                          data-portrait={!!phone}
                          data-side={String(draft.desktopPosition || "left")}
                          data-mobile={String(draft.mobilePosition || "bottom")}
                        >
                          {src && <img src={src} alt="" />}
                          <div>
                            <strong>
                              {String(draft.title || "Banner title")}
                            </strong>
                            {!!draft.subtitle && (
                              <p>{String(draft.subtitle)}</p>
                            )}
                            <span>{String(draft.cta || "Explore")}</span>
                          </div>
                        </div>
                      </figure>
                    );
                  })}
                </div>
              )}
              {title.startsWith("Pricing") && selling > 0 && regular > 0 && (
                <p className="text-sm font-bold">
                  {selling > regular
                    ? "Price exceeds regular price"
                    : money(Math.round(selling * 100)) +
                      " · " +
                      Math.floor(((regular - selling) * 100) / regular) +
                      "% off"}
                </p>
              )}
            </section>
          ))}
        </div>
        <div className="space-y-4 min-w-0">
          {images.length > 0 && (
            <section id="media-fields" className="panel">
              {banner && (
                <p className="muted">
                  Use a wide 1920 x 640 desktop photo and a portrait 1080 x 1350
                  mobile photo. Leave space for text on the selected side.
                  Without a mobile photo, phones show a crop of the desktop
                  photo.
                </p>
              )}
              {images.map((n) => (
                <Media
                  key={n}
                  kind={kind}
                  title={
                    product
                      ? "Product photos"
                      : banner
                        ? n === "image"
                          ? "Desktop banner"
                          : "Mobile banner"
                        : "Category image"
                  }
                  max={product ? 12 : 1}
                  items={assets[n]}
                  change={(values) => update((a) => ({ ...a, [n]: values }))}
                />
              ))}
              <p className="muted">
                Photos upload when you save.{" "}
                {product ? "The first photo is the cover." : ""}
              </p>
            </section>
          )}
          <div id="visibility-fields" className="panel">
            <h3>{settings ? "Payment options" : "Visibility"}</h3>
            {product && (
              <p className="muted">
                Each checked section displays this product on its own card. You
                can select multiple products for each section.
              </p>
            )}
            {switches
              .filter((n) => n !== "ekartAuto")
              .map((n) => (
                <label key={n} className="!flex justify-between capitalize">
                  {labels[n] || n}
                  <input
                    type="checkbox"
                    className="size-5"
                    name={n}
                    defaultChecked={Boolean(
                      row[n] ?? ["active", "cod"].includes(n),
                    )}
                  />
                </label>
              ))}
          </div>
          {product && (
            <div className="panel">
              <h3>Storefront preview</h3>
              <article className="productCard relative max-w-64 mx-auto">
                {previewCover ? (
                  <img
                    src={previewCover}
                    alt="Cover preview"
                    className="aspect-square object-cover w-full"
                  />
                ) : (
                  <div className="bg-slate-100 text-center p-10 text-sm">
                    Select a cover photo
                  </div>
                )}
                <ProductCaption
                  p={{
                    name: String(draft.name || "Product name"),
                    brand: String(draft.brand || ""),
                    shortDescription: String(draft.shortDescription || ""),
                    available: Number(draft.stock ?? row.available ?? 0),
                    rating: Number(row.rating || 0),
                    reviewCount: Number(row.reviewCount || 0),
                    topTag: String(draft.topTag ?? ""),
                    bottomTag: String(draft.bottomTag ?? ""),
                    featured: !!draft.featured,
                    bestSeller: !!draft.bestSeller,
                    specifications:
                      typeof draft.specifications === "string"
                        ? JSON.parse(draft.specifications)
                        : (draft.specifications as Product["specifications"]) ||
                          [],
                  }}
                />
                {selling > 0 && (
                  <Price
                    p={{
                      price: Math.round(selling * 100),
                      regularPrice: Math.round(regular * 100),
                      variants: variants.map(variantValues),
                      defaultVariant: preferred?.name.trim(),
                    }}
                  />
                )}
                <div className="p-2">
                  <span className="btn w-full">Add to cart</span>
                </div>
              </article>
            </div>
          )}
        </div>
      </fieldset>
      <div className="sticky bottom-0 z-10 rounded-xl p-4 mt-4 border border-slate-200 shadow-sm bg-white">
        <div className="row justify-end">
          {product && (
            <PreviewLink
              assets={assets}
              variants={variants}
              preferred={preferred?.name}
              available={Number(row.available || 0)}
              rating={Number(row.rating || 0)}
              reviewCount={Number(row.reviewCount || 0)}
            />
          )}
          {error && (
            <p role="alert" className="mr-auto text-red-700 text-sm">
              {error}
            </p>
          )}
          <button
            type="button"
            className="px-3"
            disabled={!!saving}
            onClick={close}
          >
            Cancel
          </button>
          <Button disabled={!!saving}>{saving || "Save changes"}</Button>
        </div>
      </div>
    </form>
  );
}
