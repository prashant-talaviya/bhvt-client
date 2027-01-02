import { site } from "@/lib/seo";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import { Notifications } from "@/components/notifications";
export const metadata = {
  icons: { icon: "/bhavyta-logo.png", apple: "/bhavyta-logo.png" },
  metadataBase: new URL(site),
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  title: {
    default: "Bhavyta Enterprises | Everyday essentials",
    template: "%s | Bhavyta Enterprises",
  },
  description:
    "Shop kitchen, daily living, home and personal care essentials across India.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        <Notifications />
      </body>
    </html>
  );
}
