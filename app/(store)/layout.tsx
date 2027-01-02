import { Header, Footer } from "@/components/layout";
import { Suspense } from "react";
import { TrafficTracker } from "@/components/traffic-tracker";
export default function Store({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#store-content" className="skipLink">
        Skip to content
      </a>
      <Header />
      <Suspense fallback={null}>
        <TrafficTracker />
      </Suspense>
      <main id="store-content" className="storeMain min-h-[60vh]">
        {children}
      </main>
      <Footer />
    </>
  );
}
