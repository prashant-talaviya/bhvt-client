import { pageMeta } from "@/lib/seo";
export const metadata = pageMeta(
  "/contact",
  "Contact Customer Support",
  "Contact Bhavyta Enterprises in Surat for help with orders, delivery, returns and product questions by email, phone or WhatsApp.",
);
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
