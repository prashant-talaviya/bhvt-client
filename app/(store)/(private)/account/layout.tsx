import { AccountNav } from "@/components/auth";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl items-start gap-6 lg:grid-cols-[244px_minmax(0,1fr)] lg:gap-9">
      <AccountNav />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
