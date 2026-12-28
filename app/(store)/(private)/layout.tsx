import { Guard } from "@/components/auth";
export const metadata = { robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Guard>
      <div className="wrap section">{children}</div>
    </Guard>
  );
}
