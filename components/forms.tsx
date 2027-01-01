"use client";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "./ui/button";
import { attempt } from "./common";
export const fields = {
  fullName: "Full name",
  email: "Email address",
  password: "Password",
  mobile: "Mobile number",
  otp: "Verification code",
  house: "Flat / house number",
  address: "Street address",
  landmark: "Landmark (optional)",
  pincode: "Pincode",
  city: "City",
  state: "State",
  country: "Country",
  subject: "Subject",
  message: "Message",
  number: "Order number",
  code: "Coupon code",
};
export const addressFields = [
  "house",
  "address",
  "landmark",
  "pincode",
  "city",
  "state",
  "country",
] as const;
type Field = keyof typeof fields;
const autofill: Partial<Record<Field, string>> = {
  fullName: "name",
  mobile: "tel-national",
  house: "address-line1",
  address: "address-line2",
  pincode: "postal-code",
  city: "address-level2",
  state: "address-level1",
};
const rules: Partial<Record<Field, z.ZodType<string>>> = {
  email: z.email(),
  mobile: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"),
  otp: z.string().regex(/^\d{6}$/, "Enter the six-digit code"),
  landmark: z.string().max(200),
  pincode: z.string().regex(/^[1-9]\d{5}$/, "Enter a six-digit pincode"),
  password: z.string().min(12),
  country: z.literal("India"),
  message: z.string().trim().min(1).max(3000),
};
export function Form({
  names,
  initial = {},
  disabled = false,
  compact = false,
  submit,
  label,
}: {
  names: readonly Field[];
  initial?: Partial<Record<Field, string>>;
  submit: (v: Record<string, string>) => Promise<unknown>;
  label: string;
  disabled?: boolean;
  compact?: boolean;
}) {
  const schema = z.object(
    Object.fromEntries(
      names.map((n) => [
        n,
        rules[n] ||
          z
            .string()
            .trim()
            .min(1)
            .max(200)
            .regex(/^[^<>]+$/),
      ]),
    ),
  );
  const {
    control,
    register,
    setValue,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: Object.fromEntries(
      names.map((n) => [n, n === "country" ? "India" : initial[n] || ""]),
    ),
  });

  const lookup = useRef<AbortController | null>(null);
  const [pinHint, setPinHint] = useState("");
  useEffect(() => () => lookup.current?.abort(), []);
  async function lookupPin(pin: string) {
    lookup.current?.abort();
    setPinHint("");
    for (const field of ["city", "state"] as const)
      setValue(field, "", { shouldDirty: true });
    if (!rules.pincode?.safeParse(pin).success) return;
    const controller = new AbortController();
    lookup.current = controller;
    setPinHint("Looking up city and state...");
    try {
      const response = await fetch(
        "https://api.postalpincode.in/pincode/" + pin,
        {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(6000),
          ]),
          referrerPolicy: "no-referrer",
          credentials: "omit",
        },
      );
      if (!response.ok) throw Error();
      const [result] = await response.json();
      if (controller.signal.aborted || getValues("pincode") !== pin) return;
      const office = result?.PostOffice?.[0];
      const city = office?.District?.trim(),
        state = office?.State?.trim();
      if (
        result?.Status !== "Success" ||
        office?.Pincode !== pin ||
        !city ||
        !state
      )
        throw Error();
      for (const [field, value] of Object.entries({ city, state })) {
        if (!getValues(field))
          setValue(field, value, { shouldValidate: true, shouldDirty: true });
      }
      setPinHint("Check the city and state. You can edit both.");
    } catch {
      if (!controller.signal.aborted)
        setPinHint("No match available. Enter city and state manually.");
    }
  }
  return (
    <form
      className="space-y-5"
      onSubmit={handleSubmit(async (v) => {
        const body = { ...v };
        delete body.country;
        if (!body.landmark) delete body.landmark;
        await attempt(() => submit(body));
      })}
    >
      <div
        className={
          compact
            ? "grid grid-cols-2 items-start gap-3 [&_input]:py-2.5 [&_input]:px-2.5 [&_label]:text-[13px]"
            : names.length >= 5
              ? "grid2"
              : "grid gap-4"
        }
      >
        {names.map((n) => (
          <label
            key={n}
            className={
              compact && ["address", "landmark"].includes(n)
                ? "col-span-full"
                : n === "message"
                  ? "md:col-span-2"
                  : ""
            }
          >
            {compact && n === "house" ? "House / flat no." : fields[n]}
            {n === "otp" ? (
              <Controller
                control={control}
                name={n}
                render={({ field, fieldState }) => (
                  <OTPInput
                    {...field}
                    value={String(field.value ?? "")}
                    aria-label="Verification code"
                    aria-invalid={fieldState.invalid}
                    autoFocus
                    maxLength={6}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern={REGEXP_ONLY_DIGITS}
                    containerClassName="w-full max-w-sm"
                    onPasteCapture={(event) => {
                      const digits = event.clipboardData
                        .getData("text/plain")
                        .replace(/\D/g, "");
                      if (digits.length === 6) event.currentTarget.select();
                      else if (!digits.length || digits.length > 6) {
                        event.preventDefault();
                        event.stopPropagation();
                      }
                    }}
                    pasteTransformer={(text) => text.replace(/\D/g, "")}
                    render={({ slots }) => (
                      <span
                        aria-hidden="true"
                        className="grid w-full grid-cols-6 gap-1.5 sm:gap-2"
                      >
                        {slots.map((slot, index) => (
                          <span
                            key={index}
                            data-otp-slot=""
                            className={
                              "relative grid h-12 sm:h-14 place-items-center rounded-lg border bg-white text-xl font-semibold tabular-nums transition-colors " +
                              (fieldState.invalid
                                ? "border-red-600 "
                                : slot.isActive
                                  ? "border-slate-800 "
                                  : slot.char
                                    ? "border-slate-400 "
                                    : "border-slate-200 ") +
                              (slot.isActive ? "ring-2 ring-slate-200" : "")
                            }
                          >
                            {slot.char}
                            {slot.hasFakeCaret && (
                              <span className="absolute h-5 w-px bg-current motion-safe:animate-pulse" />
                            )}
                          </span>
                        ))}
                      </span>
                    )}
                  />
                )}
              />
            ) : n === "message" ? (
              <textarea rows={4} {...register(n)} />
            ) : (
              <input
                type={n === "password" || n === "email" ? n : "text"}
                readOnly={n === "country"}
                inputMode={
                  ["pincode", "mobile"].includes(n) ? "numeric" : undefined
                }
                autoComplete={
                  n === "password"
                    ? "current-password"
                    : n === "email"
                      ? "email"
                      : compact
                        ? autofill[n] || "off"
                        : "off"
                }
                aria-label={n === "pincode" ? fields.pincode : undefined}
                maxLength={
                  n === "pincode" ? 6 : n === "mobile" ? 10 : undefined
                }
                {...register(
                  n,
                  n === "pincode"
                    ? { onChange: (e) => lookupPin(e.target.value) }
                    : undefined,
                )}
              />
            )}{" "}
            {n === "pincode" && pinHint && (
              <span role="status" className="text-xs text-slate-600">
                {pinHint}
              </span>
            )}
            {errors[n] && (
              <span className="text-red-700">{String(errors[n]?.message)}</span>
            )}
          </label>
        ))}
      </div>
      <Button
        className={compact ? "sticky bottom-0 z-10 w-full min-h-12" : undefined}
        disabled={isSubmitting || disabled}
      >
        {isSubmitting ? "Please wait…" : label}
      </Button>
    </form>
  );
}
