// How long the session cookies last. "Remember me" off leaves a marker cookie: while it's there, every client writes
// the session without an end date, so the browser drops both when it closes.
import type { CookieOptions } from "@supabase/ssr";

export const SESSION_ONLY_COOKIE = "stelaris-session-only";

export function sessionCookieOptions(options: CookieOptions, sessionOnly: boolean): CookieOptions {
  if (!sessionOnly || options.maxAge === 0) return options; // 0 deletes the cookie
  return { ...options, maxAge: undefined, expires: undefined };
}

/** Browser only. Call before signing in. */
export function rememberSession(remember: boolean) {
  document.cookie = `${SESSION_ONLY_COOKIE}=${remember ? "" : "1"}; path=/; samesite=lax${remember ? "; max-age=0" : ""}`;
}
