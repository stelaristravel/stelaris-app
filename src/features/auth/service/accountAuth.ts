"use client";
// Real accounts, with Supabase Auth from the browser. The session lives in cookies, so the server sees it too.
import { rememberSession } from "@/lib/supabase/cookies";
import { createClient } from "@/lib/supabase/client";
import { withNext } from "@/lib/accessRoutes";
import { useWorld, type RealAccount } from "@/store/world";
import { MESSAGES, ServiceError } from "@/services/core";
import { hidesAccount, toServiceError } from "../lib/errors";
import { TERMS_VERSION, termsStatus } from "../lib/terms";
import type { AuthProvider } from "../types/auth";

/** Both email links open here (app/auth/confirm). The template adds the token. */
const confirmUrl = () => `${window.location.origin}/auth/confirm`;

/** True while this tab signs in or out itself: it navigates on its own, so watchSession shouldn't reload it. */
let changing = false;

async function change(run: () => Promise<{ error: Parameters<typeof toServiceError>[0] | null }>) {
  changing = true;
  const { error } = await run();
  if (!error) return;
  changing = false;
  throw toServiceError(error);
}

export const accountAuth: AuthProvider = {
  signIn: ({ email, password, remember }) => {
    rememberSession(remember);
    return change(() => createClient().auth.signInWithPassword({ email, password }));
  },

  signUp: async ({ firstName, lastName, email, password }) => {
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: confirmUrl(),
        // The database records the consent from terms_version when it creates the account.
        data: { first_name: firstName, last_name: lastName, terms_version: TERMS_VERSION },
      },
    });
    if (error && error.code !== "user_already_exists") throw toServiceError(error);
    return data.session ? "signed-in" : "check-email";
  },

  googleSignIn: async (_mode, next) => {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${withNext("/auth/callback", next)}` },
    });
    if (error) throw toServiceError(error);
    return new Promise(() => {}); // the browser is leaving for Google
  },

  resendConfirmation: async (email) => {
    const { error } = await createClient().auth.resend({ type: "signup", email, options: { emailRedirectTo: confirmUrl() } });
    if (error && !hidesAccount(error)) throw toServiceError(error);
  },

  sendResetLink: async (email) => {
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: confirmUrl() });
    if (error && !hidesAccount(error)) throw toServiceError(error);
  },

  setNewPassword: async (password) => {
    const { auth } = createClient();
    await change(() => auth.updateUser({ password }));
    // Supabase already ended every other session. If this one can't close, the traveler just stays signed in.
    await auth.signOut({ scope: "local" });
  },

  changePassword: async (current, next) => {
    const { auth } = createClient();
    // Supabase doesn't check the current password on a session opened by an email link, so sign in with it first.
    const { data } = await auth.getClaims();
    const check = await auth.signInWithPassword({ email: data?.claims.email ?? "", password: current });
    if (check.error?.code === "invalid_credentials") throw toServiceError({ code: "current_password_invalid" });
    if (check.error) throw toServiceError(check.error);
    const { error } = await auth.updateUser({ password: next, current_password: current });
    if (error) throw toServiceError(error);
  },

  acceptTerms: async () => {
    const { error } = await createClient()
      .from("consents")
      .upsert(
        [
          { document: "terms", version: TERMS_VERSION },
          { document: "privacy", version: TERMS_VERSION },
        ],
        { onConflict: "user_id,document,version", ignoreDuplicates: true },
      );
    if (error) throw new ServiceError("forced", MESSAGES.forced);
  },

  signOut: async () => {
    await change(() => createClient().auth.signOut({ scope: "local" }));
    rememberSession(true);
  },

  signOutOtherDevices: async () => {
    const { error } = await createClient().auth.signOut({ scope: "others" });
    if (error) throw toServiceError(error);
  },
};

/** The signed-in account, or null. Throws when there is a session but the account can't be read. */
export async function loadAccount(): Promise<RealAccount | null> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (!data) {
    if (error?.name === "AuthRetryableFetchError") throw toServiceError(error);
    return null;
  }
  const id = data.claims.sub;
  const [profile, membership, consents] = await Promise.all([
    supabase.from("profiles").select("first_name, last_name").eq("id", id).maybeSingle(),
    supabase.from("memberships").select("plan").eq("user_id", id).maybeSingle(),
    supabase.from("consents").select("document, version").eq("user_id", id),
  ]);
  if (profile.error || membership.error || consents.error) throw new ServiceError("forced", MESSAGES.forced);
  if (!profile.data) {
    // The account was deleted, but its session hadn't expired yet.
    await supabase.auth.signOut({ scope: "local" });
    return null;
  }
  return {
    id,
    email: data.claims.email ?? "",
    firstName: profile.data.first_name,
    lastName: profile.data.last_name,
    plan: membership.data?.plan ?? "free",
    terms: termsStatus(consents.data),
  };
}

let watching = false;

/** Signed in or out somewhere else, such as another tab: load again as whoever it is now. */
export function watchSession() {
  if (watching) return;
  watching = true;
  createClient().auth.onAuthStateChange((event, session) => {
    if (event === "INITIAL_SESSION" || changing || useWorld.getState().demo) return;
    if ((session?.user.id ?? null) !== (useWorld.getState().account?.id ?? null)) window.location.reload();
  });
  // Going back after signing out can bring a page from memory, with the previous person's data on it.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !useWorld.getState().demo) window.location.reload();
  });
}
