import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { googleDirections, placeFor } from "@/lib/directions";
import { activityToRate, feedbackKey, remainingStops } from "@/lib/feedback";
import { passNoticeText } from "@/lib/passNotification";
import { flightToday } from "@/lib/travel";
import type { Activity, ItineraryItem, WalletDoc } from "@/lib/types";
import { ACTIVITIES } from "@/mocks/activities";
import { destinationById } from "@/mocks/destinations";
import { santoriniTrip } from "@/mocks/trips";

const activities = new Map<string, Activity>(ACTIVITIES.map((a) => [a.id, a]));
const trip = { ...santoriniTrip(new Date("2026-12-28T12:00:00")), status: "traveling" as const };
const last = trip.itinerary.at(-1)!;

test("Total trip has the attractions of every day, and drops them as they end", () => {
  const all = remainingStops(trip.itinerary, activities, "2027-01-01", "09:00");
  assert.deepEqual(all.map((s) => s.item.activityId).sort(), [...trip.likedActivityIds].sort());
  assert.ok(new Set(all.map((s) => s.dayIndex)).size > 1);
  assert.equal(remainingStops(trip.itinerary, activities, last.date, "23:59").length, 0);
  assert.equal(remainingStops([], activities, last.date, "09:00").length, 0);
});

test("rating: only the latest activity, only after it ended, and never twice", () => {
  const day = trip.itinerary.find((d) => d.items.some((i) => i.activityId))!;
  assert.equal(activityToRate(trip, activities, day.date, "00:01"), null);
  const ask = activityToRate(trip, activities, day.date, "23:59")!;
  assert.ok(ask.item.activityId);
  assert.equal(activityToRate({ ...trip, status: "planned" }, activities, day.date, "23:59"), null);
  const feedback = { [feedbackKey(ask.item)]: { stars: 4, at: "2027-05-21T20:00:00Z" } } as unknown as typeof trip.feedback;
  assert.equal(activityToRate({ ...trip, feedback }, activities, day.date, "23:59"), null);
});

test("directions: a place a driver understands, or nothing", () => {
  const dest = destinationById("santorini")!;
  const item = trip.itinerary.flatMap((d) => d.items).find((i) => i.activityId)!;
  const place = placeFor(item, activities.get(item.activityId!), dest, trip.hotel)!;
  assert.ok(place.exact && place.address.includes(dest.country));
  assert.equal(placeFor({ id: "x", kind: "free", title: "Free time", time: "15:00" } as ItineraryItem, undefined, dest), null);
  assert.equal(placeFor({ id: "x", kind: "flight", title: "Arrival", time: "15:00" } as ItineraryItem, undefined, dest), null);
  assert.equal(googleDirections("Oía & Fira"), "https://www.google.com/maps/dir/?api=1&destination=O%C3%ADa%20%26%20Fira");
});

const flight = last.items.find((i) => i.kind === "flight" && i.code)!;
const pass = { type: "boarding_pass", meta: { Flight: flight.code!, Gate: "A3" }, numberFull: "SECRET", holder: "Test Person" } as unknown as WalletDoc;

test("boarding pass: only on the day of the flight, with the pass, until it leaves", () => {
  assert.equal(flightToday([trip], [pass], last.date, "00:01")?.code, flight.code);
  assert.equal(flightToday([trip], [], last.date, "00:01"), null);
  assert.equal(flightToday([trip], [pass], trip.itinerary[1].date, "00:01"), null);
  assert.equal(flightToday([trip], [pass], last.date, "23:59"), null);
});

test("the notification never shows the name or the confirmation on the lock screen", () => {
  const { title, body } = passNoticeText(pass);
  assert.ok(!/SECRET|Test Person/.test(title + body));
});

test("tapping the notification opens the pass, and only pages of this app", async () => {
  const run = async (url: unknown, windows: { focus(): Promise<void>; navigate(u: string): Promise<void> }[]) => {
    const on: Record<string, (e: unknown) => void> = {};
    const opened: string[] = [];
    const self = {
      addEventListener: (n: string, f: (e: unknown) => void) => (on[n] = f),
      location: { origin: "https://app.test" },
      clients: { matchAll: async () => windows, openWindow: async (u: string) => void opened.push(u) },
    };
    vm.runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), { self, URL });
    let work: Promise<unknown> = Promise.resolve();
    on.notificationclick({ notification: { close() {}, data: { url } }, waitUntil: (p: Promise<unknown>) => (work = p) });
    await work;
    return opened;
  };
  const moved: string[] = [];
  const ok = { focus: async () => {}, navigate: async (u: string) => void moved.push(u) };
  const stuck = { focus: async () => {}, navigate: async () => Promise.reject(new Error("no")) };
  assert.deepEqual(await run("/wallet/a?gate=1", []), ["https://app.test/wallet/a?gate=1"]);
  assert.deepEqual(await run("/wallet/a?gate=1", [ok]), []);
  assert.deepEqual(moved, ["https://app.test/wallet/a?gate=1"]);
  assert.deepEqual(await run("/wallet/a?gate=1", [stuck]), ["https://app.test/wallet/a?gate=1"]);
  assert.deepEqual(await run("https://evil.test", []), []);
});
