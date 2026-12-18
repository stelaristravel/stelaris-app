"use client";
// wallet service (mock), PROTOTYPE_SPEC §7-I. Documents live in the mock db; “reading” a scan or upload is
// simulated from the file name (Phase 3 brief). Numbers are stored masked, with the full value only for the
// prototype's Show toggle.
import { create } from "zustand";
import type { WalletDoc, WalletDocType } from "@/lib/types";
import { newId } from "@/lib/ids";
import { addDays, localToday, maskNumber } from "@/lib/format";
import { useDemo } from "@/store/demo";
import { request, sessionUserId, ServiceError, write } from "./core";

export const MAX_UPLOAD_MB = 10;

export type DocInput = {
  type: WalletDocType;
  title: string;
  holder: string;
  numberFull: string;
  issuedBy?: string;
  expiresAt?: string;
  tripId?: string;
  fileThumb?: string;
  meta?: Record<string, string>;
};

/** What the mock reader found. `type: null` = unrecognized (S8). */
export type Detected = Omit<DocInput, "type"> & { type: WalletDocType | null; duplicateOf?: string };

const toDoc = (input: DocInput, ownerId: string, id = newId("doc")): WalletDoc => ({
  id,
  ownerId,
  type: input.type,
  title: input.title.trim(),
  holder: input.holder.trim(),
  number: input.type === "booking" || input.type === "boarding_pass" ? input.numberFull.trim().toUpperCase() : maskNumber(input.numberFull),
  numberFull: input.numberFull.trim(),
  issuedBy: input.issuedBy?.trim() || undefined,
  expiresAt: input.expiresAt || undefined,
  tripId: input.tripId || undefined,
  fileThumb: input.fileThumb,
  meta: input.meta,
  addedBy: "user",
  addedAt: new Date().toISOString(),
});

function guessType(name: string): WalletDocType | null {
  const n = name.toLowerCase();
  if (n.includes("passport")) return "passport";
  if (n.includes("visa")) return "visa";
  if (n.includes("boarding") || /(^|[^a-z])bp([^a-z]|$)/.test(n)) return "boarding_pass";
  if (n.includes("booking") || n.includes("hotel") || n.includes("confirmation") || n.includes("reservation")) return "booking";
  if (n.includes("insurance")) return "insurance";
  if (n.includes("vaccin")) return "vaccine";
  return null;
}

const TITLES: Record<WalletDocType, string> = {
  passport: "Passport",
  visa: "Visa",
  id: "ID card",
  boarding_pass: "Boarding pass",
  booking: "Booking confirmation",
  insurance: "Travel insurance",
  vaccine: "Vaccination record",
  loyalty: "Loyalty card",
  other: "Document",
};
export const docTypeTitle = (t: WalletDocType) => TITLES[t];

export const walletService = {
  list: () =>
    request((db) => {
      const uid = sessionUserId(db);
      return db.docs.filter((d) => d.ownerId === uid);
    }),

  get: (id: string) =>
    request((db) => {
      const doc = db.docs.find((d) => d.id === id && d.ownerId === db.sessionUserId);
      if (!doc) throw new ServiceError("not_found", "We couldn't find that document.");
      return doc;
    }),

  /** Manual add or WL3 save. Local-first (works offline). Returns the new id. */
  add: (input: DocInput) =>
    request(
      (db) => {
        const doc = toDoc(input, sessionUserId(db));
        write((s) => ({ docs: [doc, ...s.docs] }));
        return doc.id;
      },
      { latency: 500 },
    ),

  /** WL3 duplicate → [Replace]: the new scan takes the old one's place (same id, so links keep working). */
  replace: (oldId: string, input: DocInput) =>
    request(
      (db) => {
        const doc = toDoc(input, sessionUserId(db), oldId);
        write((s) => ({ docs: s.docs.map((d) => (d.id === oldId ? doc : d)) }));
        return oldId;
      },
      { latency: 500 },
    ),

  update: (id: string, input: DocInput) =>
    request(
      () =>
        write((s) => ({
          docs: s.docs.map((d) => (d.id === id ? { ...toDoc(input, d.ownerId, id), addedBy: d.addedBy, addedAt: d.addedAt, fileThumb: input.fileThumb ?? d.fileThumb } : d)),
        })),
      { latency: 500 },
    ),

  remove: (id: string) => request(() => write((s) => ({ docs: s.docs.filter((d) => d.id !== id) })), { network: true }),

  /**
   * “Reading your document…” (WL2 → WL3): uploads and reads the file, ~1.5 s. Network: fails when offline or
   * when the Demo panel forces the next request to fail (S8 “upload fails → retry”).
   */
  read: (file: { name: string; size: number }) =>
    request(
      (db): Detected => {
        if (file.size > MAX_UPLOAD_MB * 1024 * 1024) throw new ServiceError("invalid", `That file is over ${MAX_UPLOAD_MB} MB.`);
        const uid = sessionUserId(db);
        const me = db.users.find((u) => u.id === uid);
        const holder = me ? `${me.firstName} ${me.lastName}` : "";
        const type = guessType(file.name);
        const today = useDemo.getState().today ?? localToday();
        const next = db.trips
          .filter((t) => t.ownerId === uid && t.endDate >= today && t.status !== "completed")
          .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
        const base = { holder, tripId: undefined as string | undefined, numberFull: "", title: type ? TITLES[type] : "" };
        const existing = (t: WalletDocType) => db.docs.find((d) => d.ownerId === uid && d.type === t)?.id;
        switch (type) {
          case "passport":
            return { ...base, type, numberFull: "AR9150347", issuedBy: "Argentina", expiresAt: "2036-03-02", duplicateOf: existing("passport") };
          case "visa":
            return { ...base, type, title: "Schengen Visa", numberFull: "FRA 0482219", issuedBy: "France", expiresAt: addDays(today, 365), duplicateOf: existing("visa") };
          case "boarding_pass":
            return { ...base, type, title: "Boarding pass · AA124", numberFull: "KQ7F2M", issuedBy: "American Airlines", tripId: next?.id, meta: { Flight: "AA124", Seat: "18C" } };
          case "booking":
            return { ...base, type, title: "Hotel booking", numberFull: "BK-5520194", issuedBy: "Booking.com", tripId: next?.id };
          case "insurance":
            return { ...base, type, numberFull: "TI-77310452", issuedBy: "Allianz Travel", expiresAt: next?.endDate, tripId: next?.id };
          case "vaccine":
            return { ...base, type, numberFull: "YF-2209", issuedBy: "CDC" };
          default:
            return { ...base, type: null, tripId: next?.id };
        }
      },
      { network: true, latency: 1500 },
    ),
};

/** The file being added (WL2 → WL3). Memory only: never written to localStorage. */
type ScanDraft = { fileName: string; size: number; previewUrl?: string; detected: Detected; tripHint?: string } | null;
export const useScanDraft = create<{ draft: ScanDraft }>()(() => ({ draft: null }));
export const setScanDraft = (draft: ScanDraft) => {
  const old = useScanDraft.getState().draft;
  if (old?.previewUrl && old.previewUrl !== draft?.previewUrl && old.previewUrl.startsWith("blob:")) URL.revokeObjectURL(old.previewUrl);
  useScanDraft.setState({ draft });
};
