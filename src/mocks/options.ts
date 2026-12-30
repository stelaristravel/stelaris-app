import type { Option, Selection } from "@/lib/types";

// Paz's London member case (PROTOTYPE_SPEC §5 S4): flight + hotel + car + bikes.
// Names are illustrative; prices are demo values, not quotes. Hotels show no photo until there are photos of
// the hotels themselves (a landmark photo would read as the room you are booking).
export function londonProposalOptions(): Option[] {
  return [
    {
      id: "opt-flight-ba",
      kind: "flight",
      title: "MIA → LHR · American AA56",
      subtitle: "Jun 10, 6:15 PM → Jun 11, 7:40 AM · nonstop · return Jun 17",
      price: 2640,
      unit: "total",
      perks: ["3 BAGS", "SEATS TOGETHER"],
      covers: { adults: 2, children: 1 },
      cancellation: "Changeable for a fee · not refundable",
      state: "pending",
    },
    {
      id: "opt-hotel-strand",
      kind: "hotel",
      title: "The Strand Townhouse",
      subtitle: "Covent Garden · 7 nights · family room",
      price: 410,
      unit: "night",
      tier: "luxury",
      perks: ["BREAKFAST", "LATE CHECKOUT"],
      covers: { adults: 2, children: 1 },
      cancellation: "Free cancellation until Jun 3",
      state: "pending",
    },
    {
      id: "opt-hotel-southwark",
      kind: "hotel",
      title: "Southwark Rooms",
      subtitle: "South Bank · 7 nights · family room",
      price: 260,
      unit: "night",
      tier: "mid",
      perks: ["BREAKFAST"],
      covers: { adults: 2, children: 1 },
      cancellation: "Free cancellation until Jun 8",
      state: "pending",
    },
    {
      id: "opt-car-compact",
      kind: "car",
      title: "Compact car · 7 days",
      subtitle: "Pick-up Heathrow, Jun 11 · 10:00 AM · automatic",
      price: 210,
      unit: "total",
      perks: ["FULL INSURANCE"],
      cancellation: "Free cancellation until pick-up",
      state: "pending",
    },
    {
      id: "opt-bikes",
      kind: "bikes",
      title: "City bikes · 3 days",
      subtitle: "Two adult bikes and one child seat, delivered to the hotel",
      price: 45,
      unit: "total",
      covers: { adults: 2, children: 1 },
      cancellation: "Free cancellation until the day before",
      state: "pending",
    },
  ];
}

/**
 * Hotels' own pages, checked by opening them (Dec 28, 2026). The other hotels in the demo are made up, so they have none:
 * the screen says so instead of linking to a guess. Canaves Oia Hotel is now called Canaves Ena.
 */
const HOTEL_PAGES: Record<string, string> = { "sel-canaves": "https://canaves.com/canaves-oia-hotel-ena/" };
export const hotelPageOf = (h: { id: string; url?: string }) => h.url ?? HOTEL_PAGES[h.id];

/** Santorini self-service picks (Paz's mockups: Canaves Oia, private transfer). */
export const SANTORINI_HOTEL: Selection = {
  id: "sel-canaves",
  kind: "hotel",
  title: "Canaves Oia Hotel",
  subtitle: "Oia · 7 nights",
  partner: "Expedia",
  confirmation: "EXP-72913846",
  date: "2027-05-20",
  place: "Oia, Santorini",
};

export const SANTORINI_TRANSPORT: Selection[] = [
  { id: "sel-aa123", kind: "flight", title: "AA123 · MIA → JTR", subtitle: "May 20 · arrives 10:45 AM", confirmation: "KQ7F2M", partner: "American Airlines", date: "2027-05-20", time: "10:45" },
  { id: "sel-aa124", kind: "flight", title: "AA124 · JTR → MIA", subtitle: "May 27 · departs 3:30 PM", confirmation: "KQ7F2M", partner: "American Airlines", date: "2027-05-27", time: "15:30" },
  { id: "sel-transfer", kind: "transfer", title: "Private transfer", subtitle: "Santorini Airport → Canaves Oia", partner: "Santorini Transfers", confirmation: "ST-55120", date: "2027-05-20", time: "12:00", place: "Santorini Airport" },
];

/** A small proposal for member trips outside the London demo case (Demo “Advance”, brief [A]). */
export function genericProposalOptions(city: string, airportCode: string, nights: number): Option[] {
  return [
    {
      id: "opt-flight",
      kind: "flight",
      title: `MIA → ${airportCode} · nonstop or one stop`,
      subtitle: "Outbound and return, economy · seats together",
      price: 1420,
      unit: "total",
      perks: ["1 BAG"],
      state: "pending",
    },
    {
      id: "opt-hotel",
      kind: "hotel",
      title: `${city} boutique hotel`,
      subtitle: `Central · ${nights} nights`,
      price: 240,
      unit: "night",
      tier: "mid",
      perks: ["BREAKFAST"],
      state: "pending",
    },
  ];
}
