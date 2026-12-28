"use client";
import { afterRedirect } from "./notifications";
import { Brand } from "@/components/brand";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import axios from "axios";

import { Form, addressFields } from "./forms";
import { write } from "@/services/api";
import { Action, Loading, Problem, useData } from "./common";
import { useShop } from "@/store/shop";
import type { User } from "@/types";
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
  const me = useData<User>(admin ? "admin/auth/me" : "auth/me"),
    path = usePathname(),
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
export function AccountNav() {
  return (
    <nav className="row pb-7">
      {[
        ["Profile", ""],
        ["Orders", "/orders"],
        ["Addresses", "/addresses"],
      ].map(([l, v]) => (
        <Link className="action" key={l} href={"/account" + v}>
          {l}
        </Link>
      ))}
      <Link href="/wishlist" className="action">
        Wishlist
      </Link>
      <Logout />
    </nav>
  );
}
export function Profile() {
  const { user, session } = useShop(),
    [mobile, set] = useState("");
  if (!user) return <Loading />;
  return (
    <div className="grid2">
      <div className="panel">
        <h2>My profile</h2>
        <p>{user.email} · Verified</p>
        <Form
          names={["fullName"]}
          initial={user}
          label="Save profile"
          submit={async (d) => {
            await write("customers/profile", d, "PATCH");
            await session.mutate();
            toast.success("Profile saved");
          }}
        />
        <Logout all />
      </div>
      <div className="panel">
        <h2>Mobile number</h2>
        <p>{user.mobile}</p>
        {mobile ? (
          <Form
            key="otp"
            names={["otp"]}
            label="Confirm number"
            submit={async (d) => {
              await write(
                "customers/profile/mobile",
                { ...d, mobile },
                "PATCH",
              );
              await session.mutate();
              set("");
              toast.success("Number updated");
            }}
          />
        ) : (
          <Form
            key="mobile"
            names={["mobile"]}
            submit={async (d) => {
              await write("customers/profile/mobile", d);
              set(d.mobile);
            }}
            label="Send verification code"
          />
        )}
      </div>
    </div>
  );
}
