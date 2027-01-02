import type { Metadata } from "next";
import { cache } from "react";
import { base, type Result } from "@/services/api";

export const site = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "https://bhavyta.com",
).origin;
export const storeName = "Bhavyta Enterprises";
export function pageMeta(
  path: string,
  title: string,
  description: string,
  image?: string,
): Metadata {
  const url = site + path;
  const images = [image || site + "/bhavyta-logo.png"];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: storeName,
      locale: "en_IN",
      url,
      title,
      description,
      images,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images,
    },
  };
}
export function Schema({ value }: { value: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(value).replace(/</g, "\\u003c"),
      }}
    />
  );
}

// Share public API responses across metadata and page rendering within a request.
const load = cache(async (path: string) => {
  try {
    const response = await fetch(base + "/" + path, {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    if (response.status === 404) return null;
    if (response.ok) return await response.json();
  } catch {
    // Leave the client-side retry available when the store API is unreachable.
  }
  return undefined;
});
export function publicData<T>(
  path: string,
): Promise<Result<T> | null | undefined> {
  return load(path);
}
