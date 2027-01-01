import { Header, Footer } from "@/components/layout";
export default function Store({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#store-content" className="skipLink">
        Skip to content
      </a>
      <Header />
      <main id="store-content" className="storeMain min-h-[60vh]">
        {children}
      </main>
      <Footer />
    </>
  );
}
