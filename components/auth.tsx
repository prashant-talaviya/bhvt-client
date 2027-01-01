"use client";
import { afterRedirect } from "./notifications";
import { Brand } from "@/components/brand";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  BadgeCheck,
  Heart,
  MapPin,
  Package,
  UserRound,
  ShieldCheck,
  ArrowUpRight,
  Truck,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "./ui/button";
import Link from "next/link";
import { toast } from "sonner";
import axios from "axios";

import { Form, addressFields } from "./forms";
import { write } from "@/services/api";
import { attempt, Action, Loading, Problem, useData } from "./common";
import { useShop } from "@/store/shop";
import type { Address, User } from "@/types";
export function Login({ admin = false }: { admin?: boolean }) {
  const [email, set] = useState(""),
    [token, register] = useState(""),
    [seconds, count] = useState(0);
  useEffect(() => {
    if (seconds) {
      const timer = setTimeout(() => count(seconds - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [seconds]);
  async function send(email: string) {
    await write("auth/send-otp", { email });
    set(email);
    count(60);
    toast.success("Check your inbox for a six-digit code.");
  }
  async function finish() {
    const next = new URLSearchParams(location.search).get("next") || "/account";
    const target = new URL(next, location.origin);
    afterRedirect(token ? "signup" : "login");
    location.replace(
      admin
        ? "/admin/dashboard"
        : target.origin === location.origin
          ? target.href
          : "/account",
    );
  }
  return (
    <section
      className={"mx-auto my-14 w-[90%] " + (token ? "max-w-2xl" : "max-w-md")}
    >
      <div
        className="panel !space-y-6 auth-step"
        key={token ? "register" : email ? "verify" : "login"}
      >
        <Brand />
        <h1 className="!text-3xl">
          {admin
            ? "Admin sign in"
            : token
              ? "Complete your profile"
              : email
                ? "Verify your email"
                : "Welcome"}
        </h1>
        {email && <p>{email}</p>}
        {admin ? (
          <Form
            names={["email", "password"]}
            label="Sign in"
            submit={async (d) => {
              await write("admin/auth/login", d);
              await finish();
            }}
          />
        ) : token ? (
          <Form
            key="registration"
            names={["fullName", "mobile", ...addressFields]}
            label="Create account"
            submit={async (d) => {
              await write("auth/register", { ...d, registrationToken: token });
              await finish();
            }}
          />
        ) : email ? (
          <>
            <Form
              key="otp"
              names={["otp"]}
              label="Verify code"
              submit={async (d) => {
                const r = await write<{ registrationToken?: string }>(
                  "auth/verify-otp",
                  { email, otp: d.otp },
                );
                if (r.registrationToken) register(r.registrationToken);
                else await finish();
              }}
            />
            <Action
              variant="outline"
              disabled={seconds > 0}
              run={() => send(email)}
            >
              Resend {seconds ? seconds + "s" : ""}
            </Action>
          </>
        ) : (
          <Form
            key="email"
            names={["email"]}
            label="Send login code"
            submit={(d) => send(d.email)}
          />
        )}
        {email && (
          <button
            className="block action"
            onClick={() => {
              set("");
              register("");
            }}
          >
            Use another email
          </button>
        )}
      </div>
    </section>
  );
}
export function Guard({
  children,
  admin = false,
}: {
  children: React.ReactNode;
  admin?: boolean;
}) {
  const path = usePathname(),
    shopping = !admin && ["/cart", "/checkout"].includes(path),
    me = useData<User>(shopping ? null : admin ? "admin/auth/me" : "auth/me"),
    router = useRouter();
  const denied =
    axios.isAxiosError(me.error) &&
    [401, 403].includes(me.error.response?.status || 0);
  useEffect(() => {
    if (denied)
      router.replace(
        admin
          ? "/admin/login"
          : "/login?next=" + encodeURIComponent(path + location.search),
      );
  }, [admin, denied, path, router]);
  if (shopping) return children;
  if (denied) return <Loading />;
  if (me.error) return <Problem error={me.error} retry={me.mutate} />;
  if (!me.data) return <Loading />;
  if (admin && !["ADMIN", "SUPER_ADMIN"].includes(me.data.data.role))
    return <p>Access denied</p>;
  return children;
}
export function Logout({
  admin = false,
  all = false,
}: {
  admin?: boolean;
  all?: boolean;
}) {
  return (
    <Action
      variant="outline"
      confirm={all ? "Sign out on all devices, including this one?" : undefined}
      confirmLabel="Sign out everywhere"
      run={async () => {
        await write(
          (admin ? "admin/" : "") + "auth/logout" + (all ? "-all" : ""),
        );
        if (all) await write("auth/logout");
        afterRedirect("logout");
        location.assign(admin ? "/admin/login" : "/");
      }}
    >
      {all ? "Sign out everywhere" : "Sign out"}
    </Action>
  );
}
const accountLinks = [
  ["Profile", "/account", UserRound],
  ["Orders", "/account/orders", Package],
  ["Addresses", "/account/addresses", MapPin],
  ["Wishlist", "/wishlist", Heart],
] as const;

export function AccountNav() {
  const path = usePathname();
  const { user } = useShop();
  const initials = user?.fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <aside className="min-w-0 rounded-2xl border border-stone-200 bg-white overflow-hidden">
      <div className="flex items-center gap-3 bg-blush px-4 py-4 lg:py-6">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-full bg-wine text-white font-semibold"
        >
          {initials}
        </span>
        <div className="min-w-0">
          <span className="text-xs text-wine font-medium">My account</span>
          <b className="block truncate">{user?.fullName}</b>
        </div>
      </div>
      <nav
        aria-label="My account"
        className="grid grid-cols-4 lg:grid-cols-1 gap-1 p-1.5 lg:p-3"
      >
        {accountLinks.map(([label, href, Icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={
              path === href ||
              (href === "/account/orders" && path.startsWith(href + "/"))
                ? "page"
                : undefined
            }
            className="flex flex-col items-center gap-1 rounded-xl py-3 text-[11px] font-semibold hover:bg-blush hover:text-wine aria-[current=page]:bg-wine aria-[current=page]:text-white sm:text-sm lg:flex-row lg:gap-3 lg:px-4"
          >
            <Icon size={18} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
      <div className="hidden border-t border-stone-100 p-4 lg:block [&_button]:w-full">
        <Logout />
      </div>
    </aside>
  );
}

type Details = Pick<User, "fullName" | "mobile" | "marketing">;
function PersonalDetails({
  user,
  save,
}: {
  user: User;
  save: (d: Details) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Details>({
    defaultValues: {
      fullName: user.fullName,
      mobile: user.mobile,
      marketing: user.marketing ?? false,
    },
  });
  return (
    <form
      className="panel space-y-6"
      onSubmit={handleSubmit(async (d) => {
        const values = { ...d, fullName: d.fullName.trim() };
        if (await attempt(() => save(values), "Profile saved")) reset(values);
      })}
    >
      <div>
        <h2>Personal details</h2>
        <p className="muted">
          We use your name and mobile number for new deliveries.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          Full name
          <input
            autoComplete="name"
            maxLength={200}
            aria-invalid={!!errors.fullName}
            {...register("fullName", {
              validate: (v) =>
                (!!v.trim() && !/[<>]/.test(v)) ||
                "Enter your full name without angle brackets.",
            })}
          />
          {errors.fullName && (
            <span role="alert" className="text-red-700">
              {errors.fullName.message}
            </span>
          )}
        </label>
        <label>
          Mobile number
          <input
            autoComplete="tel-national"
            inputMode="numeric"
            maxLength={10}
            aria-invalid={!!errors.mobile}
            {...register("mobile", {
              validate: (v) =>
                /^[6-9]\d{9}$/.test(v) ||
                "Enter a 10-digit Indian mobile number.",
            })}
          />
          {errors.mobile && (
            <span role="alert" className="text-red-700">
              {errors.mobile.message}
            </span>
          )}
        </label>
      </div>
      <div className="rounded-xl bg-stone-50 px-4 py-3 text-sm">
        <div className="row justify-between">
          <b>Sign-in email</b>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
            <BadgeCheck size={16} />
            Verified
          </span>
        </div>
        <p className="wrap-anywhere">{user.email}</p>
        <p className="muted">Your sign-in codes go to this email address.</p>
      </div>
      <div className="border-t border-stone-200 pt-5">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span className="font-semibold text-base">
            Offers and promotions by email
          </span>
          <input
            type="checkbox"
            role="switch"
            className="peer sr-only"
            {...register("marketing")}
          />
          <span
            aria-hidden
            className="h-6 w-11 shrink-0 rounded-full bg-stone-300 p-1 transition peer-checked:bg-wine peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 after:block after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5"
          />
        </label>
        <p className="muted mt-1">
          You’ll still receive order updates if you turn this off.
        </p>
      </div>
      <div className="row">
        <Button disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving…" : "Save profile"}
        </Button>
        {isDirty && (
          <button
            className="text-sm font-semibold underline"
            type="button"
            disabled={isSubmitting}
            onClick={() => reset()}
          >
            Discard changes
          </button>
        )}
      </div>
    </form>
  );
}

export function Profile() {
  const { user, session } = useShop();
  const address = useData<Address>(
    user?.defaultAddress ? "customers/addresses/" + user.defaultAddress : null,
  );
  const a = address.data?.data;
  if (!user) return <Loading />;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl sm:text-3xl">My profile</h1>
      <PersonalDetails
        key={user._id}
        user={user}
        save={async (d) => {
          await write("customers/profile", d, "PATCH");
          await session.mutate();
        }}
      />
      <div className="grid gap-5 md:grid-cols-2">
        <section className="panel">
          <h3 className="flex items-center gap-2">
            <MapPin size={19} />
            Default address
          </h3>
          {address.error ? (
            <Problem error={address.error} retry={address.mutate} />
          ) : a ? (
            <p className="text-sm wrap-anywhere">
              {[
                a.house,
                a.address,
                a.landmark,
                a.city,
                a.state,
                a.pincode,
                "India",
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          ) : (
            <p className="muted">
              {user.defaultAddress
                ? "Loading address…"
                : "Choose a saved address for faster checkout."}
            </p>
          )}
          <Link
            href="/account/addresses"
            className="inline-flex items-center gap-1 font-semibold text-sm text-wine"
          >
            Manage addresses <ArrowUpRight size={16} />
          </Link>
        </section>
        <section className="panel">
          <h3 className="flex items-center gap-2">
            <ShieldCheck size={19} />
            Account access
          </h3>
          <p className="muted">
            Using a shared device? Sign out here or end all sessions.
          </p>
          <div className="row [&_button]:px-3">
            <div className="lg:hidden">
              <Logout />
            </div>
            <Logout all />
          </div>
        </section>
      </div>
      <Link
        className="flex items-center gap-3 rounded-xl bg-blush p-4 text-wine font-semibold text-sm"
        href="/track-order"
      >
        <Truck size={19} />
        Track an order
        <ArrowUpRight className="ml-auto" size={17} />
      </Link>
    </div>
  );
}
