import { pageMeta } from "@/lib/seo";
import { Deals } from "@/components/deals";
export const metadata = pageMeta(
  "/deals",
  "Deals & Offers",
  "Explore current Bhavyta product bundles and offers on everyday essentials for your home.",
);
export default function Page() {
  return (
    <div className="wrap section space-y-8">
      <h1>Deals & offers</h1>
      <Deals />
    </div>
  );
}
