import { Guard } from "@/components/auth";
import { Admin } from "@/components/admin/panel";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  return (
    <Guard admin>
      <Admin key={section} section={section} />
    </Guard>
  );
}
