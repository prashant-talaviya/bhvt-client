"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { base } from "@/services/api";

const preference = "bhavyta.analytics.off";
const visitorKey = "bhavyta.analytics.visitor";
const sessionKey = "bhavyta.analytics.session";
const timeout = 30 * 60 * 1000;

function privacySignal() {
  return (
    navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl === true
  );
}
function source() {
  if (!document.referrer) return "direct";
  const ref = new URL(document.referrer);
  const domain = ref.hostname.replace(/^www\./, "");
  return ref.origin !== location.origin && /^[a-z0-9.-]{1,120}$/.test(domain)
    ? domain
    : "direct";
}

export function TrafficTracker() {
  const pathname = usePathname();
  const params = useSearchParams();
  // Count catalog navigation without transmitting search terms or query strings.
  const catalog =
    pathname === "/shop" || pathname === "/best-sellers"
      ? params.toString()
      : "";
  useEffect(() => {
    if (privacySignal()) return;
    const path = pathname.startsWith("/account/") ? "/account" : pathname;
    let view = "",
      session = "";
    function ping() {
      if (document.visibilityState !== "visible") return;
      try {
        if (localStorage.getItem(preference)) return;
        const visitor = localStorage.getItem(visitorKey) || crypto.randomUUID();
        localStorage.setItem(visitorKey, visitor);
        const now = Date.now();
        const previous = JSON.parse(localStorage.getItem(sessionKey) || "null");
        const current =
          previous && now - previous.last < timeout
            ? previous
            : { id: crypto.randomUUID(), source: source() };
        localStorage.setItem(
          sessionKey,
          JSON.stringify({ ...current, last: now }),
        );
        if (session !== current.id) {
          session = current.id;
          view = crypto.randomUUID();
        }
        void fetch(base + "/traffic", {
          method: "POST",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(6000),
          headers: { "Content-Type": "application/json", "X-Bhavyta": "1" },
          body: JSON.stringify({
            visitor,
            view,
            session,
            path,
            source: current.source,
          }),
        })
          .then((response) => response.text())
          .catch(() => {});
      } catch {
        // Disabled browser storage must never prevent shopping.
      }
    }
    const start = setTimeout(ping, 0);
    const interval = setInterval(ping, 30000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [pathname, catalog]);
  return null;
}

export function AnalyticsPreference() {
  const [off, setOff] = useState<boolean>();
  useEffect(() => {
    try {
      if (!privacySignal()) setOff(!!localStorage.getItem(preference));
    } catch {}
  }, []);
  if (off === undefined)
    return (
      <p>
        Analytics is disabled if your browser blocks storage or signals a
        privacy preference.
      </p>
    );
  return (
    <button
      type="button"
      className="action"
      onClick={() => {
        if (off) localStorage.removeItem(preference);
        else {
          localStorage.setItem(preference, "1");
          localStorage.removeItem(sessionKey);
          localStorage.removeItem(visitorKey);
        }
        setOff(!off);
      }}
    >
      {off
        ? "Allow analytics on this browser"
        : "Turn off analytics on this browser"}
    </button>
  );
}
