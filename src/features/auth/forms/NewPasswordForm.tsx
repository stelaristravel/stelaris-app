"use client";
import { useWatch } from "react-hook-form";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { Input } from "@/components/Field";
import { ServiceError } from "@/services/core";
import { PasswordStrength } from "../components/PasswordStrength";
import { useAuthForm } from "../hooks/useAuthForm";
import { strength } from "../lib/password";
import { newPasswordSchema } from "../schemas/auth";
import { authService } from "../service/auth";

export function NewPasswordForm({ onDone, onExpired }: { onDone: () => Promise<void>; onExpired: () => Promise<void> }) {
  const { form, field, submit, pending, serverError } = useAuthForm(newPasswordSchema, { password: "", confirm: "" });
  const pw = strength(useWatch({ control: form.control, name: "password" }));

  const onSubmit = submit(
    async ({ password }) => {
      await authService.setNewPassword(password);
      await onDone();
    },
    (e) => {
      if (!(e instanceof ServiceError)) return false;
      if (e.code === "expired") {
        void onExpired();
        return true;
      }
      if (e.code !== "invalid") return false;
      form.setError("password", { message: e.message }, { shouldFocus: true });
      return true;
    },
  );

  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <div>
        <Input label="New password" type="password" autoComplete="new-password" helper={pw.label} {...field("password")} />
        <PasswordStrength score={pw.score} />
      </div>
      <Input label="Confirm new password" type="password" autoComplete="new-password" {...field("confirm")} />
      {serverError && <Banner tone="danger" role="alert">{serverError}</Banner>}
      <Button type="submit" block loading={pending}>Save new password</Button>
    </form>
  );
}
