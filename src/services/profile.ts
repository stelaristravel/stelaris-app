"use client";
// The traveler's profile and companions in Supabase. Row level security keeps each one to their own rows.
import { createClient } from "@/lib/supabase/client";
import type { Tables, TablesUpdate } from "@/lib/supabase/database.types";
import type { CompanionInput } from "@/lib/companions";
import type { Companion, User } from "@/lib/types";
import { MESSAGES, ServiceError } from "./core";

/** The part of `User` that is saved in the database. The rest is still simulated. */
export type SavedProfile = Pick<User, "firstName" | "lastName" | "phone" | "homeAirport" | "travelStyle" | "pace" | "interests" | "companions">;

type Result<T> = { data: T; error: unknown; status: number };

function check<T>({ data, error, status }: Result<T>): NonNullable<T> {
  if (status === 0) throw new ServiceError("offline", "We can't connect right now. Check your connection and try again.");
  if (status === 401) throw new ServiceError("auth", "You're signed out. Sign in again to save this.");
  if (error || data === null || data === undefined) throw new ServiceError("forced", MESSAGES.forced);
  return data;
}

const COMPANION = "id, name, relation, age, age_on";

const toCompanion = (row: Pick<Tables<"companions">, "id" | "name" | "relation" | "age" | "age_on">): Companion => ({
  id: row.id,
  name: row.name,
  relation: row.relation,
  ...(row.age === null || row.age_on === null ? {} : { age: row.age, ageOn: row.age_on }),
});

export async function loadProfile(id: string): Promise<(SavedProfile & { onboarded: boolean }) | null> {
  const supabase = createClient();
  const [profile, companions] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("companions").select(COMPANION).eq("user_id", id).order("created_at").order("name"),
  ]);
  if (profile.error || companions.error) check(profile.error ? profile : companions);
  const p = profile.data;
  if (!p) return null;
  return {
    firstName: p.first_name,
    lastName: p.last_name,
    phone: p.phone ?? undefined,
    homeAirport: p.home_airport ?? undefined,
    travelStyle: p.travel_style ?? undefined,
    pace: p.pace ?? undefined,
    interests: p.interests,
    companions: check(companions).map(toCompanion),
    onboarded: p.onboarding_completed_at !== null,
  };
}

const COLUMNS = {
  firstName: "first_name",
  lastName: "last_name",
  phone: "phone",
  homeAirport: "home_airport",
  travelStyle: "travel_style",
  pace: "pace",
  interests: "interests",
} as const satisfies Partial<Record<keyof User, keyof TablesUpdate<"profiles">>>;

/** Saves the fields of `patch` that live in the database, and ignores the others. */
export async function saveProfile(id: string, patch: Partial<User>) {
  const row = Object.fromEntries(Object.entries(COLUMNS).flatMap(([key, column]) => (key in patch ? [[column, patch[key as keyof User] ?? null]] : [])));
  if (Object.keys(row).length > 0) await updateProfile(id, row);
}

export const completeOnboarding = (id: string) => updateProfile(id, { onboarding_completed_at: new Date().toISOString() });

async function updateProfile(id: string, row: TablesUpdate<"profiles">) {
  // Without a row back, nothing was saved: a session that ended updates no rows and gives no error.
  check(await createClient().from("profiles").update(row).eq("id", id).select("id").maybeSingle());
}

export async function insertCompanions(list: CompanionInput[]): Promise<Companion[]> {
  if (list.length === 0) return [];
  const rows = list.map(({ name, relation, age }) => ({ name, relation, age: age ?? null }));
  return check(await createClient().from("companions").insert(rows).select(COMPANION)).map(toCompanion);
}

/** Leave `age` out when it didn't change: sending it again would restart its date. */
export async function updateCompanion(id: string, { name, relation, ...rest }: Omit<CompanionInput, "age"> & { age?: number | null }): Promise<Companion> {
  const row = { name, relation, ...("age" in rest ? { age: rest.age ?? null } : {}) };
  return toCompanion(check(await createClient().from("companions").update(row).eq("id", id).select(COMPANION).maybeSingle()));
}

export async function deleteCompanions(ids: string[]) {
  if (ids.length > 0) check(await createClient().from("companions").delete().in("id", ids).select("id"));
}
