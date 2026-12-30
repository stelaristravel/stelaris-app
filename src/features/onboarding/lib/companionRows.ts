// Step 2 edits a list of companions. This tells what's wrong with it and what changed.
import type { Companion, User } from "@/lib/types";
import { draftErrors, newDraft, toDraft, toInput, type CompanionDraft, type CompanionErrors, type CompanionInput } from "@/lib/companions";
import { newId } from "@/lib/ids";

/** `key` names the row on screen. `id` is only there for companions already saved. */
export type CompanionRow = CompanionDraft & { key: string };

export const savedRows = (companions: Companion[], today: string): CompanionRow[] => companions.map((c) => ({ ...toDraft(c, today), key: c.id }));

const RELATION = { solo: "friend", partner: "partner", family: "child", friends: "friend" } as const;

export const newRow = (style: User["travelStyle"]): CompanionRow => ({ ...newDraft(RELATION[style ?? "friends"]), key: newId("row") });

/** A new row left untouched: no name, and no age chosen. It's ignored. */
const isBlank = (r: CompanionRow) => !r.id && !r.name.trim() && r.age === newDraft(r.relation).age;

/** By row key. Empty when the list can be saved. */
export function rowErrors(rows: CompanionRow[]): Record<string, CompanionErrors> {
  return Object.fromEntries(
    rows.flatMap((r) => {
      const errors = isBlank(r) ? {} : draftErrors(r);
      return errors.name || errors.age ? [[r.key, errors]] : [];
    }),
  );
}

export function rowChanges(rows: CompanionRow[], saved: Companion[], today: string) {
  const kept = new Set(rows.map((r) => r.id));
  const changed: { id: string; input: CompanionInput }[] = [];
  for (const row of rows) {
    const before = row.id && saved.find((c) => c.id === row.id);
    if (!before) continue;
    const input = toInput(row);
    if (JSON.stringify(input) !== JSON.stringify(toInput(toDraft(before, today)))) changed.push({ id: before.id, input });
  }
  return {
    removed: saved.filter((c) => !kept.has(c.id)).map((c) => c.id),
    changed,
    added: rows.filter((r) => !r.id && !isBlank(r)).map(toInput),
  };
}
