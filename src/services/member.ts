"use client";
// member & premium service (mock), PROTOTYPE_SPEC §7-G. Decisions on proposal options, the response that moves the
// trip status, the advisor thread (M3) and the Premium agent thread (M4). Replies are simulated with timers.
import type { DecisionState, Message, Option, Trip, TripStatus } from "@/lib/types";
import { autoReply } from "@/lib/autoReply";
import { asksForPerson, withPerson } from "@/lib/handoff";
import { newId } from "@/lib/ids";
import { ADVISOR, AGENT } from "@/mocks/people";
import { makeNotifications, N } from "@/mocks/notifications";
import { destinationById } from "@/mocks/destinations";
import { useDb } from "@/store/db";
import { request, sessionUserId, ServiceError, write } from "./core";
import { KIND_LABEL } from "./trips";

/** The automatic reply to a message, 2 s later: it always says something else than the ones already there. */
const replyTo = (body: string, thread: Message[], from: "advisor" | "agent", author: string, tripId?: string): Message => ({
  id: newId("m"),
  from,
  author,
  auto: "reply",
  body: autoReply(body, thread.filter((m) => m.auto === "reply").map((m) => m.body)),
  at: new Date().toISOString(),
  ...(tripId ? { tripId } : {}),
});

/** The line in the thread that says who has the conversation from here on. */
const handoff = (to: "to_person" | "to_assistant", from: "advisor" | "agent", author: string, tripId?: string): Message => ({
  id: newId("m"),
  from,
  author,
  auto: to,
  body: to === "to_person" ? `You asked for ${author}. Automatic replies are off.` : "You're back with the automatic assistant.",
  at: new Date().toISOString(),
  ...(tripId ? { tripId } : {}),
});

/** What a message adds to the thread: itself and, if it asks for a person while the assistant has it, the hand-off. */
const sent = (msg: Message, thread: Message[], from: "advisor" | "agent", author: string) =>
  !withPerson(thread) && asksForPerson(msg.body) ? [...thread, msg, handoff("to_person", from, author, msg.tripId)] : [...thread, msg];

/** The thread with the assistant's reply, unless the person has it by then. */
const answered = (msg: Message, thread: Message[], from: "advisor" | "agent", author: string) =>
  withPerson(thread) ? thread : [...thread, replyTo(msg.body, thread, from, author, msg.tripId)];

/** The thread once `person` (or the assistant) takes it; the same one if they already had it. */
const passed = (person: boolean, thread: Message[], from: "advisor" | "agent", author: string, tripId?: string) =>
  withPerson(thread) === person ? thread : [...thread, handoff(person ? "to_person" : "to_assistant", from, author, tripId)];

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

  /** S3 / RV member: hand the trip to a Stelaris advisor. An automatic hello arrives ~4 s later (brief [A]). */
  sendToTeam: (tripId: string) =>
    request(
      (db) => {
        const trip = ownTrip(tripId);
        const uid = sessionUserId(db);
        const at = new Date().toISOString();
        const status: TripStatus = "request_received";
        patchTrip(tripId, (t) => ({ mode: "team", status, advisorName: ADVISOR.name, statusHistory: [...t.statusHistory, { status, at }] }));
        const city = destinationById(trip.destinationId)?.city ?? "your";
        later(4000, () => {
          const now = new Date();
          write((s) => ({
            trips: s.trips.map((t) =>
              t.id === tripId
                ? {
                    ...t,
                    messages: [
                      ...t.messages,
                      { id: newId("m"), from: "advisor", author: ADVISOR.name, auto: "notice", tripId, at: now.toISOString(), body: `Your ${city} trip is in. Is there anything your advisor should know before starting? Write it here.` },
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

  /** M3: the assistant replies after 2 s. Asking for an agent hands the conversation to the advisor (lib/handoff). */
  sendMessage: (tripId: string, body: string) =>
    request(
      (db) => {
        const trip = ownTrip(tripId);
        const me = db.users.find((u) => u.id === sessionUserId(db));
        const msg: Message = { id: newId("m"), from: "user", author: me?.firstName ?? "You", body: body.trim(), at: new Date().toISOString(), tripId };
        const advisor = trip.advisorName ?? ADVISOR.name;
        patchTrip(tripId, (t) => ({ messages: sent(msg, t.messages, "advisor", advisor) }));
        later(2000, () => patchTrip(tripId, (t) => ({ messages: answered(msg, t.messages, "advisor", advisor) })));
        return msg.id;
      },
      { network: true, latency: 300 },
    ),

  /** M3: [Talk to …] and [Back to the assistant]. */
  passTrip: (tripId: string, person: boolean) =>
    request(
      () => {
        const advisor = ownTrip(tripId).advisorName ?? ADVISOR.name;
        return patchTrip(tripId, (t) => ({ messages: passed(person, t.messages, "advisor", advisor, tripId) }));
      },
      { network: true, latency: 300 },
    ),

  /** The member has the conversation open: its messages and their notifications count as read. */
  markMessagesRead: (tripId: string) =>
    request(
      () =>
        write((s) => ({
          trips: s.trips.map((t) => (t.id === tripId ? { ...t, messagesReadAt: new Date().toISOString() } : t)),
          notifications: s.notifications.map((n) => (n.userId === s.sessionUserId && n.kind === "message" && n.link === `/trips/${tripId}/messages` ? { ...n, read: true } : n)),
        })),
      { latency: 0 },
    ),

  /** M4: the Premium agent thread, across all trips. */
  agentThread: () => request((db) => db.agentThread, { latency: 300 }),

  sendToAgent: (body: string) =>
    request(
      (db) => {
        const me = db.users.find((u) => u.id === sessionUserId(db));
        const msg: Message = { id: newId("m"), from: "user", author: me?.firstName ?? "You", body: body.trim(), at: new Date().toISOString() };
        write((s) => ({ agentThread: sent(msg, s.agentThread, "agent", AGENT.name) }));
        later(2000, () => write((s) => ({ agentThread: answered(msg, s.agentThread, "agent", AGENT.name) })));
        return msg.id;
      },
      { network: true, latency: 300 },
    ),

  /** M4: the same two buttons as `passTrip`. */
  passAgent: (person: boolean) =>
    request(() => write((s) => ({ agentThread: passed(person, s.agentThread, "agent", AGENT.name) })), { network: true, latency: 300 }),

  requestCall: () => request(() => true, { network: true, latency: 500 }),
};
