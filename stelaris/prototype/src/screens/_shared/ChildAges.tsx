"use client";
// One age field per child (W3, T2 › Edit travelers). Airlines and hotels price children by their age on the trip,
// so every age is required before going on.
import type { Companion } from "@/lib/types";
import { ageLabel, fitAges, MAX_CHILD_AGE, missingAges, type ChildAges } from "@/lib/ages";
import { Select } from "@/components/Field";

const AGES = Array.from({ length: MAX_CHILD_AGE + 1 }, (_, i) => i);
export const childAgeId = (prefix: string, i: number) => `${prefix}-age-${i}`;

/** Saved children who are coming, in the order they were picked: they take the first age fields. */
export const pickedChildren = (companions: Companion[], ids: string[]) =>
  ids.map((id) => companions.find((c) => c.id === id)).filter((c): c is Companion => c?.relation === "child");

export function ChildAgeFields({
  idPrefix,
  childCount,
  ages,
  picked,
  showErrors,
  onChange,
}: {
  idPrefix: string;
  childCount: number;
  ages?: ChildAges;
  picked: Companion[];
  showErrors: boolean;
  onChange: (ages: ChildAges) => void;
}) {
  if (childCount === 0) return null;
  const list = fitAges(ages, childCount);
  const missing = new Set(missingAges(ages, childCount));
  return (
    <fieldset>
      <legend className="text-base font-semibold text-ink">Children&rsquo;s ages</legend>
      <p className="mt-0.5 mb-3 text-sm text-ink-3">Their age when you travel. Airlines and hotels ask for it.</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {list.map((age, i) => {
          const child = picked[i];
          const name = child ? child.name.split(" ")[0] : `Child ${i + 1}`;
          return (
            <Select
              key={i}
              id={childAgeId(idPrefix, i)}
              label={name}
              aria-required
              value={age === null ? "" : String(age)}
              onChange={(e) => onChange(list.map((a, j) => (j === i ? (e.target.value === "" ? null : Number(e.target.value)) : a)))}
              error={showErrors && missing.has(i) ? `Choose ${child ? `${name}'s` : "this child's"} age.` : undefined}
              helper={child?.birthYear ? `Born ${child.birthYear}` : undefined}
            >
              <option value="">Choose age</option>
              {AGES.map((a) => (
                <option key={a} value={a}>{ageLabel(a)}</option>
              ))}
            </Select>
          );
        })}
      </div>
    </fieldset>
  );
}
