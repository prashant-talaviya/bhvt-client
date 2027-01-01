"use client";
import { useState, useRef, useLayoutEffect, useId } from "react";
import { createPortal } from "react-dom";
import { CircleHelp } from "lucide-react";
import useSWR from "swr";
import { notificationTarget } from "./notifications";
import { toast } from "sonner";
import { read, message } from "@/services/api";
import { Button } from "./ui/button";
export function useData<T>(path: string | null) {
  return useSWR(path, (p: string) => read<T>(p), {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });
}
export function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="loadingSurface rounded-xl my-5 h-40 bg-stone-100"
    />
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="emptyState p-8 my-4 text-center text-stone-600 bg-stone-50 rounded-xl">
      {children}
    </div>
  );
}
export function Problem({
  retry,
  error,
}: {
  retry: () => unknown;
  error: unknown;
}) {
  return (
    <Empty>
      {message(error)}{" "}
      <button className="action" onClick={() => retry()}>
        Retry
      </button>
    </Empty>
  );
}
export async function attempt(
  action: () => Promise<unknown>,
  success?: string,
) {
  try {
    await action();
    if (success) toast.success(success, notificationTarget());
    return true;
  } catch (e) {
    toast.error(message(e), notificationTarget());
    return false;
  }
}
export function Action({
  run,
  confirm: question,
  confirmLabel = "Confirm",
  success,
  children,
  ...p
}: React.ComponentProps<typeof Button> & {
  run: () => Promise<unknown>;
  confirm?: string;
  confirmLabel?: string;
  success?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  async function execute() {
    if (busy || p.disabled) return;
    setBusy(true);
    try {
      await attempt(run, success);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        {...p}
        type="button"
        aria-haspopup={question ? "dialog" : undefined}
        disabled={p.disabled || busy}
        onClick={() => (question ? setAsking(true) : void execute())}
      >
        {busy ? "Working..." : children}
      </Button>
      {asking && question && (
        <Confirmation
          question={question}
          label={confirmLabel}
          disabled={!!p.disabled || busy}
          finish={(approved) => {
            setAsking(false);
            if (approved) void execute();
          }}
        />
      )}
    </>
  );
}
function Confirmation({
  question,
  label,
  disabled,
  finish,
}: {
  question: string;
  label: string;
  disabled: boolean;
  finish: (approved: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function dismiss(approved = false) {
    const el = ref.current;
    if (!el?.open) return;
    el.close();
    finish(approved);
  }
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={title}
      className="confirmation m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl p-6 text-ink bg-white shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      onKeyDown={(event) => {
        if (event.key === "Escape") event.stopPropagation();
      }}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <div className="rounded-full bg-blush text-slate-700 size-12 grid place-items-center mx-auto">
        <CircleHelp aria-hidden size={26} />
      </div>
      <h2
        id={title}
        className="text-center text-xl font-bold my-5 wrap-anywhere"
      >
        {question}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          className="!px-2"
          onClick={() => dismiss()}
        >
          Go back
        </Button>
        <Button
          type="button"
          disabled={disabled}
          className="!px-2"
          onClick={() => dismiss(true)}
        >
          {label}
        </Button>
      </div>
    </dialog>,
    document.body,
  );
}
export function Pager({
  page,
  pages,
  set,
}: {
  page: number;
  pages: number;
  set: (n: number) => void;
}) {
  return pages > 1 ? (
    <div className="row justify-center py-6">
      <Button type="button" disabled={page <= 1} onClick={() => set(page - 1)}>
        Previous
      </Button>
      {page} / {pages}
      <Button
        type="button"
        disabled={page >= pages}
        onClick={() => set(page + 1)}
      >
        Next
      </Button>
    </div>
  ) : null;
}
