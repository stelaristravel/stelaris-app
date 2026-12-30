"use client";
// A6 · New password. Opens from the reset email, already signed in by its link.
import { NewPasswordForm } from "../forms/NewPasswordForm";
import { useGo } from "../hooks/useGo";
import { AuthHeading, AuthLayout } from "./AuthLayout";

export function NewPassword() {
  const go = useGo();
  return (
    <AuthLayout>
      <AuthHeading title="Set a new password" body="You'll sign in with it from now on, on all your devices." />
      <NewPasswordForm onDone={() => go("/sign-in?password=updated")} onExpired={() => go("/forgot-password?link=expired")} />
    </AuthLayout>
  );
}
