"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { Checkbox, Input } from "@/components/Field";
import { GONZALO } from "@/mocks/people";
import { useReviewState } from "@/screens/_shared/hooks";
import { MESSAGES, ServiceError } from "@/services/core";
import { useAuthForm } from "../hooks/useAuthForm";
import { signInSchema } from "../schemas/auth";
import { authService } from "../service/auth";

export function SignInForm({ onDone, onUnconfirmed }: { onDone: () => Promise<void>; onUnconfirmed: (email: string) => void }) {
  const forcedWrong = useReviewState() === "wrong-password";
  const { form, field, submit, pending, serverError } = useAuthForm(signInSchema, {
    email: forcedWrong ? GONZALO.email : "",
    password: forcedWrong ? "stelaris-demo1" : "",
    remember: true,
  });
  const { setError } = form;

  useEffect(() => {
    if (forcedWrong) setError("password", { message: MESSAGES.auth });
  }, [forcedWrong, setError]);

  const onSubmit = submit(
    async (values) => {
      await authService.signIn(values);
      await onDone();
    },
    (e) => {
      if (!(e instanceof ServiceError)) return false;
      if (e.code === "unconfirmed") {
        onUnconfirmed(form.getValues("email").trim());
        return true;
      }
      // Wrong password shows inline under the password field (§7-A); other failures above the button.
      if (e.code !== "auth") return false;
      setError("password", { message: e.message }, { shouldFocus: true });
      return true;
    },
  );

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <Input label="Email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" {...field("email")} />
      <div>
        <Input label="Password" type="password" autoComplete="current-password" {...field("password")} />
        <div className="mt-1 flex items-center justify-between gap-3">
          <Checkbox label="Remember me" {...form.register("remember")} />
          <Link href="/forgot-password" className="rounded-sm py-2 text-sm font-medium text-olive-600 hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>

      {serverError && <Banner tone="danger" role="alert">{serverError}</Banner>}

      <Button type="submit" block loading={pending}>
        Sign in
      </Button>
    </form>
  );
}
