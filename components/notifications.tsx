"use client";
import { useEffect } from "react";
import { toast, Toaster } from "sonner";

export function SuccessMark({ large = false }: { large?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      width={large ? 64 : 20}
      height={large ? 64 : 20}
      className={"success-mark " + (large ? "success-large" : "")}
      fill="none"
    >
      {large && (
        <g
          className="success-rays"
          stroke="#e79b23"
          strokeWidth="2.5"
          strokeLinecap="round"
        >
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <path
              key={angle}
              d="M24 3v3"
              transform={"rotate(" + angle + " 24 24)"}
            />
          ))}
        </g>
      )}
      <circle cx="24" cy="24" r={large ? 16 : 23} fill="#087853" />
      <path
        className="success-tick"
        pathLength="1"
        d="M16 24l5 5 11-11"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const messages = {
  login: "Signed in successfully",
  signup: "Account created",
  logout: "Signed out",
};
const key = "bhavyta-auth-feedback";
export function afterRedirect(event: keyof typeof messages) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ event, time: Date.now() }));
  } catch {
    // Storage restrictions must not interrupt navigation.
  }
}
export function Notifications({ checkout = false }: { checkout?: boolean }) {
  useEffect(() => {
    if (checkout) return;
    try {
      const pending = sessionStorage.getItem(key);
      if (!pending) return;
      sessionStorage.removeItem(key);
      const { event, time } = JSON.parse(pending) as {
        event: keyof typeof messages;
        time: number;
      };
      if (Object.hasOwn(messages, event) && Date.now() - time < 60000) {
        toast.success(messages[event], {
          description:
            event === "signup" ? "Welcome to Bhavyta Enterprises!" : undefined,
        });
      }
    } catch {
      // Ignore unavailable or malformed session data.
    }
  }, [checkout]);
  return (
    <Toaster
      id={checkout ? "checkout" : undefined}
      richColors
      position={checkout ? "top-center" : "bottom-center"}
      icons={{ success: <SuccessMark /> }}
      duration={3200}
    />
  );
}

export function notificationTarget() {
  return document.querySelector("dialog[open][aria-labelledby=checkout-title]")
    ? { toasterId: "checkout" }
    : {};
}
