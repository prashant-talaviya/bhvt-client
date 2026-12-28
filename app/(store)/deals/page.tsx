import { Deals } from "@/components/deals";
export const metadata = { title: "Deals" };
export default function Page() {
  return (
    <div className="wrap section space-y-8">
      <h1>Deals & offers</h1>
      <Deals />
    </div>
  );
}
