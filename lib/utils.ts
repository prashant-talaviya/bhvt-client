import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...args: ClassValue[]) => twMerge(clsx(args));
export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n / 100);
export function photo(id?: string) {
  const name = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  return id && name
    ? "https://res.cloudinary.com/" + name + "/image/upload/f_auto,q_auto/" + id
    : undefined;
}
export const date = (v: string) =>
  new Date(v).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
