import type { Option, WalletDoc } from "@/lib/types";
import { GONZALO } from "./people";

// Gonzalo's wallet, from Paz's mockup (Passport, USA Visa, TSA PreCheck, COVID-19 vaccine)
// plus the Santorini bookings. Numbers are invented; only the last 4 are ever shown.
const holder = `${GONZALO.firstName} ${GONZALO.lastName}`;

export function gonzaloDocs(addedAt: string, opts: { passportExpires?: string } = {}): WalletDoc[] {
  return [
    {
      id: "doc-passport",
      ownerId: GONZALO.id,
      type: "passport",
      title: "Passport",
      holder,
      number: "•••• 4821",
      numberFull: "AR7734821",
      issuedBy: "Argentina",
      expiresAt: opts.passportExpires ?? "2031-11-12",
      addedBy: "user",
      addedAt,
    },
    {
      id: "doc-visa",
      ownerId: GONZALO.id,
      type: "visa",
      title: "USA Visa",
      holder,
      number: "•••• 0916",
      numberFull: "B1B2 3380916",
      issuedBy: "United States",
      expiresAt: "2027-06-10",
      addedBy: "user",
      addedAt,
      meta: { Class: "B1/B2" },
    },
    {
      id: "doc-tsa",
      ownerId: GONZALO.id,
      type: "id",
      title: "TSA PreCheck",
      holder,
      number: "•••• 1234",
      numberFull: "KTN 98221234",
      issuedBy: "TSA",
      addedBy: "user",
      addedAt,
      meta: { Type: "Known Traveler Number" },
    },
    {
      id: "doc-vaccine",
      ownerId: GONZALO.id,
      type: "vaccine",
      title: "COVID-19 Vaccine",
      holder,
      number: "•••• 2 of 2",
      issuedBy: "Pfizer",
      addedBy: "user",
      addedAt,
      meta: { Dose: "2 of 2", Date: "Mar 15, 2021" },
    },
    {
      id: "doc-loyalty-aa",
      ownerId: GONZALO.id,
      type: "loyalty",
      title: "AAdvantage",
      holder,
      number: "•••• 1093",
      numberFull: "7XK 4410 93",
      issuedBy: "American Airlines",
      addedBy: "user",
      addedAt,
    },
  ];
}

export function santoriniDocs(addedAt: string, tripId: string): WalletDoc[] {
  return [
    {
      id: "doc-bp-aa123",
      ownerId: GONZALO.id,
      type: "boarding_pass",
      title: "Boarding pass · AA123",
      holder,
      number: "KQ7F2M",
      issuedBy: "American Airlines",
      tripId,
      addedBy: "user",
      addedAt,
      meta: { Flight: "AA123", From: "MIA", To: "JTR", Date: "May 20, 2027", Boarding: "6:05 AM", Gate: "D14", Seat: "23A", Group: "5" },
    },
    {
      id: "doc-booking-canaves",
      ownerId: GONZALO.id,
      type: "booking",
      title: "Canaves Oia Hotel",
      holder,
      number: "EXP-72913846",
      issuedBy: "Expedia",
      tripId,
      addedBy: "user",
      addedAt,
      meta: { "Check-in": "May 20, 2027", "Check-out": "May 27, 2027", Room: "Junior suite, caldera view" },
    },
  ];
}

/** Confirmation docs Stelaris files automatically when a member trip is confirmed (S4). */
export function londonConfirmationDocs(addedAt: string, tripId: string): WalletDoc[] {
  return [
    {
      id: `doc-${tripId}-flight`,
      ownerId: GONZALO.id,
      type: "booking",
      title: "Flight · AA56 MIA → LHR",
      holder,
      number: "RV8Q2L",
      issuedBy: "American Airlines",
      tripId,
      addedBy: "team",
      addedAt,
      meta: { Departs: "Jun 10, 2027 · 6:15 PM", Passengers: "2 adults" },
    },
    {
      id: `doc-${tripId}-hotel`,
      ownerId: GONZALO.id,
      type: "booking",
      title: "The Strand Townhouse",
      holder,
      number: "STH-480215",
      issuedBy: "Stelaris",
      tripId,
      addedBy: "team",
      addedAt,
      meta: { "Check-in": "Jun 11, 2027", "Check-out": "Jun 17, 2027", Includes: "Breakfast" },
    },
    {
      id: `doc-${tripId}-insurance`,
      ownerId: GONZALO.id,
      type: "insurance",
      title: "Travel insurance",
      holder,
      number: "•••• 7731",
      issuedBy: "Stelaris partner insurer",
      tripId,
      addedBy: "team",
      addedAt,
    },
  ];
}

const KIND_TITLE: Record<string, string> = { flight: "Flight", hotel: "Hotel", car: "Car rental", transfer: "Transfer", bikes: "Bikes" };

/** Deterministic 6-char confirmation code for a demo booking. */
export function confirmationCode(seed: string): string {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += abc[(h >>> (i * 5)) & 31];
  }
  return out;
}

/**
 * Confirmations Stelaris files when a member trip is confirmed (S4): one per approved option, plus travel insurance.
 * Marked “Added by Stelaris”.
 */
export function confirmationDocsFor(addedAt: string, tripId: string, ownerId: string, holder: string, options: Option[]): WalletDoc[] {
  const docs: WalletDoc[] = options.map((o) => ({
    id: `doc-${tripId}-${o.id}`,
    ownerId,
    type: "booking",
    title: o.kind === "hotel" ? o.title : `${KIND_TITLE[o.kind]} · ${o.title}`,
    holder,
    number: confirmationCode(`${tripId}-${o.id}`),
    issuedBy: "Stelaris",
    tripId,
    addedBy: "team",
    addedAt,
    meta: { Details: o.subtitle },
  }));
  docs.push({
    id: `doc-${tripId}-insurance`,
    ownerId,
    type: "insurance",
    title: "Travel insurance",
    holder,
    number: "•••• 7731",
    numberFull: "TI-40217731",
    issuedBy: "Stelaris partner insurer",
    tripId,
    addedBy: "team",
    addedAt,
  });
  return docs;
}
