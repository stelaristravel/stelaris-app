"use client";
// Name, relation and age of a companion (Onboarding, W3, Profile › Travel companions). The age is always in sight:
// that's how a friend or a relative under 18 gets theirs, not only children.
import type { ReactNode } from "react";
import { ageLabel, MAX_CHILD_AGE } from "@/lib/ages";
import { ADULT, withRelation, type CompanionDraft, type CompanionErrors, type Relation } from "@/lib/companions";
import { RELATIONS } from "@/lib/labels";
import { Input, Select } from "./Field";

const AGES = Array.from({ length: MAX_CHILD_AGE + 1 }, (_, i) => i);

export function CompanionFields({
  idPrefix,
  value,
  errors,
  onChange,
  nameLabel = "Name",
  action,
}: {
  /** ids are `<idPrefix>-name`, `-relation` and `-age` */
  idPrefix: string;
  value: CompanionDraft;
  errors?: CompanionErrors;
  onChange: (next: CompanionDraft) => void;
  nameLabel?: string;
  /** next to the name, such as a remove button */
  action?: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2">
        <Input
          id={`${idPrefix}-name`}
          className="min-w-0 flex-1"
          label={nameLabel}
          autoComplete="off"
          maxLength={80}
          value={value.name}
          error={errors?.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
        {/* Lines up with the field, below its label. */}
        {action && <div className="mt-[26px]">{action}</div>}
      </div>
      <div className="grid grid-cols-2 items-start gap-3">
        <Select id={`${idPrefix}-relation`} label="Relation" value={value.relation} onChange={(e) => onChange(withRelation(value, e.target.value as Relation))}>
          {RELATIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </Select>
        <Select id={`${idPrefix}-age`} label="Age" aria-required value={value.age} error={errors?.age} onChange={(e) => onChange({ ...value, age: e.target.value })}>
          {value.age === "" && <option value="">Choose age</option>}
          {AGES.map((a) => <option key={a} value={a}>{ageLabel(a)}</option>)}
          <option value={ADULT}>18 or over</option>
        </Select>
      </div>
    </div>
  );
}
