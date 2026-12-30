// Companions and their age. Anyone under 18 has one, whatever the relation: a child, a cousin or a friend.
import type { Companion } from "./types";
import { ageLabel, MAX_CHILD_AGE } from "./ages";

export type Relation = Companion["relation"];
/** What a companion form holds. `age`: "" not answered yet, "adult", or "0" to "17". */
export type CompanionDraft = { id?: string; name: string; relation: Relation; age: string };
export type CompanionInput = { name: string; relation: Relation; age?: number };
export type CompanionErrors = { name?: string; age?: string };

export const ADULT = "adult";

/** Their age today: the one given, plus the full years since. Undefined for adults, also once they turn 18. */
export function ageToday(c: Pick<Companion, "age" | "ageOn">, today: string): number | undefined {
  if (c.age === undefined) return undefined;
  if (!c.ageOn) return c.age;
  const [y, m, d] = today.split("-").map(Number);
  const [y0, m0, d0] = c.ageOn.split("-").map(Number);
  const years = y - y0 - (m < m0 || (m === m0 && d < d0) ? 1 : 0);
  const age = c.age + Math.max(0, years);
  return age > MAX_CHILD_AGE ? undefined : age;
}

export const isMinor = (c: Pick<Companion, "age" | "ageOn">, today: string) => ageToday(c, today) !== undefined;

/** “9 years old”, or nothing for adults. */
export function companionAge(c: Pick<Companion, "age" | "ageOn">, today: string): string | undefined {
  const age = ageToday(c, today);
  return age === undefined ? undefined : ageLabel(age);
}

/** A child may be under 18 or grown up, so it has to be answered. Everyone else starts as an adult. */
export const newDraft = (relation: Relation): CompanionDraft => ({ name: "", relation, age: relation === "child" ? "" : ADULT });

export const toDraft = (c: Companion, today: string): CompanionDraft => ({ id: c.id, name: c.name, relation: c.relation, age: String(ageToday(c, today) ?? ADULT) });

/** Changing the relation keeps an age already chosen. Only the starting answer follows it. */
export function withRelation(d: CompanionDraft, relation: Relation): CompanionDraft {
  if (relation === "child" && d.age === ADULT) return { ...d, relation, age: "" };
  if (relation !== "child" && d.age === "") return { ...d, relation, age: ADULT };
  return { ...d, relation };
}

export function draftErrors(d: CompanionDraft): CompanionErrors {
  const name = d.name.trim();
  return {
    ...(name ? {} : { name: "Enter their name." }),
    ...(d.age === "" ? { age: `Choose ${name ? `${name.split(" ")[0]}'s` : "their"} age.` } : {}),
  };
}

export const toInput = (d: CompanionDraft): CompanionInput => ({
  name: d.name.trim(),
  relation: d.relation,
  age: d.age === ADULT ? undefined : Number(d.age),
});
