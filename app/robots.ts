export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/account",
        "/checkout",
        "/cart",
        "/wishlist",
        "/login",
        "/track-order",
      ],
    },
    sitemap:
      (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001") +
      "/sitemap.xml",
  };
}
