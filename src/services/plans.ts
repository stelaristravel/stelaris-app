"use client";
// plans service (mock). Paid plans switch on after the LLC + Florida Seller of Travel registration.
import type { Plan } from "@/lib/types";
import { useDemo } from "@/store/demo";
import { MESSAGES, request, sessionUserId, ServiceError, write } from "./core";

export const PLANS: { id: Plan; name: string; price: number; tagline: string; features: string[] }[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "Plan it yourself.",
    features: ["Trip planner and itinerary", "Partner links for hotels and flights", "Travel Wallet", "Trip reminders and alerts"],
  },
  {
    id: "member",
    name: "Member",
    price: 59.99,
    tagline: "Our team plans, quotes and books it. You approve everything.",
    features: ["Everything in Free", "A Stelaris advisor for each trip", "Proposals to approve or change", "Bookings filed in your Wallet"],
  },
  {
    id: "premium",
    name: "Premium",
    price: 199.99,
    tagline: "A dedicated agent for all your trips.",
    features: ["Everything in Member", "Your own Stelaris agent", "Messages across all trips", "Write any time, any day"],
  },
];

export const plansService = {
  /** Paid plans enabled? (Demo panel toggle; S11 = off) */
  paidEnabled: () => useDemo.getState().paidPlansEnabled,

  checkout: (plan: Exclude<Plan, "free">) =>
    request(
      (db) => {
        const uid = sessionUserId(db);
        write((s) => ({ users: s.users.map((u) => (u.id === uid ? { ...u, plan } : u)) }));
        return plan;
      },
      { network: true, latency: 1200 },
    ),

  notifyMe: () => request(() => true, { latency: 500 }),

  cancel: () =>
    request((db) => {
      const uid = sessionUserId(db);
      return write((s) => ({ users: s.users.map((u) => (u.id === uid ? { ...u, plan: "free" as Plan } : u)) }));
    }, { network: true }),
};

export { MESSAGES, ServiceError };
