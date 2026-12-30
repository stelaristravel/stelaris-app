"use client";
// Demo panel settings (PROTOTYPE_SPEC §5). Persisted so a refresh keeps the demo.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ScenarioId } from "./scenarios";

export type DemoState = {
  scenarioId: ScenarioId | null;
  paidPlansEnabled: boolean;
  offline: boolean;
  /** one-shot: the next service request rejects */
  failNext: boolean;
  /** "YYYY-MM-DD" override for "today" (S6); null = the real date */
  today: string | null;
  /** "HH:MM" override for the time of day (S6); null = the real time */
  time: string | null;
};

export const DEFAULT_DEMO: DemoState = {
  scenarioId: null,
  paidPlansEnabled: true,
  offline: false,
  failNext: false,
  today: null,
  time: null,
};

export const DEMO_SETTINGS_KEY = "rovai-demo";

export const useDemo = create<DemoState>()(
  persist(() => DEFAULT_DEMO, {
    name: DEMO_SETTINGS_KEY,
    version: 1,
    storage: createJSONStorage(() => localStorage),
    skipHydration: true,
    merge: (saved) => ({ ...DEFAULT_DEMO, ...(saved as Partial<DemoState> | undefined) }),
  }),
);

export const setDemo = (patch: Partial<DemoState>) => useDemo.setState(patch);

/** UI-only flags that should not survive a refresh. */
type UiState = {
  hydrated: boolean;
  demoHidden: boolean;
  demoOpen: boolean;
  /** set while the Demo panel navigates to a scenario start, so the sign-in guard doesn't race it */
  navTarget: string | null;
};
export const useUi = create<UiState>()(() => ({ hydrated: false, demoHidden: false, demoOpen: false, navTarget: null }));
