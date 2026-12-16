"use client";
// A2 · Create account — PROTOTYPE_SPEC §7-A. First name, last name, email, password (with strength hint),
// consent → [Create account] → A4 · social → A4 · (I already have an account) → A1.
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { Checkbox, Input } from "@/components/Field";
import { Banner } from "@/components/Feedback";
import { cn } from "@/lib/cn";
import { authService } from "@/services/auth";
import { useAction } from "@/services/useQuery";
import { AuthHeading, AuthLayout, OrDivider } from "../_shared/AuthLayout";
import { SocialButtons } from "../_shared/SocialButtons";
import { useReviewState } from "../_shared/hooks";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Field = "firstName" | "lastName" | "email" | "password" | "consent";
const ORDER: Field[] = ["firstName", "lastName", "email", "password", "consent"];

/** Three-step strength hint: text + bars, never color alone (BRAND §12). */
function strength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (!pw) return { score: 0, label: "Use at least 8 characters." };
  if (pw.length < 8) return { score: 1, label: "Weak · Use at least 8 characters." };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (pw.length >= 12 && kinds >= 3) return { score: 3, label: "Strong" };
  return { score: 2, label: "Good · A longer mix of letters, numbers and symbols is stronger." };
}

function validate(values: Record<Exclude<Field, "consent">, string>, consent: boolean): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (!values.firstName.trim()) e.firstName = "Enter your first name.";
  if (!values.lastName.trim()) e.lastName = "Enter your last name.";
  if (!values.email.trim()) e.email = "Enter your email.";
  else if (!EMAIL_RE.test(values.email.trim())) e.email = "Enter a full email address, like name@example.com.";
  if (values.password.length < 8) e.password = "Use at least 8 characters.";
  if (!consent) e.consent = "Agree to the Terms and Privacy Policy to continue.";
  return e;
}

export function A2SignUp() {
  const router = useRouter();
  const review = useReviewState();
  const [values, setValues] = useState({ firstName: "", lastName: "", email: review === "errors" ? "jordan@" : "", password: review === "errors" ? "short" : "" });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>(() => (review === "errors" ? validate({ firstName: "", lastName: "", email: "jordan@", password: "short" }, false) : {}));
  const signUp = useAction(authService.signUp);
  const refs = useRef<Partial<Record<Field, HTMLInputElement | null>>>({});
  const pw = strength(values.password);

  const set = (k: Exclude<Field, "consent">) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
    signUp.clearError();
  };
  const blur = (k: Exclude<Field, "consent">) => () => {
    if (!values[k]) return;
    setErrors((x) => ({ ...x, [k]: validate(values, true)[k] }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = validate(values, consent);
    setErrors(next);
    const first = ORDER.find((k) => next[k]);
    if (first) return refs.current[first]?.focus();
    const uid = await signUp.run(values);
    if (uid) router.push("/onboarding/1");
  };

  const duplicate = signUp.error?.startsWith("An account with this email");

  return (
    <AuthLayout>
      <AuthHeading title="Create your account" body="Free to start. Plan your first trip in a few minutes." />

      <form noValidate onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input ref={(el) => { refs.current.firstName = el; }} label="First name" autoComplete="given-name" value={values.firstName} onChange={set("firstName")} onBlur={blur("firstName")} error={errors.firstName} />
          <Input ref={(el) => { refs.current.lastName = el; }} label="Last name" autoComplete="family-name" value={values.lastName} onChange={set("lastName")} onBlur={blur("lastName")} error={errors.lastName} />
        </div>
        <Input
          ref={(el) => { refs.current.email = el; }}
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={set("email")}
          onBlur={blur("email")}
          error={errors.email ?? (duplicate ? signUp.error : null)}
        />
        <div>
          <Input
            ref={(el) => { refs.current.password = el; }}
            label="Password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={set("password")}
            onBlur={blur("password")}
            error={errors.password}
            helper={pw.label}
          />
          <div aria-hidden className="mt-2 grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((n) => (
              <span key={n} className={cn("h-1 rounded-full transition-colors duration-base", pw.score >= n ? "bg-olive-600" : "bg-sunken")} />
            ))}
          </div>
        </div>

        <div>
          <Checkbox
            ref={(el) => { refs.current.consent = el; }}
            checked={consent}
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent ? "consent-error" : undefined}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (errors.consent) setErrors((x) => ({ ...x, consent: undefined }));
            }}
            label={
              <>
                I agree to the{" "}
                <Link href="/legal/terms" className="font-medium text-olive-600 underline underline-offset-2">Terms</Link> and{" "}
                <Link href="/legal/privacy" className="font-medium text-olive-600 underline underline-offset-2">Privacy Policy</Link>
              </>
            }
          />
          {errors.consent && <p id="consent-error" className="text-sm text-danger">{errors.consent}</p>}
        </div>

        {signUp.error && !duplicate && <Banner tone="danger" role="alert">{signUp.error}</Banner>}

        <Button type="submit" block loading={signUp.pending}>
          Create account
        </Button>
      </form>

      <OrDivider />
      <SocialButtons mode="sign-up" />

      <p className="mt-7 text-center text-sm text-ink-2">
        <Link href="/sign-in" className="font-semibold text-olive-600 hover:underline">
          I already have an account
        </Link>
      </p>
    </AuthLayout>
  );
}
