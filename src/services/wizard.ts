"use client";
// Trip wizard (PROTOTYPE_SPEC §7-C). The draft is saved as the traveler goes, so back, forward
// and refresh keep it. "Start swiping" turns it into a `draft` trip (W4 → SW).
import type { Trip, User, WizardDraft } from "@/lib/types";
import { newId } from "@/lib/ids";
import { agesError, fitAges, missingAges } from "@/lib/ages";
import { addDays, localToday } from "@/lib/format";
import { useDemo } from "@/store/demo";
import { request, sessionUserId, ServiceError, write } from "./core";

export function freshDraft(user: User | undefined, destinationId?: string): WizardDraft {
  return {
    destinationId,
    flexibleDates: false,
    adults: user?.travelStyle === "solo" ? 1 : 2,
    children: 0,
    companionIds: [],
    interests: user?.interests ?? [],
    pace: user?.pace ?? "balanced",
    budget: "$$",
  };
}

export const wizardService = {
  /** The draft in progress, or a fresh one with the traveler's pace and interests (W4 prefill). */
  get: () =>
    request((db) => {
      const me = db.users.find((u) => u.id === sessionUserId(db));
      return db.wizard ?? freshDraft(me);
    }, { latency: 0 }),

  /** Local and instant: every choice is saved as it's made. */
  save: (patch: Partial<WizardDraft>) =>
    request((db) => {
      const me = db.users.find((u) => u.id === db.sessionUserId);
      const next = { ...(db.wizard ?? freshDraft(me)), ...patch };
      write(() => ({ wizard: next }));
      return next;
    }, { latency: 0 }),

  /** Start over from W1, optionally with a destination already picked (Home → Recommended). */
  start: (destinationId?: string) =>
    request((db) => {
      const me = db.users.find((u) => u.id === db.sessionUserId);
      const draft = freshDraft(me, destinationId);
      write(() => ({ wizard: draft }));
      return draft;
    }, { latency: 0 }),

  /** W4 → creates the `draft` trip and clears the wizard. Returns the new trip id. */
  createTrip: () =>
    request(
      (db) => {
        const uid = sessionUserId(db);
        const w = db.wizard;
        if (!w?.destinationId) throw new ServiceError("invalid", "Choose a destination first.");
        const noAge = agesError(missingAges(w.childAges, w.children).length);
        if (noAge) throw new ServiceError("invalid", noAge);
        const today = useDemo.getState().today ?? localToday();
        const startDate = w.startDate ?? addDays(today, 30);
        const endDate = w.endDate ?? addDays(startDate, 5);
        const id = `${w.destinationId}-${newId("t").slice(2)}`;
        const now = new Date().toISOString();
        const trip: Trip = {
          id,
          ownerId: uid,
          destinationId: w.destinationId,
          startDate,
          endDate,
          flexibleDates: w.flexibleDates,
          travelers: { adults: w.adults, children: w.children, companionIds: w.companionIds, childAges: fitAges(w.childAges, w.children) },
          preferences: { interests: w.interests, pace: w.pace, budget: w.budget },
          likedActivityIds: [],
          skippedActivityIds: [],
          itinerary: [],
          transport: [],
          mode: "self",
          status: "draft",
          statusHistory: [{ status: "draft", at: now }],
          messages: [],
        };
        write((s) => ({ trips: [...s.trips, trip], wizard: null }));
        return id;
      },
      { network: true },
    ),

  discard: () => request(() => write(() => ({ wizard: null })), { latency: 0 }),
};
