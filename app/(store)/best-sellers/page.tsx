import { Suspense } from "react";
import { Shop } from "@/components/shop";
import { Loading } from "@/components/common";
export const metadata = { title: "Best Sellers" };
export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Shop />
    </Suspense>
  );
}
