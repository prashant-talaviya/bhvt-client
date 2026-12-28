import { DetailOrder } from "@/components/orders";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  return (
    <DetailOrder
      id={(await params).id}
      placed={(await searchParams).placed === "1"}
    />
  );
}
