"use client";
// onboarding service: each step is saved when the traveler continues, so leaving halfway keeps what they answered.
import type { Pace, User } from "@/lib/types";
import { usersService } from "@/services/users";
import { rowChanges, savedRows, type CompanionRow } from "../lib/companionRows";

export const onboardingService = {
  savePace: (pace: Pace | undefined) => usersService.update({ pace }),

  /**
   * Gives back the rows as saved: the page stays alive behind the next step, and coming back with the old ones would
   * add everyone again. Traveling solo hides the companions, so they stay as they were.
   */
  saveCompanions: async (travelStyle: User["travelStyle"], rows: CompanionRow[], today: string) => {
    await usersService.update({ travelStyle });
    if (!travelStyle || travelStyle === "solo") return rows;
    const { removed, changed, added } = rowChanges(rows, usersService.companions(), today);
    // New ones go last, in one request: trying again after a failure never adds anyone twice.
    if (removed.length > 0) await usersService.removeCompanions(removed);
    for (const { id, input } of changed) await usersService.updateCompanion(id, input);
    if (added.length > 0) await usersService.addCompanions(added);
    return savedRows(usersService.companions(), today);
  },

  saveHomeAirport: (homeAirport: string | undefined) => usersService.update({ homeAirport }),

  /** From here on it doesn't open by itself again. */
  finish: usersService.finishOnboarding,
};
