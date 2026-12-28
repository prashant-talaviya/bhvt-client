export const metadata = { robots: { index: false, follow: false } };
export default function Admin({ children }: { children: React.ReactNode }) {
  return <main>{children}</main>;
}
