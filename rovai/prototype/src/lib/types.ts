// Data model, per PROTOTYPE_SPEC §4. Dates are ISO "YYYY-MM-DD"; timestamps are ISO date-times.

export type Plan = "free" | "member" | "premium";

export type Interest =
  | "food" | "culture" | "nature" | "nightlife" | "wellness"
  | "adventure" | "shopping" | "history" | "art" | "beaches";

export type Companion = {
  id: string;
  name: string;
  relation: "partner" | "child" | "friend" | "family" | "colleague";
  birthYear?: number;
};

export type LoyaltyProgram = {
  id: string;
  kind: "airline" | "hotel";
  program: string;
  number: string;
};

export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  homeAirport?: string;
  plan: Plan;
  interests: Interest[];
  travelStyle?: "solo" | "partner" | "family" | "friends";
  companions: Companion[];
  loyalty: LoyaltyProgram[];
  /** Profile › Preferences. Optional: defaults apply until the traveler changes one. */
  settings?: UserSettings;
  /** Home › Recommended: destinations the traveler liked or skipped. Shapes what we recommend next. */
  taste?: DestinationTaste;
};

export type DestinationTaste = { liked: string[]; skipped: string[] };

export type UserSettings = {
  pace: "relaxed" | "balanced" | "packed";
  units: "imperial" | "metric";
  notify: { trips: boolean; alerts: boolean; account: boolean };
};

export type AdvisoryLevel = 1 | 2 | 3 | 4;

export type Destination = {
  id: string;
  city: string;
  country: string;
  countryCode: string;
  airportCode: string;
  airportName: string;
  heroPhoto: string;
  heroAlt: string;
  advisoryLevel: AdvisoryLevel;
  advisoryUpdated: string;
  /** 0–1 on the stylized world map */
  coords: [number, number];
  areas: StayArea[];
};

export type StayArea = { name: string; why: string };

export type Activity = {
  id: string;
  destinationId: string;
  title: string;
  area: string;
  category: Interest;
  durationMin: number;
  opens?: string; // "HH:MM"
  closes?: string;
  /** Only when the photo really shows this activity; otherwise the card shows a category mat. */
  photo?: string;
  photoAlt?: string;
  blurb: string;
  priceHint?: "$" | "$$" | "$$$";
  /** 0–1 on the destination's stylized city map */
  coords: [number, number];
};

export type TripStatus =
  | "draft" | "planned" // self-service
  | "request_received" | "planning" | "ready_for_review" | "changes_requested" | "booking" | "confirmed" // member
  | "traveling" | "completed";

export type ItineraryItemKind = "activity" | "meal" | "transfer" | "checkin" | "flight" | "free";

export type ItineraryItem = {
  id: string;
  time: string; // "HH:MM" 24h
  kind: ItineraryItemKind;
  title: string;
  area?: string;
  activityId?: string;
  code?: string; // flight code, shown in mono
  travelFromPrev?: string; // "12 min walk"
};

export type ItineraryDay = { date: string; items: ItineraryItem[] };

export type OptionKind = "flight" | "hotel" | "car" | "transfer" | "bikes";
export type DecisionState = "pending" | "approved" | "changes_requested";

export type Option = {
  id: string;
  kind: OptionKind;
  title: string;
  subtitle: string;
  price: number;
  unit: "total" | "night" | "day";
  tier?: "luxury" | "mid" | "budget";
  perks?: string[];
  photo?: string;
  photoAlt?: string;
  state: DecisionState;
  note?: string;
  /** Who the price covers, checked against the trip's travelers (flights, rooms, bikes). */
  covers?: { adults: number; children: number };
  /** Cancellation terms as the partner states them (demo values). */
  cancellation?: string;
};

export type Proposal = { sentAt: string; advisorName: string; options: Option[] };

/** A hotel or transport choice attached to a trip (booked or planned). */
export type Selection = {
  id: string;
  kind: OptionKind | "public";
  title: string;
  subtitle?: string;
  confirmation?: string;
  partner?: string;
  date?: string;
  time?: string;
  place?: string;
};

export type Message = {
  id: string;
  from: "user" | "advisor" | "agent";
  author: string;
  body: string;
  at: string;
  tripId?: string;
  attachmentDocIds?: string[];
};

export type Trip = {
  id: string;
  ownerId: string;
  destinationId: string;
  startDate: string;
  endDate: string;
  flexibleDates?: boolean;
  travelers: { adults: number; children: number; companionIds: string[] };
  preferences: { interests: Interest[]; pace: "relaxed" | "balanced" | "packed"; budget: "$" | "$$" | "$$$" };
  likedActivityIds: string[];
  skippedActivityIds: string[];
  itinerary: ItineraryDay[];
  hotel?: Selection;
  transport: Selection[];
  mode: "self" | "rovai";
  status: TripStatus;
  statusHistory: { status: TripStatus; at: string }[];
  proposal?: Proposal;
  messages: Message[];
  advisorName?: string;
};

export type WalletDocType =
  | "passport" | "visa" | "id" | "boarding_pass" | "booking"
  | "insurance" | "vaccine" | "loyalty" | "other";

export type WalletDoc = {
  id: string;
  ownerId: string;
  type: WalletDocType;
  title: string;
  holder: string;
  /** stored masked for display */
  number: string;
  /** only for the "show" toggle in the prototype; never real data */
  numberFull?: string;
  issuedBy?: string;
  expiresAt?: string;
  tripId?: string;
  fileThumb?: string;
  addedBy: "user" | "rovai";
  addedAt: string;
  meta?: Record<string, string>; // e.g. flight, seat, gate for boarding passes
};

export type NotificationKind =
  | "checkin" | "trip_reminder" | "weather" | "doc_expiry" | "advisory"
  | "proposal" | "booking_confirmed" | "message" | "account";

export type AppNotification = {
  id: string;
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  read: boolean;
  link: string;
};

export type Account = { userId: string; email: string; password: string };

/** The trip wizard's choices (W1–W4), saved as you go so back, forward and refresh keep them. */
export type WizardDraft = {
  destinationId?: string;
  startDate?: string;
  endDate?: string;
  flexibleDates: boolean;
  adults: number;
  children: number;
  companionIds: string[];
  interests: Interest[];
  pace: Trip["preferences"]["pace"];
  budget: Trip["preferences"]["budget"];
};
