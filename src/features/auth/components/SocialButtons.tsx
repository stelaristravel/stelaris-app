"use client";
// Social sign-in (A1, A2): mocked, 800 ms → Home, or → Onboarding for a new user.
// Monochrome on purpose: no multicolor provider logos (BRAND §8).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { authService } from "../service/auth";
import { errorMessage } from "@/services/core";

const PROVIDERS = [
  { id: "google", label: "Continue with Google" },
  { id: "apple", label: "Continue with Apple" },
  { id: "facebook", label: "Continue with Facebook" },
] as const;

export function SocialButtons({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const go = async (provider: (typeof PROVIDERS)[number]["id"]) => {
    setPending(provider);
    setError(null);
    try {
      const { isNew } = await authService.socialSignIn(provider, mode);
      router.push(isNew ? "/onboarding/1" : "/");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(null); // this screen can stay mounted: the buttons must work on the next visit
    }
  };

  return (
    <div className="space-y-2.5">
      {error && (
        <Banner tone="danger" role="alert" className="mb-3">
          {error}
        </Banner>
      )}
      {PROVIDERS.map((p) => (
        <Button key={p.id} variant="secondary" block loading={pending === p.id} disabled={pending !== null && pending !== p.id} onClick={() => go(p.id)}>
          {p.label}
        </Button>
      ))}
    </div>
  );
}
