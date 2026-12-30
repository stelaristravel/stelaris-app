"use client";
// After creating an account, or signing in before confirming it. It reads the same whether or not the email already
// had an account, so nobody can find out who is registered.
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { useAction } from "@/services/useQuery";
import { useCooldown } from "../hooks/useCooldown";
import { authService } from "../service/auth";
import { MailAddress, MailSent } from "./MailSent";

/** `sent`: a link just went out, so the wait to ask for another one has started. */
export function CheckEmail({ email, sent, onChangeEmail }: { email: string; sent: boolean; onChangeEmail: () => void }) {
  const [wait, startWait] = useCooldown(60, sent);
  const [again, setAgain] = useState(false);
  const resend = useAction(async () => {
    await authService.resendConfirmation(email);
    setAgain(true);
    startWait();
  });

  return (
    <MailSent
      title={sent ? "Check your inbox" : "Confirm your email first"}
      body={
        sent ? (
          <>We sent a link to <MailAddress>{email}</MailAddress>. Open it to finish creating your account. It expires in 1 hour.</>
        ) : (
          <>Open the link we sent to <MailAddress>{email}</MailAddress> when you signed up. If it expired, ask for a new one.</>
        )
      }
    >
      {again && <Banner tone="success" role="status" className="mb-4 text-left">We sent a new link. Only the latest one works.</Banner>}
      {resend.error && <Banner tone="danger" role="alert" className="mb-4 text-left">{resend.error}</Banner>}
      <Button block variant={sent || again ? "secondary" : "primary"} loading={resend.pending} disabled={wait > 0} onClick={() => resend.run()}>
        {wait > 0 ? `Send a new link in ${wait}s` : "Send a new link"}
      </Button>
      <Button variant="ghost" block className="mt-2" onClick={onChangeEmail}>
        Use a different email
      </Button>
      <p className="mt-6 text-sm text-ink-2">
        Nothing there? Check your spam folder.
        {sent && (
          <>
            {" "}If you already had an account, <Link href="/sign-in" className="font-semibold text-olive-600 hover:underline">sign in</Link> or{" "}
            <Link href="/forgot-password" className="font-semibold text-olive-600 hover:underline">reset your password</Link>.
          </>
        )}
      </p>
    </MailSent>
  );
}
