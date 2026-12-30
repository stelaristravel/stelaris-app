"use client";
// Google sign-in (A1, A2), with its "or" divider. Real accounts show it only once Google is set up; the demo always
// does, mocked: 800 ms → Home, or → Onboarding for a new user.
// Monochrome on purpose: no multicolor provider logos (BRAND §8).
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { isGoogleEnabled } from "@/lib/supabase/env";
import { useAction } from "@/services/useQuery";
import { useWorld } from "@/store/world";
import { useGo } from "../hooks/useGo";
import { authService } from "../service/auth";
import { OrDivider } from "./AuthLayout";

export function SocialButtons({ mode, next }: { mode: "sign-in" | "sign-up"; next: string }) {
  const go = useGo();
  const demo = useWorld((s) => s.demo);
  const google = useAction(async () => {
    const { isNew } = await authService.googleSignIn(mode, next);
    await go(isNew ? "/onboarding/1" : next);
  });
  if (!demo && !isGoogleEnabled) return null;

  return (
    <>
      <OrDivider />
      {google.error && (
        <Banner tone="danger" role="alert" className="mb-3">
          {google.error}
        </Banner>
      )}
      <Button variant="secondary" block loading={google.pending} onClick={() => google.run()}>
        Continue with Google
      </Button>
    </>
  );
}
