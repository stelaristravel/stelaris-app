"use client";
// A1 · Welcome / Sign in — PROTOTYPE_SPEC §7-A. Email · password (show/hide) · Remember me ·
// [Sign in] → Home · (Forgot password?) → A3 · Google → Home or Onboarding · (Create an account) → A2.
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { safeNext } from "@/lib/accessRoutes";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { DEMO_PASSWORD, GONZALO } from "@/mocks/people";
import { useBrandName } from "@/store/brand";
import { leaveDemo, useWorld } from "@/store/world";
import { SignInForm } from "../forms/SignInForm";
import { useGo } from "../hooks/useGo";
import { authService } from "../service/auth";
import { AuthHeading, AuthLayout } from "./AuthLayout";
import { CheckEmail } from "./CheckEmail";
import { SocialButtons } from "./SocialButtons";

export function SignIn({ welcome = false }: { welcome?: boolean }) {
  const brandName = useBrandName();
  const router = useRouter();
  const params = useSearchParams();
  const go = useGo();
  const demo = useWorld((s) => s.demo);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const next = safeNext(params.get("next"));

  if (unconfirmed) {
    return (
      <AuthLayout>
        <CheckEmail email={unconfirmed} sent={false} onChangeEmail={() => setUnconfirmed(null)} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthHeading
        title={welcome ? `Welcome to ${brandName}` : "Sign in"}
        body={welcome ? "Your trips, bookings and documents in one place." : "Good to see you again."}
      />

      {params.get("password") === "updated" && (
        <Banner tone="success" role="status" className="mb-5">Your new password is saved. Sign in with it.</Banner>
      )}
      {params.get("error") === "google" && (
        <Banner tone="danger" role="alert" className="mb-5">We couldn&rsquo;t sign you in with Google. Try again, or use your email.</Banner>
      )}

      <SignInForm onDone={() => go(next)} onUnconfirmed={setUnconfirmed} />

      {/* Temporary skip button for testing without credentials */}
      {demo && (
        <Button
          variant="secondary"
          block
          className="mt-3"
          onClick={() => {
            authService.skipSignIn();
            router.push("/");
          }}
        >
          Skip
        </Button>
      )}

      <SocialButtons mode="sign-in" next={next} />

      <p className="mt-7 text-center text-sm text-ink-2">
        New to {brandName}?{" "}
        <Link href="/sign-up" className="font-semibold text-olive-600 hover:underline">
          Create an account
        </Link>
      </p>

      {demo && (
        <div className="mt-8 rounded-md bg-sunken px-4 py-3 text-sm text-ink-2">
          <p>This is a demo, without real accounts. Use Skip to go straight in.</p>
          <p className="mt-1.5">An account you create here only works in this browser, until the demo data is reset. Google isn&rsquo;t connected: it opens a sample traveler.</p>
          <p className="mt-1.5 text-ink-3">
            Demo account: <span className="font-mono text-ink-2">{GONZALO.email}</span> · <span className="font-mono text-ink-2">{DEMO_PASSWORD}</span>
          </p>
          {isSupabaseConfigured && (
            <Button variant="ghost" size="sm" className="mt-1 -ml-3.5" onClick={leaveDemo}>
              Leave the demo
            </Button>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
