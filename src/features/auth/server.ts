// What routes on the server can use from auth. Kept apart from index.ts, which goes to the browser.
import "server-only";
import { cookies } from "next/headers";
import { safeNext } from "@/lib/accessRoutes";
import { DEMO_COOKIE } from "@/lib/demoMode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient, getVerifiedUser } from "@/lib/supabase/server";

/** Opens an email link. Returns where to go next: never an address taken from the link itself. */
export async function openEmailLink(tokenHash: string | null, type: string | null): Promise<string> {
  if (!isSupabaseConfigured) return "/";
  const recovery = type === "recovery";
  const retry = recovery ? "/forgot-password" : "/confirm-email";
  if (!tokenHash) return `${retry}?link=expired`;

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: recovery ? "recovery" : "email" });
  if (error) {
    if (error.name === "AuthRetryableFetchError") return `${retry}?link=unavailable`;
    // Opened the confirmation twice: they're already in.
    return !recovery && (await getVerifiedUser()) ? "/" : `${retry}?link=expired`;
  }
  (await cookies()).delete(DEMO_COOKIE);
  return recovery ? "/reset-password" : "/onboarding/1";
}

/** Back from Google. Accounts that haven't accepted the terms are asked on the next page (AppShell). */
export async function finishGoogleSignIn(code: string | null, next: string | null): Promise<string> {
  if (!isSupabaseConfigured) return "/";
  if (!code) return "/sign-in?error=google";
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return "/sign-in?error=google";
  (await cookies()).delete(DEMO_COOKIE);
  return safeNext(next);
}
