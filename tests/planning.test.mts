import assert from "node:assert/strict";
import { test } from "node:test";
import { agesAfterToggle, agesError, agesSummary, fitAges, missingAges } from "@/lib/ages";
import { PACE_HOURS, PACE_ORDER, nearestPace, paceHours, paceMaxMinutes, stepPace } from "@/lib/pace";
import { runItinerary } from "@/lib/itinerary";
import { activitiesFor, activityById } from "@/mocks/activities";
import { destinationById } from "@/mocks/destinations";
import { londonDraftTrip, santoriniTrip } from "@/mocks/trips";

test("every child needs an age before continuing", () => {
  assert.deepEqual(missingAges(undefined, 2), [0, 1]);
  assert.deepEqual(missingAges([4, null], 2), [1]);
  assert.deepEqual(missingAges([0, 17], 2), []);
  assert.deepEqual(missingAges([18, -1, 2.5], 3), [0, 1, 2]);
  assert.equal(missingAges([], 0).length, 0);
  assert.equal(agesError(0), null);
  assert.match(agesError(1)!, /age of 1 child/);
  assert.match(agesError(2)!, /ages of 2 children/);
});

test("ages follow the number of children and the saved child they belong to", () => {
  assert.deepEqual(fitAges([4, 9, 12], 2), [4, 9]);
  assert.deepEqual(fitAges([4], 3), [4, null, null]);
  assert.deepEqual(agesAfterToggle([9, 4], ["tomas"], [], 1), [4]);
  assert.equal(agesSummary([4, 9], 2), "ages 4 and 9");
  assert.equal(agesSummary([4, null], 2), "");
});

test("pace: ranges, slider points and the nearest one", () => {
  assert.deepEqual(PACE_HOURS, { relaxed: { from: 3, to: 4 }, balanced: { from: 5, to: 7 }, packed: { from: 8, to: 10 } });
  assert.deepEqual([3, 4, 5, 6, 7, 8, 10].map(nearestPace), ["relaxed", "relaxed", "balanced", "balanced", "packed", "packed", "packed"]);
  assert.deepEqual(PACE_ORDER.map(paceHours), ["Less than 4 hours", "5–7 hours", "8 hours or more"]);
  assert.equal(stepPace("relaxed", -1), "relaxed");
  assert.equal(stepPace("balanced", 1), "packed");
});

test("re-running keeps every chosen activity once, and rests within the pace when the days allow it", () => {
  for (const trip of [santoriniTrip(new Date("2026-12-28T12:00:00")), londonDraftTrip(new Date("2026-12-28T12:00:00"))]) {
    const all = activitiesFor(trip.destinationId);
    const days = runItinerary(trip, all, destinationById(trip.destinationId)!);
    const ids = days.flatMap((d) => d.items.flatMap((i) => (i.activityId ? [i.activityId] : [])));
    assert.equal(new Set(ids).size, ids.length, "no repeats");
    assert.deepEqual([...ids].sort(), [...trip.likedActivityIds].sort());
    for (const d of days) {
      const own = d.items.filter((i) => i.activityId);
      const minutes = own.reduce((m, i) => m + activityById(i.activityId!)!.durationMin, 0);
      assert.ok(own.length <= 1 || minutes <= paceMaxMinutes(trip.preferences.pace), `${trip.id} ${d.date}: ${minutes} min`);
    }
  }
});
