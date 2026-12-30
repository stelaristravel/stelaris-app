"use client";
// A5 · Confirm email. Where a confirmation link that no longer works ends up: ask for another one.
import { useState } from "react";
import { EmailForm } from "../forms/EmailForm";
import { authService } from "../service/auth";
import { AuthHeading, AuthLayout } from "./AuthLayout";
import { BackToSignIn } from "./BackToSignIn";
import { CheckEmail } from "./CheckEmail";
import { LinkProblem } from "./LinkProblem";

export function ConfirmEmail() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <AuthLayout>
      {sentTo ? (
        <CheckEmail email={sentTo} sent onChangeEmail={() => setSentTo(null)} />
      ) : (
        <>
          <LinkProblem hint="If you already confirmed your email, just sign in." />
          <AuthHeading title="Confirm your email" body="Enter the email you signed up with and we'll send you a new link." />
          <EmailForm label="Send a new link" send={authService.resendConfirmation} onSent={setSentTo} />
          <BackToSignIn />
        </>
      )}
    </AuthLayout>
  );
}
