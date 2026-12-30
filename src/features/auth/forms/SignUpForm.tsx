"use client";
import { useEffect } from "react";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { Input } from "@/components/Field";
import { useReviewState } from "@/screens/_shared/hooks";
import { ServiceError } from "@/services/core";
import { PasswordStrength } from "../components/PasswordStrength";
import { TermsCheckbox } from "../components/TermsCheckbox";
import { useAuthForm } from "../hooks/useAuthForm";
import { strength } from "../lib/password";
import { signUpSchema } from "../schemas/auth";
import { authService } from "../service/auth";

export function SignUpForm({ onSignedIn, onCheckEmail }: { onSignedIn: () => Promise<void>; onCheckEmail: (email: string) => void }) {
  const forcedErrors = useReviewState() === "errors";
  const { form, field, submit, pending, serverError } = useAuthForm(signUpSchema, {
    firstName: "",
    lastName: "",
    email: forcedErrors ? "jordan@" : "",
    password: forcedErrors ? "short" : "",
    consent: false,
  });
  const pw = strength(useWatch({ control: form.control, name: "password" }));

  const { trigger } = form;
  useEffect(() => {
    if (forcedErrors) void trigger();
  }, [forcedErrors, trigger]);

  const onSubmit = submit(
    async (values) => {
      if ((await authService.signUp(values)) === "signed-in") await onSignedIn();
      else onCheckEmail(values.email);
    },
    (e) => {
      // Demo only: real accounts never say that an email is taken.
      if (!(e instanceof ServiceError) || !e.message.startsWith("An account with this email")) return false;
      form.setError("email", { message: e.message }, { shouldFocus: true });
      return true;
    },
  );

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="First name" autoComplete="given-name" {...field("firstName")} />
        <Input label="Last name" autoComplete="family-name" {...field("lastName")} />
      </div>
      <Input label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...field("email")} />
      <div>
        <Input label="Password" type="password" autoComplete="new-password" helper={pw.label} {...field("password")} />
        <PasswordStrength score={pw.score} />
      </div>
      <TermsCheckbox {...field("consent")} />

      {serverError && <Banner tone="danger" role="alert">{serverError}</Banner>}

      <Button type="submit" block loading={pending}>
        Create account
      </Button>
    </form>
  );
}
