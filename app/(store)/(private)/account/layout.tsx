import { AccountNav } from "@/components/auth";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AccountNav />
      {children}
    </>
  );
}
