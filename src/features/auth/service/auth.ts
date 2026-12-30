"use client";
// auth service: real accounts when Supabase is set up, or the demo ones.
import { isDemoMode } from "@/lib/demoMode";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { request } from "@/services/core";
import { ensureSeeded } from "@/store/actions";
import { openAccount, openDemo, useWorld } from "@/store/world";
import type { AuthProvider } from "../types/auth";
import { accountAuth, loadAccount, watchSession } from "./accountAuth";
import { demoAuth } from "./demoAuth";

const provider = (): AuthProvider => (useWorld.getState().demo ? demoAuth : accountAuth);

export const authService = {
  currentUser: () => request((db) => db.users.find((u) => u.id === db.sessionUserId) ?? null, { latency: 0 }),

  signIn: (...a) => provider().signIn(...a),
  signUp: (...a) => provider().signUp(...a),
  googleSignIn: (...a) => provider().googleSignIn(...a),
  resendConfirmation: (...a) => provider().resendConfirmation(...a),
  sendResetLink: (...a) => provider().sendResetLink(...a),
  setNewPassword: (...a) => provider().setNewPassword(...a),
  changePassword: (...a) => provider().changePassword(...a),
  acceptTerms: () => provider().acceptTerms(),
  signOutOtherDevices: () => provider().signOutOtherDevices(),

  signOut: async () => {
    // From the demo, "Log out" also ends a real session left underneath: on a shared computer nobody expects it there.
    if (useWorld.getState().demo && isSupabaseConfigured) await accountAuth.signOut();
    await provider().signOut();
  },

  skipSignIn: demoAuth.skipSignIn,
} satisfies AuthProvider & Record<string, unknown>;

/** On each page load: finds out who is here and opens their data. */
export async function openSession(): Promise<void> {
  if (isDemoMode()) {
    openDemo();
    ensureSeeded();
    return;
  }
  openAccount(await loadAccount());
  watchSession();
}
