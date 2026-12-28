// Whose document is it? The wallet keeps one folder per person: the member, their companions and anyone else by name.
import type { Companion, Trip, WalletDoc } from "./types";

export type People = { name: string; companions: Companion[] };
export const ME = "me";
/** Folder key: "me", a companion's id, or "name:…" for someone who isn't a saved companion. */
export type PersonKey = string;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function personKey(doc: Pick<WalletDoc, "personId" | "holder">, people: People): PersonKey {
  if (doc.personId === ME || people.companions.some((c) => c.id === doc.personId)) return doc.personId!;
  // Older documents and removed companions only have the name written on them.
  const holder = doc.holder.trim();
  if (!holder || same(holder, people.name)) return ME;
  return people.companions.find((c) => same(c.name, holder))?.id ?? `name:${holder.toLowerCase()}`;
}

export function personName(key: PersonKey, people: People, fallback = ""): string {
  if (key === ME) return people.name;
  return people.companions.find((c) => c.id === key)?.name ?? fallback;
}

/** “Passport” for the member, “Lucía's Passport” for anyone else. */
export function docNameFor(doc: WalletDoc, people: People): string {
  const key = personKey(doc, people);
  if (key === ME) return doc.title;
  return `${personName(key, people, doc.holder).trim().split(/\s+/)[0]}'s ${doc.title}`;
}

export type Folder = { key: PersonKey; name: string; docs: WalletDoc[] };

/** The member first, then companions in their order, then other names A–Z. Keeps the order of `docs` inside. */
export function foldersOf(docs: WalletDoc[], people: People): Folder[] {
  const folders = new Map<PersonKey, Folder>([ME, ...people.companions.map((c) => c.id)].map((key) => [key, { key, name: personName(key, people), docs: [] }]));
  const others = new Map<PersonKey, Folder>();
  for (const d of docs) {
    const key = personKey(d, people);
    const known = folders.get(key) ?? others.get(key);
    if (known) known.docs.push(d);
    else others.set(key, { key, name: d.holder.trim(), docs: [d] });
  }
  return [...folders.values(), ...[...others.values()].sort((a, b) => a.name.localeCompare(b.name))];
}

/** Does this document travel on that trip? The member always does; a companion, when they're on it. */
export function travelsOn(doc: WalletDoc, trip: Pick<Trip, "id" | "travelers">, people: People): boolean {
  const key = personKey(doc, people);
  return key === ME || trip.travelers.companionIds.includes(key) || doc.tripId === trip.id;
}
