// Demo or real accounts. Without Supabase the app is always the demo. With it, the Demo panel switches this browser to
// the demo until it closes. The cookie also tells proxy.ts to let the demo through: it only opens simulated data.
import { isSupabaseConfigured } from "./supabase/env";

export const DEMO_COOKIE = "stelaris-demo";

/** Browser only. */
export function isDemoMode(): boolean {
  return !isSupabaseConfigured || document.cookie.split("; ").includes(`${DEMO_COOKIE}=1`);
}

export function setDemoMode(on: boolean) {
  document.cookie = `${DEMO_COOKIE}=${on ? "1" : ""}; path=/; samesite=lax${on ? "" : "; max-age=0"}`;
}
