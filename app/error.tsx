"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap section">
      This page could not be loaded.{" "}
      <button className="action" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
