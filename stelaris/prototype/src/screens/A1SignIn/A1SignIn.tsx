"use client";
// A1 · Welcome / Sign in — PROTOTYPE_SPEC §7-A. Email · password (show/hide) · Remember me ·
// [Sign in] → Home · (Forgot password?) → A3 · social → Home or Onboarding · (Create an account) → A2.
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { Checkbox, Input } from "@/components/Field";
import { Banner } from "@/components/Feedback";
import { authService } from "@/services/auth";
import { MESSAGES } from "@/services/core";
import { useAction } from "@/services/useQuery";
import { useDb } from "@/store/db";
import { DEMO_PASSWORD, GONZALO } from "@/mocks/people";
import { AuthHeading, AuthLayout, OrDivider } from "../_shared/AuthLayout";
import { SocialButtons } from "../_shared/SocialButtons";
import { useReviewState } from "../_shared/hooks";
import { useBrandName } from "@/store/brand";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function A1SignIn({ welcome = false }: { welcome?: boolean }) {
  const brandName = useBrandName();
  const router = useRouter();
  const review = useReviewState();
  const forcedWrong = review === "wrong-password";
  const [email, setEmail] = useState(forcedWrong ? GONZALO.email : "");
  const [password, setPassword] = useState(forcedWrong ? "rovai-demo1" : "");
  const [remember, setRemember] = useState(true);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(forcedWrong ? MESSAGES.auth : null);
  const signIn = useAction(authService.signIn);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const validateEmail = (v: string) => (!v.trim() ? "Enter your email." : !EMAIL_RE.test(v.trim()) ? "Enter a full email address, like name@example.com." : null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    const pErr = password ? null : "Enter your password.";
    setEmailError(eErr);
    setPasswordError(pErr);
    if (eErr) return emailRef.current?.focus();
    if (pErr) return passwordRef.current?.focus();
    const uid = await signIn.run(email, password);
    if (uid) router.push(useDb.getState().onboardingPending ? "/onboarding/1" : "/");
    else passwordRef.current?.focus();
  };

  // Wrong password shows inline under the password field (§7-A); other failures (offline, forced) above the button.
  const authFailed = signIn.error === MESSAGES.auth;
  const shownPasswordError = passwordError ?? (authFailed ? MESSAGES.auth : null);
  const otherError = signIn.error && !authFailed ? signIn.error : null;

  return (
    <AuthLayout>
      <AuthHeading
        title={welcome ? `Welcome to ${brandName}` : "Sign in"}
        body={welcome ? "Your trips, bookings and documents in one place." : "Good to see you again."}
      />

      <form noValidate onSubmit={submit} className="space-y-4">
        <Input
          ref={emailRef}
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          error={emailError}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(null);
            signIn.clearError();
          }}
          onBlur={() => email && setEmailError(validateEmail(email))}
        />
        <div>
          <Input
            ref={passwordRef}
            label="Password"
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            error={shownPasswordError}
            onChange={(e) => {
              setPassword(e.target.value);
              setPasswordError(null);
              signIn.clearError();
            }}
          />
          <div className="mt-1 flex items-center justify-between gap-3">
            <Checkbox label="Remember me" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <Link href="/forgot-password" className="rounded-sm py-2 text-sm font-medium text-olive-600 hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>

        {otherError && <Banner tone="danger" role="alert">{otherError}</Banner>}

        <Button type="submit" block loading={signIn.pending}>
          Sign in
        </Button>
      </form>

      {/* Temporary skip button for testing without credentials */}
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

      <OrDivider />
      <SocialButtons mode="sign-in" />

      <p className="mt-7 text-center text-sm text-ink-2">
        New to {brandName}?{" "}
        <Link href="/sign-up" className="font-semibold text-olive-600 hover:underline">
          Create an account
        </Link>
      </p>

      <div className="mt-8 rounded-md bg-sunken px-4 py-3 text-sm text-ink-2">
        <p>This is a demo, without real accounts. Use Skip to go straight in.</p>
        <p className="mt-1.5">An account you create here only works in this browser, until the demo data is reset. Google, Apple and Facebook aren&rsquo;t connected: they open a sample traveler.</p>
        <p className="mt-1.5 text-ink-3">
          Demo account: <span className="font-mono text-ink-2">{GONZALO.email}</span> · <span className="font-mono text-ink-2">{DEMO_PASSWORD}</span>
        </p>
      </div>
    </AuthLayout>
  );
}
