import type { Account, User } from "@/lib/types";

// Demo people. Emails use example.com: nothing here is a real customer.
export const DEMO_PASSWORD = "stelaris-demo";

export const GONZALO: User = {
  id: "u-gonzalo",
  firstName: "Gonzalo",
  lastName: "Monge",
  email: "gonzalo@example.com",
  phone: "+1 305 555 0142",
  homeAirports: ["MIA", "FLL"],
  plan: "free",
  interests: ["food", "culture", "nature", "history"],
  travelStyle: "partner",
  companions: [
    { id: "c-valeria", name: "Valeria Monge", relation: "partner" },
    { id: "c-tomas", name: "Tomás Monge", relation: "child", age: 9 },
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
  homeAirports: [],
  interests: [],
  companions: [],
  loyalty: [],
};

export const ACCOUNTS: Account[] = [
  { userId: GONZALO.id, email: GONZALO.email, password: DEMO_PASSWORD },
  { userId: ALEX.id, email: ALEX.email, password: DEMO_PASSWORD },
];

/** Stelaris team members shown in member and premium flows. Photos pending (initials for now). */
export const ADVISOR = { name: "Laura", fullName: "Laura Pérez", role: "Your Stelaris advisor" };
export const AGENT = {
  name: "Ana",
  fullName: "Ana Ruiz",
  role: "Your Stelaris agent",
  availability: "Write any time, any day.",
};
