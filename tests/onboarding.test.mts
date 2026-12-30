import assert from "node:assert/strict";
import { test } from "node:test";
import { ageToday, companionAge, draftErrors, isMinor, newDraft, toDraft, toInput, withRelation } from "@/lib/companions";
import { rowChanges, rowErrors, type CompanionRow } from "@/features/onboarding/lib/companionRows";
import { MAX_HOME_AIRPORTS, toggleAirport } from "@/lib/homeAirports";
import type { Companion } from "@/lib/types";

const saved = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => void saved.set(k, v),
    removeItem: (k: string) => void saved.delete(k),
  },
});
const { onboardingService } = await import("@/features/onboarding/service/onboarding");
const { usersService } = await import("@/services/users");
const { freshDraft } = await import("@/services/wizard");
const { openDemo } = await import("@/store/world");
const { ensureSeeded } = await import("@/store/actions");
const { useDb } = await import("@/store/db");

const today = "2026-12-30";
const mia: Companion = { id: "mia", name: "Mia", relation: "friend", age: 9, ageOn: "2026-03-10" };
const row = (r: Partial<CompanionRow>): CompanionRow => ({ key: r.id ?? "new", name: "", relation: "friend", age: "adult", ...r });

test("anyone under 18 has an age, whatever the relation, and it grows with them", () => {
  assert.equal(isMinor(mia, today), true);
  assert.equal(ageToday(mia, "2027-03-09"), 9);
  assert.equal(ageToday(mia, "2027-03-10"), 10);
  assert.equal(ageToday(mia, "2035-03-10"), undefined); // turned 18
  assert.equal(ageToday({ age: 0, ageOn: today }, today), 0);
  assert.equal(isMinor({}, today), false);
  assert.equal(companionAge(mia, today), "9 years old");
  assert.equal(companionAge({}, today), undefined);
});

test("a child has to be given an age, and the others start as adults", () => {
  assert.equal(newDraft("child").age, "");
  assert.equal(newDraft("friend").age, "adult");
  assert.deepEqual(draftErrors({ name: " Leo Diaz ", relation: "child", age: "" }), { age: "Choose Leo's age." });
  assert.deepEqual(draftErrors({ name: "", relation: "child", age: "" }), { name: "Enter their name.", age: "Choose their age." });
  assert.deepEqual(draftErrors({ name: "Leo", relation: "child", age: "adult" }), {}); // a grown-up child
  // Only the starting answer follows the relation.
  assert.equal(withRelation(newDraft("friend"), "child").age, "");
  assert.equal(withRelation(newDraft("child"), "family").age, "adult");
  assert.equal(withRelation({ name: "", relation: "child", age: "7" }, "family").age, "7");
  assert.deepEqual(toInput({ name: " Leo ", relation: "family", age: "0" }), { name: "Leo", relation: "family", age: 0 });
  assert.equal(toInput({ name: "Leo", relation: "family", age: "adult" }).age, undefined);
});

test("onboarding: blank rows are ignored, and half-filled ones say what's missing", () => {
  assert.deepEqual(rowErrors([row({ key: "a" }), row({ key: "b", relation: "child", age: "" }), row({ key: "c", name: "Leo" })]), {});
  assert.deepEqual(rowErrors([row({ key: "a", age: "7" }), row({ key: "b", name: "Leo", relation: "child", age: "" })]), {
    a: { name: "Enter their name." },
    b: { age: "Choose Leo's age." },
  });
  assert.deepEqual(Object.keys(rowErrors([row({ id: "mia" })])), ["mia"]); // clearing a saved name isn't removing them
});

test("onboarding: only what changed is saved", () => {
  const same = { ...toDraft(mia, today), key: "mia" };
  assert.deepEqual(rowChanges([same, row({ key: "x" })], [mia], today), { removed: [], changed: [], added: [] });
  assert.deepEqual(rowChanges([{ ...same, age: "10" }, row({ name: "Leo", age: "3" })], [mia, { ...mia, id: "old" }], today), {
    removed: ["old"],
    changed: [{ id: "mia", input: { name: "Mia", relation: "friend", age: 10 } }],
    added: [{ name: "Leo", relation: "friend", age: 3 }],
  });
});

test("the demo keeps the answers, and the next trip starts from them", async () => {
  openDemo();
  ensureSeeded();
  const me = () => useDb.getState().users.find((u) => u.id === useDb.getState().sessionUserId)!;
  await onboardingService.savePace("packed");
  assert.equal(freshDraft(me()).pace, "packed");
  assert.equal(freshDraft({ ...me(), pace: undefined }).pace, "balanced");

  const before = me().companions;
  await onboardingService.saveCompanions("solo", [], today);
  assert.equal(me().companions.length, before.length); // hidden, not removed
  const rows = await onboardingService.saveCompanions("friends", [row({ name: "Leo", age: "12" })], today);
  assert.equal((await onboardingService.saveCompanions("friends", rows, today)).length, 1); // back and Continue again: nobody twice
  assert.deepEqual(me().companions.map((c) => [c.name, c.age]), [["Leo", 12]]);
  assert.ok(me().companions[0].ageOn);

  // Editing the name doesn't restart the age.
  const { id, ageOn } = me().companions[0];
  await usersService.updateCompanion(id, { name: "Leo D", relation: "friend", age: 12 });
  assert.deepEqual([me().companions[0].name, me().companions[0].ageOn], ["Leo D", ageOn]);
});

test("several airports: kept in order, up to five, and tapping one again removes it", () => {
  assert.deepEqual(toggleAirport(["MIA"], "FLL"), ["MIA", "FLL"]);
  assert.deepEqual(toggleAirport(["MIA", "FLL"], "MIA"), ["FLL"]);
  const five = ["MIA", "FLL", "PBI", "RSW", "TPA"];
  assert.equal(five.length, MAX_HOME_AIRPORTS);
  assert.deepEqual(toggleAirport(five, "MCO"), five);
  assert.deepEqual(toggleAirport(five, "PBI"), ["MIA", "FLL", "RSW", "TPA"]);
});

test("data saved by an earlier version keeps its airport", async () => {
  const user = (extra: object) => ({ id: "u", firstName: "Ana", lastName: "R", email: "a@b.co", plan: "free", interests: [], companions: [], loyalty: [], ...extra });
  for (const [version, extra, expected] of [[1, { homeAirport: "MIA" }, ["MIA"]], [2, { homeAirport: "BOG" }, ["BOG"]], [2, {}, []]] as const) {
    saved.set("rovai-db", JSON.stringify({ version, state: { seeded: true, sessionUserId: "u", users: [user(extra)] } }));
    openDemo();
    const me = useDb.getState().users[0];
    assert.deepEqual(me.homeAirports, expected);
    assert.equal("homeAirport" in me, false);
  }
});

test("data saved under the first brand opens as Stelaris", () => {
  const trip = { id: "t", mode: "rovai", hotel: { partner: "Rovai" } };
  const doc = { id: "d", addedBy: "rovai", issuedBy: "Rovai partner insurer" };
  const accounts = [{ userId: "u", email: "a@b.co", password: "rovai-demo" }];
  saved.set("rovai-db", JSON.stringify({ version: 3, state: { seeded: true, users: [], trips: [trip], docs: [doc], accounts } }));
  openDemo();
  const db = useDb.getState();
  assert.deepEqual([db.trips[0].mode, db.trips[0].hotel?.partner], ["team", "Stelaris"]);
  assert.deepEqual([db.docs[0].addedBy, db.docs[0].issuedBy], ["team", "Stelaris partner insurer"]);
  assert.equal(db.accounts[0].password, "stelaris-demo");
});
