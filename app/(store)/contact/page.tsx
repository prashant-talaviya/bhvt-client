"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  PackageSearch,
  ArrowUpRight,
} from "lucide-react";
import { SuccessMark } from "@/components/notifications";
import { Form } from "@/components/forms";
import { write } from "@/services/api";

const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@bhavyta.com";
const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+917202010199";
const address =
  process.env.NEXT_PUBLIC_CONTACT_ADDRESS ||
  "Sisilia Complex, Mota Varachha, Surat, Gujarat 394101, India";

export default function Contact() {
  const [done, setDone] = useState(false);
  return (
    <div className="wrap section max-w-6xl space-y-8">
      <div className="grid lg:grid-cols-[.85fr_1.15fr] gap-6 items-start">
        <section className="rounded-3xl bg-blush p-6 sm:p-9 space-y-6">
          <p className="eyebrow">Bhavyta support</p>
          <h1 className="text-4xl sm:text-5xl">Contact us</h1>
          <p className="text-slate-600">
            Ask about a product, check a delivery or get help with a return.
            Choose how you would like to reach us.
          </p>
          <div className="space-y-2">
            {[
              {
                Icon: Mail,
                title: "Email us",
                text: email,
                href: "mailto:" + email,
              },
              {
                Icon: Phone,
                title: "Call us",
                text: phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2"),
                href: "tel:" + phone,
              },
              {
                Icon: MessageCircle,
                title: "WhatsApp",
                text: "Start a chat",
                href: "https://wa.me/" + phone.replace(/\D/g, ""),
              },
            ].map(({ Icon, title, text, href }) => (
              <a
                key={title}
                className="flex items-center gap-4 bg-white rounded-xl p-4 transition hover:shadow-sm"
                href={href}
              >
                <Icon size={21} className="shrink-0" />
                <span className="flex-1 wrap-anywhere">
                  <b>{title}</b>
                  <span className="block text-sm text-slate-600">{text}</span>
                </span>
                <ArrowUpRight size={17} />
              </a>
            ))}
          </div>
          <div className="flex gap-4 px-3">
            <MapPin size={21} className="shrink-0" />
            <div>
              <b>Our address</b>
              <p className="text-sm text-slate-600 mt-1">{address}</p>
            </div>
          </div>
        </section>
        <section className="panel space-y-6 sm:p-9 rounded-3xl shadow-sm [&_form_button]:w-full">
          {done ? (
            <div role="status" className="py-10 space-y-4">
              <SuccessMark large />
              <h2 className="font-bold">Enquiry received</h2>
              <p>
                Thank you. Your message is in our support inbox. Our team can
                follow up using the email or mobile number you provided.
              </p>
              <button className="action" onClick={() => setDone(false)}>
                Send another enquiry
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h2 className="font-bold text-2xl">Send an enquiry</h2>
                <p className="text-sm text-slate-600">
                  All fields are required. For order questions, include your
                  order number in the message.
                </p>
              </div>
              <Form
                names={["fullName", "email", "mobile", "subject", "message"]}
                label="Send enquiry"
                submit={async (d) => {
                  await write("enquiries", d);
                  setDone(true);
                }}
              />
              <p className="muted">
                Please leave out passwords, OTPs and card details.{" "}
                <Link className="action" href="/privacy">
                  Privacy policy
                </Link>
              </p>
            </>
          )}
        </section>
      </div>
      <nav
        aria-label="Order help"
        className="row justify-between rounded-2xl border border-stone-200 p-6"
      >
        <h2 className="flex items-center gap-3 text-lg font-bold">
          <PackageSearch />
          Order help
        </h2>
        <div className="row gap-6">
          <Link className="action" href="/track-order">
            Track an order
          </Link>
          <Link className="action" href="/shipping">
            Shipping information
          </Link>
          <Link className="action" href="/returns">
            Returns &amp; refunds
          </Link>
        </div>
      </nav>
    </div>
  );
}
