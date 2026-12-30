"use client";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { Input } from "@/components/Field";
import { useAuthForm } from "../hooks/useAuthForm";
import { emailSchema } from "../schemas/auth";

/** One email field that asks for a link: to reset the password, or to confirm the account. */
export function EmailForm({ label, send, onSent }: { label: string; send: (email: string) => Promise<void>; onSent: (email: string) => void }) {
  const { field, submit, pending, serverError } = useAuthForm(emailSchema, { email: "" });
  const onSubmit = submit(async ({ email }) => {
    await send(email);
    onSent(email);
  });
  return (
    <form noValidate onSubmit={onSubmit} className="space-y-4">
      <Input label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...field("email")} />
      {serverError && <Banner tone="danger" role="alert">{serverError}</Banner>}
      <Button type="submit" block loading={pending}>{label}</Button>
    </form>
  );
}
