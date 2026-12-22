"use client";

import { Button } from "@ui-sdk/react/button";
import { Field, FieldError, FieldLabel } from "@ui-sdk/react/field";
import { Input, InputGroup } from "@ui-sdk/react/input";
import { MagicLinkRequestInputSchema } from "@uideck/shared/identity";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  buildAuthCallbackUrl,
  formatCooldown,
  RESEND_COOLDOWN_SECONDS,
} from "./auth-helpers";

type AuthStep = "credentials" | "check-email";

export interface LoginSplitScreenProps {
  initialEmail?: string;
  nextPath?: string;
  initialError?: string | null;
}

function DeckEmblem() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="16" height="11" rx="2.5" />
      <path d="M7 19h10" />
      <path d="M5.5 16.5h13" />
    </svg>
  );
}

function MailCheckIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--accent)"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      <path d="m16 19 2 2 4-4" />
    </svg>
  );
}

function GoogleGlyph() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function ArrowLeftGlyph() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

function MailGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--ink-secondary)"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

export function LoginSplitScreen({
  initialEmail = "",
  nextPath = "/vault",
  initialError = null,
}: LoginSplitScreenProps) {
  const [step, setStep] = useState<AuthStep>("credentials");
  const [email, setEmail] = useState(initialEmail);
  const [sentEmail, setSentEmail] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [isSendingLink, setIsSendingLink] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const emailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("email")) {
      url.searchParams.delete("email");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  function getRedirectUrl(): string {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
    return buildAuthCallbackUrl(origin, nextPath);
  }

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getRedirectUrl(),
      },
    });
    if (error) {
      setErrorMessage(error.message);
    }
  }

  async function sendMagicLink(targetEmail: string): Promise<boolean> {
    const parsed = MagicLinkRequestInputSchema.safeParse({
      email: targetEmail.trim(),
    });
    if (!parsed.success) {
      setErrorMessage("Enter a valid email address.");
      return false;
    }

    setIsSendingLink(true);
    setErrorMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: parsed.data.email,
        options: {
          emailRedirectTo: getRedirectUrl(),
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return false;
      }

      setSentEmail(parsed.data.email);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStep("check-email");
      return true;
    } catch {
      setErrorMessage("Unable to send magic link right now. Please try again.");
      return false;
    } finally {
      setIsSendingLink(false);
    }
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSendingLink) return;
    await sendMagicLink(email);
  }

  async function handleResend() {
    if (cooldown > 0 || isSendingLink) return;
    await sendMagicLink(sentEmail || email);
  }

  function handleBackToCredentials() {
    setErrorMessage(null);
    setStep("credentials");
    window.requestAnimationFrame(() => {
      emailInputRef.current?.focus();
    });
  }

  return (
    <main className="min-h-dvh w-full bg-surface dark:bg-[#0C0C0E] p-4 flex gap-4">
      <section className="flex-1 min-h-[calc(100dvh-32px)] bg-canvas border border-hairline rounded-panel flex flex-col justify-between px-5 py-6 sm:px-9 sm:py-7">
        <div className="flex items-center justify-between">
          {step === "credentials" ? (
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-control"
            >
              <ArrowLeftGlyph />
              <span>Home</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleBackToCredentials}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-control cursor-pointer"
            >
              <ArrowLeftGlyph />
              <span>Back</span>
            </button>
          )}
        </div>

        <div
          key={step}
          className="w-full max-w-[360px] mx-auto flex flex-col items-center animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none"
        >
          {step === "credentials" ? (
            <>
              <div className="w-11 h-11 rounded-[12px] bg-surface border border-hairline-strong flex items-center justify-center mb-6 text-ink">
                <DeckEmblem />
              </div>

              <h1 className="text-[26px] font-semibold tracking-[-0.03em] leading-[1.2] text-ink mb-2 text-center">
                Welcome to UIDeck
              </h1>
              <p className="text-[14px] text-ink-secondary leading-[1.5] text-center mb-7">
                Sign in or create an account to open your vault.
              </p>

              <div className="w-full flex flex-col gap-2.5">
                <Button
                  onClick={handleGoogleSignIn}
                  pendingAnnouncement="Redirecting to Google"
                  className="h-11 w-full px-4 rounded-[10px] bg-surface border border-hairline-strong text-ink flex items-center justify-center gap-2.5 text-[14px] font-medium transition-colors hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent data-pending:opacity-70 cursor-pointer"
                >
                  <GoogleGlyph />
                  <span>Continue with Google</span>
                </Button>
              </div>

              <div className="w-full flex items-center gap-3.5 my-5" aria-hidden="true">
                <div className="flex-1 h-px bg-hairline" />
                <span className="text-[12px] text-ink-secondary tracking-[0.04em]">
                  OR
                </span>
                <div className="flex-1 h-px bg-hairline" />
              </div>

              <form
                onSubmit={handleEmailSubmit}
                noValidate
                className="w-full flex flex-col gap-2.5"
              >
                <Field
                  name="email"
                  invalid={errorMessage ? true : undefined}
                  className="w-full flex flex-col gap-1.5"
                >
                  <FieldLabel className="sr-only">Email address</FieldLabel>
                  <InputGroup className="h-11 w-full px-3.5 rounded-[10px] bg-tint border border-hairline flex items-center gap-2.5 transition-colors focus-within:border-hairline-strong data-invalid:border-destructive">
                    <MailGlyph />
                    <Input
                      ref={emailInputRef}
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      placeholder="Enter your email"
                      value={email}
                      onValueChange={(value) => {
                        setEmail(value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="h-full w-full bg-transparent border-0 p-0 text-[14px] text-ink placeholder:text-ink-secondary focus:outline-none"
                    />
                  </InputGroup>
                  <FieldError
                    match="valueMissing"
                    className="text-[13px] text-destructive"
                  >
                    Enter your email address.
                  </FieldError>
                  <FieldError
                    match="typeMismatch"
                    className="text-[13px] text-destructive"
                  >
                    Enter a valid email address.
                  </FieldError>
                  {errorMessage ? (
                    <FieldError match className="text-[13px] text-destructive">
                      {errorMessage}
                    </FieldError>
                  ) : null}
                </Field>

                <Button
                  type="submit"
                  disabled={isSendingLink}
                  focusableWhenDisabled
                  className="h-11 w-full px-4 rounded-[10px] bg-tint border border-hairline text-ink flex items-center justify-center gap-2 text-[14px] font-medium transition-colors hover:bg-surface hover:border-hairline-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent data-disabled:opacity-60 cursor-pointer"
                >
                  <span>{isSendingLink ? "Sending link…" : "Send magic link"}</span>
                </Button>
              </form>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-[14px] bg-surface border border-hairline-strong flex items-center justify-center mb-6">
                <MailCheckIcon />
              </div>

              <h1 className="text-[26px] font-semibold tracking-[-0.03em] leading-[1.2] text-ink mb-2.5 text-center">
                Check your email
              </h1>
              <p className="text-[14px] text-ink-secondary leading-[1.55] text-center mb-7">
                We sent a one-click sign-in link to
                <br />
                <span className="text-ink font-medium">{sentEmail}</span>
              </p>

              <div className="w-full flex flex-col gap-2.5">
                <Button
                  onClick={handleResend}
                  disabled={cooldown > 0 || isSendingLink}
                  focusableWhenDisabled
                  pendingAnnouncement="Resending magic link"
                  className="h-11 w-full px-4 rounded-[10px] bg-surface border border-hairline text-ink flex items-center justify-center gap-1.5 text-[14px] font-medium tabular-nums transition-colors hover:bg-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent data-disabled:text-ink-secondary data-disabled:hover:bg-surface cursor-pointer data-disabled:cursor-default"
                >
                  <span>
                    {cooldown > 0
                      ? `Resend link in ${formatCooldown(cooldown)}`
                      : isSendingLink
                        ? "Sending link…"
                        : "Resend link"}
                  </span>
                </Button>
                {errorMessage ? (
                  <p role="alert" className="text-[13px] text-destructive text-center">
                    {errorMessage}
                  </p>
                ) : null}
              </div>

              <div className="mt-6 text-[13px] text-ink-secondary text-center">
                Wrong address?{" "}
                <button
                  type="button"
                  onClick={handleBackToCredentials}
                  className="text-ink font-medium ml-1 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-control cursor-pointer"
                >
                  Use a different email
                </button>
              </div>
            </>
          )}
        </div>

        <p className="text-center text-[12px] text-ink-secondary leading-[1.5]">
          {step === "credentials" ? (
            <>
              By continuing, you agree to UIDeck’s{" "}
              <Link
                href="#"
                className="text-ink transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-control"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="#"
                className="text-ink transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-control"
              >
                Privacy Policy
              </Link>
              .
            </>
          ) : (
            "Link expires in 10 minutes. Didn’t see it? Check your spam folder."
          )}
        </p>
      </section>

      <aside
        aria-label="Sunlit studio photograph"
        className="hidden lg:block flex-1 min-h-[calc(100dvh-32px)] rounded-panel border border-hairline overflow-hidden relative bg-[#1A1714]"
      >
        <Image
          src="/images/sunlit-studio-still.avif"
          alt="Sunlit studio table with books and olive branch"
          fill
          priority
          sizes="50vw"
          className="object-cover object-[center_46%]"
        />
      </aside>
    </main>
  );
}
