"use client";
// A2 · Create account — PROTOTYPE_SPEC §7-A. First name, last name, email, password (with strength hint),
// consent → [Create account] → check your inbox → A4 · Google → A4 · (I already have an account) → A1.
import Link from "next/link";
import { useState } from "react";
import { useReviewState } from "@/screens/_shared/hooks";
import { SignUpForm } from "../forms/SignUpForm";
import { useGo } from "../hooks/useGo";
import { AuthHeading, AuthLayout } from "./AuthLayout";
import { CheckEmail } from "./CheckEmail";
import { SocialButtons } from "./SocialButtons";

export function SignUp() {
  const go = useGo();
  const review = useReviewState();
  const [sentTo, setSentTo] = useState<string | null>(review === "check-email" ? "jordan@example.com" : null);

  if (sentTo) {
    return (
      <AuthLayout>
        <CheckEmail email={sentTo} sent onChangeEmail={() => setSentTo(null)} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthHeading title="Create your account" body="Free to start. Plan your first trip in a few minutes." />
      <SignUpForm onSignedIn={() => go("/onboarding/1")} onCheckEmail={setSentTo} />
      <SocialButtons mode="sign-up" next="/" />
      <p className="mt-7 text-center text-sm text-ink-2">
        <Link href="/sign-in" className="font-semibold text-olive-600 hover:underline">
          I already have an account
        </Link>
      </p>
    </AuthLayout>
  );
}
