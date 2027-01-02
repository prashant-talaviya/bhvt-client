import { site } from "@/lib/seo";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin"],
    },
    sitemap: site + "/sitemap.xml",
  };
}
