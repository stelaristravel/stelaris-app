"use client";
// users service: the signed-in traveler's profile, companions and loyalty programs. On a real account the profile and
// the companions are saved in Supabase first (services/profile.ts), then in the copy that the screens read.
import { ageToday, type CompanionInput } from "@/lib/companions";
import type { Companion, LoyaltyProgram, User } from "@/lib/types";
import { newId } from "@/lib/ids";
import { useDb } from "@/store/db";
import { useWorld } from "@/store/world";
import { demoNow, request, sessionUserId, ServiceError, write } from "./core";
import { completeOnboarding, deleteCompanions, insertCompanions, saveProfile, updateCompanion } from "./profile";

/** The real account that is open, or null in the demo. */
const account = () => useWorld.getState().account;
/** The demo pretends to be slow. A real save already took its time. */
const latency = (ms: number) => ({ latency: account() ? 0 : ms });

/** In the demo, what Supabase would give back. */
const demoCompanion = (id: string, { name, relation, age }: CompanionInput): Companion => ({
  id,
  name,
  relation,
  ...(age === undefined ? {} : { age, ageOn: demoNow().date }),
});

async function saveCompanion(id: string, input: CompanionInput): Promise<Companion> {
  const before = usersService.companions().find((c) => c.id === id);
  const sameAge = before !== undefined && ageToday(before, demoNow().date) === input.age;
  if (!account()) return sameAge ? { ...before, name: input.name, relation: input.relation } : demoCompanion(id, input);
  const { name, relation, age } = input;
  return updateCompanion(id, sameAge ? { name, relation } : { name, relation, age: age ?? null });
}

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

  /** The companions as they are saved right now. */
  companions: (): Companion[] => {
    const db = useDb.getState();
    return db.users.find((u) => u.id === db.sessionUserId)?.companions ?? [];
  },

  /** Profile and onboarding edits. In the demo they're local: saved even while offline. */
  update: async (patch: Partial<Omit<User, "id" | "plan" | "companions">>) => {
    const real = account();
    if (real) await saveProfile(real.id, patch);
    return request(() => patchMe(() => patch), latency(500));
  },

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

  finishOnboarding: async () => {
    const real = account();
    if (real) {
      await completeOnboarding(real.id);
      useWorld.setState({ account: { ...real, onboarded: true } });
    }
    return request(() => write(() => ({ onboardingPending: false })), { latency: 0 });
  },

  addCompanion: async (input: CompanionInput): Promise<Companion> => {
    const [companion] = await usersService.addCompanions([input]);
    return companion;
  },

  addCompanions: async (list: CompanionInput[]) => {
    const added = account() ? await insertCompanions(list) : list.map((c) => demoCompanion(newId("c"), c));
    return request(() => {
      patchMe((u) => ({ companions: [...u.companions, ...added] }));
      return added;
    }, latency(400));
  },

  updateCompanion: async (id: string, input: CompanionInput) => {
    const companion = await saveCompanion(id, input);
    return request(() => patchMe((u) => ({ companions: u.companions.map((c) => (c.id === id ? companion : c)) })), latency(400));
  },

  removeCompanion: (id: string) => usersService.removeCompanions([id]),

  removeCompanions: async (ids: string[]) => {
    if (account()) await deleteCompanions(ids);
    return request(() => {
      patchMe((u) => ({ companions: u.companions.filter((c) => !ids.includes(c.id)) }));
      return write((s) => ({
        trips: s.trips.map((t) => ({ ...t, travelers: { ...t.travelers, companionIds: t.travelers.companionIds.filter((c) => !ids.includes(c)) } })),
      }));
    }, latency(400));
  },

  addLoyalty: (input: Omit<LoyaltyProgram, "id">) =>
    request(() => patchMe((u) => ({ loyalty: [...u.loyalty, { ...input, id: newId("l") }] })), { latency: 400 }),

  removeLoyalty: (id: string) => request(() => patchMe((u) => ({ loyalty: u.loyalty.filter((l) => l.id !== id) })), { latency: 400 }),
};
