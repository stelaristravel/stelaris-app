"use client";
// The mock "database": one store persisted to localStorage (PROTOTYPE_SPEC §2).
// Hydrated after mount (see Providers) to avoid hydration mismatches.
// Components never read this directly: they go through src/services/.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Account, AdvisoryLevel, AppNotification, Message, Pace, Trip, User, WalletDoc, WizardDraft } from "@/lib/types";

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

/** Version 1 kept a birth year for companions, and the pace with the settings. */
function agesFromBirthYear(s: DbState): DbState {
  const year = new Date().getFullYear();
  type Old = User["companions"][number] & { birthYear?: number };
  return {
    ...s,
    users: s.users.map((u) => ({
      ...u,
      pace: u.pace ?? (u.settings as { pace?: Pace } | undefined)?.pace,
      companions: u.companions.map(({ birthYear, ...c }: Old) => {
        const age = birthYear === undefined ? undefined : year - birthYear;
        return age !== undefined && age >= 0 && age <= 17 ? { ...c, age } : c;
      }),
    })),
  };
}

/** Version 2 kept a single home airport. */
function severalAirports(s: DbState): DbState {
  type Old = User & { homeAirport?: string };
  return { ...s, users: s.users.map(({ homeAirport, ...u }: Old) => ({ ...u, homeAirports: u.homeAirports ?? (homeAirport ? [homeAirport] : []) })) };
}

/** Version 3 still had the first brand, Rovai: in texts, in the demo password and as the value for "our team". */
function stelarisBrand(s: DbState): DbState {
  return JSON.parse(
    JSON.stringify(s).replaceAll('"rovai"', '"team"').replaceAll('"rovai-demo"', '"stelaris-demo"').replaceAll("Rovai", "Stelaris"),
  ) as DbState;
}

function migrate(saved: DbState, version: number): DbState {
  let s = saved;
  if (version < 2) s = agesFromBirthYear(s);
  if (version < 3) s = severalAirports(s);
  if (version < 4) s = stelarisBrand(s);
  return s;
}

// The demo keeps its first storage names (here, in demo.ts and in world.ts): renaming them would lose what is saved.
export const DEMO_DB_KEY = "rovai-db";

export const useDb = create<DbState>()(
  persist(() => EMPTY_DB, {
    name: DEMO_DB_KEY,
    version: 4,
    migrate: (saved, version) => migrate(saved as DbState, version),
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
