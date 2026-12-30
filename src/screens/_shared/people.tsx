"use client";
// The people whose documents the wallet keeps, and the field that says whose each one is (WL2, WL3, WL4).
import { useMemo } from "react";
import { Input, Select } from "@/components/Field";
import { ME, personName, type People } from "@/lib/people";
import { useCurrentUser } from "@/services/session";

export function usePeople(): People {
  const user = useCurrentUser();
  const me = user.status === "success" ? user.data : null;
  return useMemo(() => ({ name: me ? `${me.firstName} ${me.lastName}`.trim() : "", companions: me?.companions ?? [] }), [me]);
}

export type Who = { personId?: string; holder: string };
/** The person a document starts with: "me", a companion's id, or anything else for a name to write. */
export function whoFor(person: string, people: People): Who {
  const known = person === ME || people.companions.some((c) => c.id === person);
  return known ? { personId: person, holder: personName(person, people) } : { holder: "" };
}
export const holderError = (who: Who) => (who.holder.trim() ? undefined : "Add the name on the document.");

/** Choosing someone fills in their name; it can still be edited to match the document. */
export function PersonFields({ people, value, onChange, error }: { people: People; value: Who; onChange: (w: Who) => void; error?: string }) {
  return (
    <>
      <Select
        label="Whose document is it?"
        value={value.personId ?? "other"}
        onChange={(e) => {
          const id = e.target.value === "other" ? undefined : e.target.value;
          onChange({ personId: id, holder: id ? personName(id, people) : "" });
        }}
      >
        <option value={ME}>{people.name ? `${people.name} (you)` : "You"}</option>
        {people.companions.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
        <option value="other">Someone else</option>
      </Select>
      <div data-holder>
        <Input label="Name on the document" value={value.holder} onChange={(e) => onChange({ ...value, holder: e.target.value })} error={error} autoComplete="off" />
      </div>
    </>
  );
}
