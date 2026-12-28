import Image from "next/image";
import Link from "next/link";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Bhavyta Enterprises"
      className={`flex w-fit shrink-0 items-center ${className}`}
    >
      <Image
        src="/bhavyta-logo.png"
        alt=""
        width={1277}
        height={1232}
        loading="eager"
        className="h-auto w-[60px] md:w-[68px]"
      />
    </Link>
  );
}
