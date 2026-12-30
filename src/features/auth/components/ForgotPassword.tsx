"use client";
// A3 · Forgot password — PROTOTYPE_SPEC §7-A. Email → [Send reset link] → "Check your inbox".
import { useState } from "react";
import { Button, ButtonLink } from "@/components/Button";
import { useReviewState } from "@/screens/_shared/hooks";
import { EmailForm } from "../forms/EmailForm";
import { authService } from "../service/auth";
import { AuthHeading, AuthLayout } from "./AuthLayout";
import { BackToSignIn } from "./BackToSignIn";
import { LinkProblem } from "./LinkProblem";
import { MailAddress, MailSent } from "./MailSent";

export function ForgotPassword() {
  const review = useReviewState();
  const [sentTo, setSentTo] = useState<string | null>(review === "sent" ? "gonzalo@example.com" : null);

  return (
    <AuthLayout>
      {sentTo ? (
        <MailSent body={<>If <MailAddress>{sentTo}</MailAddress> has an account, we sent it a link. It expires in 1 hour.</>}>
          <ButtonLink href="/sign-in" block>Back to sign in</ButtonLink>
          <Button variant="ghost" block className="mt-2" onClick={() => setSentTo(null)}>
            Use a different email
          </Button>
        </MailSent>
      ) : (
        <>
          <LinkProblem hint="Enter your email to get a new one." />
          <AuthHeading title="Reset your password" body="Enter your email and we'll send you a link to set a new one." />
          <EmailForm label="Send reset link" send={authService.sendResetLink} onSent={setSentTo} />
          <BackToSignIn />
        </>
      )}
    </AuthLayout>
  );
}
