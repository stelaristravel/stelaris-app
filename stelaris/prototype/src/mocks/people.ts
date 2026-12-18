import type { Account, User } from "@/lib/types";

// Demo people. Emails use example.com: nothing here is a real customer.
export const DEMO_PASSWORD = "rovai-demo";

export const GONZALO: User = {
  id: "u-gonzalo",
  firstName: "Gonzalo",
  lastName: "Monge",
  email: "gonzalo@example.com",
  phone: "+1 305 555 0142",
  homeAirport: "MIA",
  plan: "free",
  interests: ["food", "culture", "nature", "history"],
  travelStyle: "partner",
  companions: [
    { id: "c-valeria", name: "Valeria Monge", relation: "partner", birthYear: 1990 },
    { id: "c-tomas", name: "Tomás Monge", relation: "child", birthYear: 2017 },
  ],
  loyalty: [
    { id: "l-aa", kind: "airline", program: "AAdvantage", number: "7XK 4410 93" },
    { id: "l-hilton", kind: "hotel", program: "Hilton Honors", number: "1188 2290 41" },
  ],
};

/** S9: a fresh account with nothing in it yet. */
export const ALEX: User = {
  id: "u-alex",
  firstName: "Alex",
  lastName: "Morgan",
  email: "alex@example.com",
  plan: "free",
  interests: [],
  companions: [],
  loyalty: [],
};

export const ACCOUNTS: Account[] = [
  { userId: GONZALO.id, email: GONZALO.email, password: DEMO_PASSWORD },
  { userId: ALEX.id, email: ALEX.email, password: DEMO_PASSWORD },
];

/** Rovai team members shown in member and premium flows. Photos pending (initials for now). */
export const ADVISOR = { name: "Laura", fullName: "Laura Pérez", role: "Your Rovai advisor" };
export const AGENT = {
  name: "Ana",
  fullName: "Ana Ruiz",
  role: "Your Rovai agent",
  hours: "Mon–Fri · 9 AM – 6 PM ET",
  backLabel: "Back Monday 9 AM ET",
};

/** Mock airport search for onboarding (A4 step 3). */
export const AIRPORTS = [
  { code: "MIA", city: "Miami", name: "Miami International" },
  { code: "FLL", city: "Fort Lauderdale", name: "Fort Lauderdale–Hollywood" },
  { code: "MCO", city: "Orlando", name: "Orlando International" },
  { code: "TPA", city: "Tampa", name: "Tampa International" },
  { code: "ATL", city: "Atlanta", name: "Hartsfield–Jackson Atlanta" },
  { code: "JFK", city: "New York", name: "John F. Kennedy International" },
  { code: "EWR", city: "Newark", name: "Newark Liberty International" },
  { code: "BOS", city: "Boston", name: "Logan International" },
  { code: "ORD", city: "Chicago", name: "O'Hare International" },
  { code: "DFW", city: "Dallas", name: "Dallas/Fort Worth International" },
  { code: "IAH", city: "Houston", name: "George Bush Intercontinental" },
  { code: "LAX", city: "Los Angeles", name: "Los Angeles International" },
  { code: "SFO", city: "San Francisco", name: "San Francisco International" },
  { code: "SEA", city: "Seattle", name: "Seattle–Tacoma International" },
];
