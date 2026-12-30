"use client";
// users service (mock): the signed-in traveler's profile, companions and loyalty programs.
import type { Companion, LoyaltyProgram, User } from "@/lib/types";
import { newId } from "@/lib/ids";
import { request, sessionUserId, ServiceError, write } from "./core";

function patchMe(patch: (u: User) => Partial<User>): true {
  return write((s) => ({ users: s.users.map((u) => (u.id === s.sessionUserId ? { ...u, ...patch(u) } : u)) }));
}

export const usersService = {
  me: () =>
    request((db) => {
      const u = db.users.find((x) => x.id === sessionUserId(db));
      if (!u) throw new ServiceError("auth", "You're signed out.");
      return u;
    }),

  /** Profile edits. Local-first: saved even while offline. */
  update: (patch: Partial<Omit<User, "id" | "plan">>) => request(() => (patchMe(() => patch), true), { latency: 500 }),

  /** Home › Recommended: like or skip a destination (null clears it, for Undo). Local-first, instant. */
  rateDestination: (destinationId: string, verdict: "like" | "skip" | null) =>
    request(
      () =>
        patchMe((u) => {
          const t = u.taste ?? { liked: [], skipped: [] };
          const liked = t.liked.filter((id) => id !== destinationId);
          const skipped = t.skipped.filter((id) => id !== destinationId);
          if (verdict === "like") liked.push(destinationId);
          if (verdict === "skip") skipped.push(destinationId);
          return { taste: { liked, skipped } };
        }),
      { latency: 0 },
    ),

  /** Onboarding answers (A4). Saved per step, so skipping keeps what was chosen. */
  saveOnboarding: (patch: Partial<Pick<User, "interests" | "travelStyle" | "homeAirport" | "companions">>) =>
    request(() => (patchMe(() => patch), true), { latency: 300 }),

  finishOnboarding: () => request(() => (write(() => ({ onboardingPending: false })), true), { latency: 0 }),

  addCompanion: (input: Omit<Companion, "id">) =>
    request(() => {
      const companion: Companion = { ...input, name: input.name.trim(), id: newId("c") };
      patchMe((u) => ({ companions: [...u.companions, companion] }));
      return companion;
    }, { latency: 400 }),

  updateCompanion: (id: string, input: Omit<Companion, "id">) =>
    request(() => patchMe((u) => ({ companions: u.companions.map((c) => (c.id === id ? { ...c, ...input } : c)) })), { latency: 400 }),

  removeCompanion: (id: string) =>
    request(() => {
      patchMe((u) => ({ companions: u.companions.filter((c) => c.id !== id) }));
      write((s) => ({
        trips: s.trips.map((t) => ({ ...t, travelers: { ...t.travelers, companionIds: t.travelers.companionIds.filter((c) => c !== id) } })),
      }));
      return true;
    }, { latency: 400 }),

  addLoyalty: (input: Omit<LoyaltyProgram, "id">) =>
    request(() => patchMe((u) => ({ loyalty: [...u.loyalty, { ...input, id: newId("l") }] })), { latency: 400 }),

  removeLoyalty: (id: string) => request(() => patchMe((u) => ({ loyalty: u.loyalty.filter((l) => l.id !== id) })), { latency: 400 }),

  /** Mock: always succeeds after checking the current password. */
  changePassword: (current: string, next: string) =>
    request(
      (db) => {
        const uid = sessionUserId(db);
        const account = db.accounts.find((a) => a.userId === uid);
        if (account && account.password !== current) throw new ServiceError("auth", "That's not your current password.");
        return write((s) => ({ accounts: s.accounts.map((a) => (a.userId === uid ? { ...a, password: next } : a)) }));
      },
      { network: true },
    ),

  signOutOtherDevices: () => request(() => true, { network: true }),
};
