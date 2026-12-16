"use client";
// A3 · Forgot password — PROTOTYPE_SPEC §7-A. Email → [Send reset link] → “Check your inbox. We sent a link to {email}.”
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Button, ButtonLink } from "@/components/Button";
import { Input } from "@/components/Field";
import { Banner } from "@/components/Feedback";
import { authService } from "@/services/auth";
import { useAction } from "@/services/useQuery";
import { AuthHeading, AuthLayout } from "../_shared/AuthLayout";
import { useReviewState } from "../_shared/hooks";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function A3ForgotPassword() {
  const review = useReviewState();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(review === "sent" ? "gonzalo@example.com" : null);
  const send = useAction(authService.sendResetLink);
  const ref = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = !email.trim() ? "Enter the email you signed up with." : !EMAIL_RE.test(email.trim()) ? "Enter a full email address, like name@example.com." : null;
    setError(err);
    if (err) return ref.current?.focus();
    const to = await send.run(email);
    if (to) setSentTo(to);
  };

  return (
    <AuthLayout>
      {sentTo ? (
        <div className="text-center lg:text-left" role="status">
          <span className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full bg-olive-50 text-olive-600 lg:mx-0">
            <MailCheck aria-hidden className="size-6" strokeWidth={1.5} />
          </span>
          <AuthHeading
            title="Check your inbox"
            body={
              <>
                We sent a link to <span className="font-semibold break-all text-ink">{sentTo}</span>. It expires in 1 hour.
              </>
            }
          />
          <ButtonLink href="/sign-in" block>Back to sign in</ButtonLink>
          <Button variant="ghost" block className="mt-2" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </div>
      ) : (
        <>
          <AuthHeading title="Reset your password" body="Enter your email and we'll send you a link to set a new one." />
          <form noValidate onSubmit={submit} className="space-y-4">
            <Input
              ref={ref}
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              error={error}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
                send.clearError();
              }}
            />
            {send.error && <Banner tone="danger" role="alert">{send.error}</Banner>}
            <Button type="submit" block loading={send.pending}>Send reset link</Button>
          </form>
          <Link href="/sign-in" className="mt-6 flex items-center justify-center gap-1.5 rounded-sm py-2 text-sm font-semibold text-olive-600 hover:underline">
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
            Back to sign in
          </Link>
        </>
      )}
    </AuthLayout>
  );
}
