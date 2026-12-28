// Children's ages (W3, T2 › Edit travelers). One entry per child, in order; `null` = not answered yet.
// Children who are saved companions take the first places, so their field can carry their name.
export type ChildAges = (number | null)[];

export const MAX_CHILD_AGE = 17;

/** Exactly one entry per child: keeps what's answered, drops the extra ones, adds blanks. */
export function fitAges(ages: ChildAges | undefined, children: number): ChildAges {
  return Array.from({ length: Math.max(0, children) }, (_, i) => ages?.[i] ?? null);
}

const valid = (a: number | null) => a !== null && Number.isInteger(a) && a >= 0 && a <= MAX_CHILD_AGE;

/** Positions of the children whose age is still missing. */
export function missingAges(ages: ChildAges | undefined, children: number): number[] {
  return fitAges(ages, children).flatMap((a, i) => (valid(a) ? [] : [i]));
}

export function agesError(missing: number): string | null {
  if (missing === 0) return null;
  return missing === 1 ? "Add the age of 1 child to continue." : `Add the ages of ${missing} children to continue.`;
}

export const ageLabel = (a: number) => (a === 0 ? "Under 1" : a === 1 ? "1 year old" : `${a} years old`);

/** “ages 4 and 9” for summaries; empty until every age is in. */
export function agesSummary(ages: ChildAges | undefined, children: number): string {
  if (children === 0 || missingAges(ages, children).length > 0) return "";
  const list = fitAges(ages, children).map((a) => (a === 0 ? "under 1" : String(a)));
  if (list.length === 1) return `age ${list[0]}`;
  return `ages ${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
}

/** Selecting or unselecting a saved child: their age moves with them, everyone else keeps theirs. */
export function agesAfterToggle(ages: ChildAges | undefined, before: string[], after: string[], children: number): ChildAges {
  const next = [...(ages ?? [])];
  const removed = before.findIndex((id) => !after.includes(id));
  if (removed >= 0) next.splice(removed, 1);
  else if (after.length > before.length && next.length < children) next.splice(before.length, 0, null);
  return fitAges(next, children);
}
