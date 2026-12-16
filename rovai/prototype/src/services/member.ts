"use client";
// member & premium service (mock), PROTOTYPE_SPEC §7-G. Decisions on proposal options, the response that moves the
// trip status, the advisor thread (M3) and the Premium agent thread (M4). Replies are simulated with timers.
import type { DecisionState, Message, Option, Trip, TripStatus } from "@/lib/types";
import { newId } from "@/lib/ids";
import { ADVISOR, AGENT } from "@/mocks/people";
import { makeNotifications, N } from "@/mocks/notifications";
import { destinationById } from "@/mocks/destinations";
import { useDb } from "@/store/db";
import { useDemo } from "@/store/demo";
import { request, sessionUserId, ServiceError, write } from "./core";
import { KIND_LABEL } from "./trips";

export const ADVISOR_REPLY = "Thanks — I'll update the car options today.";
const agentReplyWeekday = (name: string) => `Thanks, ${name}. I'm on it and I'll get back to you shortly.`;
const AGENT_REPLY_WEEKEND = `Thanks for your message. I'm out for the weekend and I'll reply first thing Monday at 9 AM ET.`;

function patchTrip(id: string, patch: (t: Trip) => Partial<Trip>): true {
  return write((s) => ({ trips: s.trips.map((t) => (t.id === id ? { ...t, ...patch(t) } : t)) }));
}
function ownTrip(id: string): Trip {
  const db = useDb.getState();
  const trip = db.trips.find((t) => t.id === id && t.ownerId === sessionUserId(db));
  if (!trip) throw new ServiceError("not_found", "We couldn't find that trip.");
  return trip;
}
const later = (ms: number, fn: () => void) => setTimeout(fn, ms);

/** One decision per group (brief [A]): deciding an option resets the other options of the same kind. */
export function groupDecision(options: Option[], kind: Option["kind"]): { state: DecisionState; option?: Option } {
  const decided = options.find((o) => o.kind === kind && o.state !== "pending");
  return decided ? { state: decided.state, option: decided } : { state: "pending" };
}
export function decisionCounts(options: Option[]) {
  const kinds = [...new Set(options.map((o) => o.kind))];
  const states = kinds.map((k) => groupDecision(options, k).state);
  return {
    groups: kinds.length,
    approved: states.filter((s) => s === "approved").length,
    changes: states.filter((s) => s === "changes_requested").length,
    pending: states.filter((s) => s === "pending").length,
  };
}

/** What one option costs for the whole trip (per-night and per-day prices × nights). */
export function optionTotal(o: Option, nights: number) {
  return o.unit === "total" ? o.price : o.price * Math.max(1, nights);
}

/** The options the traveler approved (one per group) and what they add up to. */
export function approvedSummary(options: Option[], nights: number) {
  const kinds = [...new Set(options.map((o) => o.kind))];
  const approved = kinds.map((k) => groupDecision(options, k)).filter((g) => g.state === "approved").map((g) => g.option!);
  const changes = kinds.map((k) => groupDecision(options, k)).filter((g) => g.state === "changes_requested").map((g) => g.option!);
  return { approved, changes, total: approved.reduce((sum, o) => sum + optionTotal(o, nights), 0) };
}

/** Does the option's price cover everyone on the trip? `undefined` when the option doesn't say. */
export function coverage(o: Option, travelers: { adults: number; children: number }) {
  if (!o.covers) return undefined;
  const covered = o.covers.adults + o.covers.children;
  const needed = travelers.adults + travelers.children;
  return { ok: o.covers.adults >= travelers.adults && o.covers.children >= travelers.children, covered, needed };
}

export const memberService = {
  /** Approve / request changes / undo (back to pending). Local-first, instant. */
  decide: (tripId: string, optionId: string, state: DecisionState, note?: string) =>
    request(
      () => {
        const trip = ownTrip(tripId);
        if (!trip.proposal) throw new ServiceError("not_found", "There's no proposal to review yet.");
        const target = trip.proposal.options.find((o) => o.id === optionId);
        if (!target) throw new ServiceError("not_found", "We couldn't find that option.");
        return patchTrip(tripId, (t) => ({
          proposal: {
            ...t.proposal!,
            options: t.proposal!.options.map((o) =>
              o.id === optionId
                ? { ...o, state, note: state === "changes_requested" ? note?.trim() : undefined }
                : o.kind === target.kind && state !== "pending"
                  ? { ...o, state: "pending" as const, note: undefined }
                  : o,
            ),
          },
        }));
      },
      { latency: 150 },
    ),

  /** M2 [Send response]: changes requested → `changes_requested`, all approved → `booking`. Posts a summary. */
  sendResponse: (tripId: string) =>
    request(
      (db) => {
        const trip = ownTrip(tripId);
        const options = trip.proposal?.options ?? [];
        const c = decisionCounts(options);
        if (!options.length || c.pending > 0) throw new ServiceError("invalid", "Decide on every option first.");
        const status: TripStatus = c.changes > 0 ? "changes_requested" : "booking";
        const me = db.users.find((u) => u.id === sessionUserId(db));
        const kinds = [...new Set(options.map((o) => o.kind))];
        const approved = kinds.filter((k) => groupDecision(options, k).state === "approved").map((k) => KIND_LABEL[k].toLowerCase());
        const changes = kinds
          .map((k) => groupDecision(options, k))
          .filter((g) => g.state === "changes_requested")
          .map((g) => `${KIND_LABEL[g.option!.kind].toLowerCase()} (“${g.option!.note}”)`);
        const body = [approved.length ? `Approved: ${approved.join(", ")}.` : "", changes.length ? `Changes: ${changes.join(", ")}.` : ""].filter(Boolean).join(" ");
        const at = new Date().toISOString();
        const msg: Message = { id: newId("m"), from: "user", author: me?.firstName ?? "You", body, at, tripId };
        patchTrip(tripId, (t) => ({ status, statusHistory: [...t.statusHistory, { status, at }], messages: [...t.messages, msg] }));
        return status;
      },
      { network: true, latency: 900 },
    ),

  /** S3 / RV member: hand the trip to a Rovai advisor. Laura says hello ~4 s later (brief [A]). */
  sendToRovai: (tripId: string) =>
    request(
      (db) => {
        const trip = ownTrip(tripId);
        const uid = sessionUserId(db);
        const at = new Date().toISOString();
        const status: TripStatus = "request_received";
        patchTrip(tripId, (t) => ({ mode: "rovai", status, advisorName: ADVISOR.name, statusHistory: [...t.statusHistory, { status, at }] }));
        const city = destinationById(trip.destinationId)?.city ?? "your";
        const me = db.users.find((u) => u.id === uid);
        later(4000, () => {
          const now = new Date();
          write((s) => ({
            trips: s.trips.map((t) =>
              t.id === tripId
                ? {
                    ...t,
                    messages: [
                      ...t.messages,
                      { id: newId("m"), from: "advisor", author: ADVISOR.name, tripId, at: now.toISOString(), body: `Hi ${me?.firstName ?? "there"}, I'm ${ADVISOR.name}. I'll plan your ${city} trip. Anything I should know before I start?` },
                    ],
                  }
                : t,
            ),
            notifications: [
              ...makeNotifications(uid, now, [N.message(ADVISOR.name, `/trips/${tripId}/messages`, 0)]).map((n) => ({ ...n, id: `${n.id}-${now.getTime()}` })),
              ...s.notifications,
            ],
          }));
        });
        return true;
      },
      { network: true, latency: 600 },
    ),

  /** M3: send to the trip's advisor; a mock reply arrives after 2 s (spec copy). */
  sendMessage: (tripId: string, body: string) =>
    request(
      (db) => {
        const trip = ownTrip(tripId);
        const me = db.users.find((u) => u.id === sessionUserId(db));
        const msg: Message = { id: newId("m"), from: "user", author: me?.firstName ?? "You", body: body.trim(), at: new Date().toISOString(), tripId };
        patchTrip(tripId, (t) => ({ messages: [...t.messages, msg] }));
        const advisor = trip.advisorName ?? ADVISOR.name;
        later(2000, () =>
          patchTrip(tripId, (t) => ({
            messages: [...t.messages, { id: newId("m"), from: "advisor", author: advisor, body: ADVISOR_REPLY, at: new Date().toISOString(), tripId }],
          })),
        );
        return msg.id;
      },
      { network: true, latency: 300 },
    ),

  /** M4: the Premium agent thread, across all trips. */
  agentThread: () => request((db) => db.agentThread, { latency: 300 }),

  sendToAgent: (body: string, weekend = useDemo.getState().weekend) =>
    request(
      (db) => {
        const me = db.users.find((u) => u.id === sessionUserId(db));
        const msg: Message = { id: newId("m"), from: "user", author: me?.firstName ?? "You", body: body.trim(), at: new Date().toISOString() };
        write((s) => ({ agentThread: [...s.agentThread, msg] }));
        later(2000, () =>
          write((s) => ({
            agentThread: [
              ...s.agentThread,
              { id: newId("m"), from: "agent", author: AGENT.name, body: weekend ? AGENT_REPLY_WEEKEND : agentReplyWeekday(me?.firstName ?? "there"), at: new Date().toISOString() },
            ],
          })),
        );
        return msg.id;
      },
      { network: true, latency: 300 },
    ),

  requestCall: () => request(() => true, { network: true, latency: 500 }),
};
