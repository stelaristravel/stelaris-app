"use client";
// A7 · Accept terms. For accounts without the current terms: new ones from Google, which doesn't ask, and everyone
// when the texts change. The app stays closed until they agree (AppShell).
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { safeNext } from "@/lib/accessRoutes";
import { useBrandName } from "@/store/brand";
import { useWorld } from "@/store/world";
import { useAuthForm } from "../hooks/useAuthForm";
import { useGo } from "../hooks/useGo";
import { useSignOut } from "../hooks/useSignOut";
import { termsSchema } from "../schemas/auth";
import { authService } from "../service/auth";
import { AuthHeading, AuthLayout } from "./AuthLayout";
import { TermsCheckbox } from "./TermsCheckbox";

export function AcceptTerms() {
  const brandName = useBrandName();
  const go = useGo();
  const next = safeNext(useSearchParams().get("next"));
  const updated = useWorld((s) => s.account?.terms === "updated");
  const out = useSignOut();
  const { field, submit, pending, serverError } = useAuthForm(termsSchema, { consent: false });
  const onSubmit = submit(async () => {
    await authService.acceptTerms();
    await go(updated ? next : "/onboarding/1");
  });

  return (
    <AuthLayout>
      <AuthHeading
        title={updated ? "We updated our terms" : "One last step"}
        body={updated ? `Read and agree to them to keep using ${brandName}.` : `Read and agree to our terms to start using ${brandName}.`}
      />
      <form noValidate onSubmit={onSubmit} className="space-y-4">
        <TermsCheckbox {...field("consent")} />
        {(serverError || out.error) && <Banner tone="danger" role="alert">{serverError ?? out.error}</Banner>}
        <Button type="submit" block loading={pending}>Continue</Button>
        <Button variant="ghost" block loading={out.pending} onClick={() => out.signOut()}>Log out</Button>
      </form>
    </AuthLayout>
  );
}
