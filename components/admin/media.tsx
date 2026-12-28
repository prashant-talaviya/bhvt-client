"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { photo } from "@/lib/utils";
import { message, write } from "@/services/api";
import { Pager, Problem, Loading, useData } from "../common";
type Asset = { publicId: string; url: string };
export type Upload = {
  key: string;
  src?: string;
  file?: File;
  publicId?: string;
  status?: "sending" | "failed" | "saved";
};
export function savedImages(ids: unknown): Upload[] {
  return (Array.isArray(ids) ? ids : ids ? [ids] : []).map((id) => ({
    key: id,
    src: photo(id),
    publicId: id,
  }));
}
export async function sendImage(image: Upload, kind: string) {
  if (image.publicId) return image.publicId;
  const body = new FormData();
  body.set("files", image.file!);
  try {
    const [result] = await write<Asset[]>("uploads?kind=" + kind, body);
    return result.publicId;
  } catch (error) {
    throw new Error(
      (image.file?.name || "Image") +
        " failed to upload. " +
        message(error) +
        " Your selections are still here. Retry saving or remove this file.",
    );
  }
}
export function Media({
  title,
  kind,
  items,
  change,
  max = 1,
}: {
  title: string;
  kind: string;
  items: Upload[];
  change: (s: Upload[]) => void;
  max?: number;
}) {
  const input = useRef<HTMLInputElement>(null),
    urls = useRef(new Set<string>());
  const [drag, setDrag] = useState(false),
    [library, open] = useState(false),
    [page, setPage] = useState(1);
  const assets = useData<Asset[]>(
    library ? "admin/assets?kind=" + kind + "&limit=8&page=" + page : null,
  );
  useEffect(() => {
    const current = urls.current;
    return () => {
      for (const u of current) URL.revokeObjectURL(u);
    };
  }, []);
  function append(added: Upload[]) {
    if (max === 1 && added.length === 1) {
      change(added);
      return;
    }
    if (added.length + items.length > max) {
      toast.error("Choose up to " + max + " images.");
      return;
    }
    change([...items, ...added]);
  }
  function files(list: FileList) {
    const selected = Array.from(list);
    if (!selected.length) return;
    if (selected.length + (max === 1 ? 0 : items.length) > max) {
      toast.error("Choose up to " + max + " images.");
      return;
    }
    for (const f of selected) {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 5242880 ||
        !f.size
      ) {
        toast.error(f.name + ": select a JPG, PNG or WebP up to 5 MB.");
        return;
      }
      if (
        items.some((i) => i.file?.name === f.name && i.file.size === f.size)
      ) {
        toast.error(f.name + " is already selected.");
        return;
      }
    }
    append(
      selected.map((file) => {
        const src = URL.createObjectURL(file);
        urls.current.add(src);
        return { key: src, file, src };
      }),
    );
  }
  function move(index: number, to: number) {
    const sorted = [...items];
    sorted.splice(to, 0, ...sorted.splice(index, 1));
    change(sorted);
  }
  return (
    <div className="space-y-3">
      <div className="row justify-between">
        <b>{title}</b>
        <span className="muted">
          {items.length} / {max}
        </span>
      </div>
      <input
        hidden
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={max > 1}
        aria-label={"Upload " + title}
        onChange={(e) => {
          if (e.target.files) files(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        className={"dropzone " + (drag ? "drag" : "")}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          files(e.dataTransfer.files);
        }}
      >
        <ImagePlus size={26} />
        <b>
          {max === 1 && items.length
            ? "Replace image"
            : "Choose photos or drop them here"}
        </b>
        <span>JPG, PNG or WebP · Up to 5 MB each</span>
      </button>
      <button className="action" type="button" onClick={() => open(!library)}>
        {library ? "Close library" : "Browse uploaded images"}
      </button>
      {library && (
        <div className="p-3 rounded-lg bg-slate-50">
          {assets.error ? (
            <Problem error={assets.error} retry={assets.mutate} />
          ) : !assets.data ? (
            <Loading />
          ) : !assets.data.data.length ? (
            <p className="muted">No saved images in this library.</p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {assets.data.data.map((a, i) => (
                <button
                  type="button"
                  className="relative"
                  key={a.publicId}
                  disabled={items.some((v) => v.publicId === a.publicId)}
                  onClick={() => {
                    append([
                      { key: a.publicId, publicId: a.publicId, src: a.url },
                    ]);
                    open(false);
                  }}
                >
                  <img
                    className="aspect-square object-cover rounded-lg"
                    src={a.url}
                    alt={"Select image " + (i + 1)}
                  />
                </button>
              ))}
            </div>
          )}
          <Pager
            page={page}
            pages={assets.data?.meta?.totalPages || 1}
            set={setPage}
          />
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {items.map((item, i) => (
          <div key={item.key} className="mediaTile">
            <div className="relative">
              {item.src ? (
                <img
                  alt={item.file?.name || title + " " + (i + 1)}
                  src={item.src}
                />
              ) : (
                <p>Preview unavailable</p>
              )}
              {!i && max > 1 && (
                <span className="absolute top-1 left-1 text-xs rounded px-2 bg-black/80 text-white">
                  Cover
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              {max > 1 && (
                <>
                  <button
                    type="button"
                    aria-label={"Move image " + (i + 1) + " left"}
                    disabled={!i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowLeft size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label={"Move image " + (i + 1) + " right"}
                    disabled={i === items.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowRight size={15} />
                  </button>
                </>
              )}
              <button
                type="button"
                aria-label={"Remove " + title + " " + (i + 1)}
                onClick={() => change(items.filter((x) => x !== item))}
              >
                <Trash2 size={15} />
              </button>
            </div>
            {item.status === "sending" ? (
              <LoaderCircle className="animate-spin" size={15} />
            ) : item.status === "saved" ? (
              <Check size={15} />
            ) : item.status === "failed" ? (
              <span className="text-red-700 text-xs">Upload failed</span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
