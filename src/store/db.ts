"use client";
// The mock "database": one store persisted to localStorage (PROTOTYPE_SPEC §2).
// Hydrated after mount (see Providers) to avoid hydration mismatches.
// Components never read this directly: they go through src/services/.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Account, AdvisoryLevel, AppNotification, Message, Trip, User, WalletDoc, WizardDraft } from "@/lib/types";

export type DbState = {
  seeded: boolean;
  sessionUserId: string | null;
  /** set by sign-up until onboarding is finished */
  onboardingPending: boolean;
  users: User[];
  accounts: Account[];
  trips: Trip[];
  docs: WalletDoc[];
  notifications: AppNotification[];
  /** Premium agent thread (M4), across all trips */
  agentThread: Message[];
  /** S7 demo: advisory level changes by country code, over the seed levels */
  advisoryOverrides?: Record<string, { level: AdvisoryLevel; updated: string }>;
  /** the trip wizard in progress (W1–W4), if any */
  wizard?: WizardDraft | null;
  /** bumps on every write so queries can revalidate */
  rev: number;
};

export const EMPTY_DB: DbState = {
  seeded: false,
  sessionUserId: null,
  onboardingPending: false,
  users: [],
  accounts: [],
  trips: [],
  docs: [],
  notifications: [],
  agentThread: [],
  rev: 0,
};

export const DEMO_DB_KEY = "rovai-db";

export const useDb = create<DbState>()(
  persist(() => EMPTY_DB, {
    name: DEMO_DB_KEY,
    version: 1,
    storage: createJSONStorage(() => localStorage),
    skipHydration: true,
    // Opening another database (store/world.ts) keeps nothing from the one before.
    merge: (saved, current) => ({ ...EMPTY_DB, ...(saved as Partial<DbState> | undefined), rev: current.rev + 1 }),
  }),
);

/** Write helper used by services. Every write bumps `rev`. */
export function writeDb(recipe: (s: DbState) => Partial<DbState>) {
  useDb.setState((s) => ({ ...recipe(s), rev: s.rev + 1 }));
}

export function replaceDb(next: Omit<DbState, "rev">) {
  useDb.setState((s) => ({ ...next, rev: s.rev + 1 }), true);
}
