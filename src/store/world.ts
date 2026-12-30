"use client";
// Which simulated database is open. The demo has its own, and so does each real account: on a shared browser nobody
// sees another person's trips, or the demo's. It goes away once every feature reads from Supabase (docs/PLAN.md).
import { create } from "zustand";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { setDemoMode } from "@/lib/demoMode";
import { loadPage } from "@/lib/loadPage";
import { clearScans, openScans } from "@/lib/scanStore";
import type { Plan, User } from "@/lib/types";
import { makeNotifications, N } from "@/mocks/notifications";
import { DEMO_DB_KEY, useDb, writeDb } from "./db";
import { DEMO_SETTINGS_KEY, useDemo } from "./demo";

export type RealAccount = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  plan: Plan;
  /** "new" never accepted any terms (Google sign-up); "updated" accepted an older version */
  terms: "ok" | "new" | "updated";
};

type World = { demo: boolean; account: RealAccount | null };

export const useWorld = create<World>()(() => ({ demo: !isSupabaseConfigured, account: null }));

// localStorage is synchronous, so the data is in place when this returns.
function open(dbKey: string, settingsKey: string, scansKey: string) {
  useDb.persist.setOptions({ name: dbKey });
  useDemo.persist.setOptions({ name: settingsKey });
  openScans(scansKey);
  void useDb.persist.rehydrate();
  void useDemo.persist.rehydrate();
}

export function openDemo() {
  open(DEMO_DB_KEY, DEMO_SETTINGS_KEY, "rovai-scans");
  useWorld.setState({ demo: true, account: null });
}

/** `null` is a signed-out visitor: an empty database. */
export function openAccount(account: RealAccount | null) {
  const key = account?.id ?? "signed-out";
  open(`stelaris-db:${key}`, `stelaris-demo:${key}`, `stelaris-scans:${key}`);
  useWorld.setState({ demo: false, account });
  if (!account) return;
  writeDb((s) => {
    const known = s.users.find((u) => u.id === account.id);
    const fresh: User = {
      id: account.id,
      firstName: account.firstName,
      lastName: account.lastName,
      email: account.email,
      plan: account.plan,
      interests: [],
      companions: [],
      loyalty: [],
    };
    return {
      seeded: true,
      sessionUserId: account.id,
      users: [known ? { ...known, email: account.email } : fresh],
      notifications: known ? s.notifications : makeNotifications(account.id, new Date(), [{ ...N.welcome(), minutesAgo: 0, read: false }]),
    };
  });
}

/** Demo panel: from real accounts to the demo. The account and its data stay as they are. */
export function enterDemo() {
  if (useWorld.getState().demo) return;
  setDemoMode(true);
  openDemo();
}

export function leaveDemo() {
  setDemoMode(false);
  loadPage("/");
}

/** Demo panel › Reset data, on a real account: only its simulated trips and documents. */
export async function resetAccountData() {
  await clearScans();
  useDb.persist.clearStorage();
  useDemo.persist.clearStorage();
  loadPage("/");
}
