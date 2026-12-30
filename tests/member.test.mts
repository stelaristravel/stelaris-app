import assert from "node:assert/strict";
import { test } from "node:test";
import { searchAirports } from "@/lib/airportSearch";
import { needsMember, unreadFromTeam } from "@/lib/attention";
import { autoReply, topicOf } from "@/lib/autoReply";
import { typeFromName } from "@/lib/docType";
import { asksForPerson, lastWritten, withPerson } from "@/lib/handoff";
import { hotelCountries, hotelsIn } from "@/lib/hotels";
import { docNameFor, foldersOf, personKey, travelsOn, type People } from "@/lib/people";
import type { Message, Trip, WalletDoc } from "@/lib/types";
import { AIRPORTS, SUGGESTED_AIRPORTS } from "@/mocks/airports";
import { DESTINATIONS } from "@/mocks/destinations";

test("automatic replies fit the message, vary, and promise nothing", () => {
  assert.equal(topicOf("Can we get a quieter hotel?"), "hotel");
  assert.equal(topicOf("quiero cancelar el hotel"), "cancel");
  assert.equal(topicOf("El color azul"), "other");
  const seen: string[] = [];
  for (let i = 0; i < 5; i++) seen.push(autoReply("Is the hotel ok?", seen));
  assert.equal(new Set(seen).size, 5);
  assert.ok(seen.every((r) => !/\b(I'll|I will|today|tomorrow|soon|minutes)\b/i.test(r)));
});

const msg = (from: string, at: string, auto?: string) => ({ id: at, from, at, auto, author: "", body: "" }) as unknown as Message;
const team = (over: Partial<Trip>) => ({ mode: "rovai", status: "planning", messages: [], ...over }) as unknown as Trip;

test("Trips dot: a message until read or answered, a proposal until decided", () => {
  const messages = [msg("user", "2026-12-01"), msg("advisor", "2026-12-02")];
  assert.equal(unreadFromTeam(team({ messages })), 1);
  assert.equal(needsMember(team({ messages })), "message");
  assert.equal(needsMember(team({ messages, messagesReadAt: "2026-12-03" })), null);
  assert.equal(needsMember(team({ messages: [...messages, msg("user", "2026-12-03")] })), null);
  assert.equal(needsMember(team({ messages: [msg("advisor", "2026-12-04", "reply")] })), null);
  assert.equal(needsMember(team({ messages: [], status: "ready_for_review" })), "proposal");
  assert.equal(needsMember(team({ messages, status: "completed" })), null);
  assert.equal(needsMember(team({ messages, mode: "self" as Trip["mode"] })), null);
});

test("asking for an agent, in English or Spanish", () => {
  for (const yes of ["agente", "Agent", "AGENTE!", "quiero un agente real", "Can I talk to a person?", "hablar con alguien por favor", "quiero hablar con mi asesora", "a human please", "No, agente", "No me sirve, quiero un agente"])
    assert.ok(asksForPerson(yes), yes);
  for (const no of ["", "Is the hotel ok?", "somos 2 personas", "a table for one person", "My advisor sent two hotels", "I don't need an agent", "no quiero hablar con un agente", "sin agente", "la agencia", "urgente"])
    assert.ok(!asksForPerson(no), no);
});

test("the last hand-off says who has the conversation, and it isn't news or a preview", () => {
  const m = (at: string, auto?: string) => msg("advisor", at, auto);
  const asked = [msg("user", "2026-12-01"), m("2026-12-02", "to_person")];
  assert.equal(withPerson([]), false);
  assert.equal(withPerson(asked), true);
  assert.equal(withPerson([...asked, m("2026-12-03", "to_assistant")]), false);
  assert.equal(lastWritten(asked)?.at, "2026-12-01");
  assert.equal(lastWritten([]), undefined);
  assert.equal(unreadFromTeam(team({ messages: asked })), 0);
});

test("hotels by country: five each, own https pages, every destination covered", () => {
  const all = hotelCountries().flatMap((c) => {
    assert.equal(hotelsIn(c).length, 5, c);
    assert.ok(AIRPORTS.some((a) => a.country === c), c);
    return hotelsIn(c);
  });
  assert.equal(new Set(all.map((h) => h.url)).size, all.length);
  for (const h of all) {
    const u = new URL(h.url);
    assert.ok(u.protocol === "https:" && !u.search, h.url);
    assert.ok(!/(^|\.)(google|booking|expedia|tripadvisor|agoda|hotels)\.com$/.test(u.hostname), h.url);
  }
  for (const d of DESTINATIONS) assert.equal(hotelsIn(d.countryCode, d.city)[0]?.city, d.city, d.city);
  assert.deepEqual(hotelsIn("ZZ"), []);
});

test("airports: by country in English or Spanish, city, name and code, without accents", () => {
  const codes = (q: string) => searchAirports(AIRPORTS, q).map((a) => a.code);
  assert.ok(codes("Argentina").includes("EZE") && codes("Argentina").includes("AEP"));
  assert.ok(codes("Argentina").every((c) => AIRPORTS.find((a) => a.code === c)!.country === "AR"));
  assert.ok(codes("españa").includes("MAD") && codes("spain").includes("BCN"));
  assert.deepEqual(codes("ezeiza"), ["EZE"]);
  assert.equal(codes("bogota")[0], "BOG");
  assert.equal(codes("mia")[0], "MIA");
  assert.ok(codes("buenos aires").length === 2);
  assert.deepEqual(codes("qwerty"), []);
  assert.equal(new Set(AIRPORTS.map((a) => a.code)).size, AIRPORTS.length);
  assert.equal(AIRPORTS[0].code, "MIA");
  assert.equal(SUGGESTED_AIRPORTS.length, 14);
});

test("document type from the file name", () => {
  const cases: [string, string | null][] = [
    ["my-id-card.jpg", "id"], ["ID.png", "id"], ["DNI frente.jpg", "id"], ["Cédula.pdf", "id"], ["drivers_license.jpg", "id"],
    ["pasaporte.jpg", "passport"], ["bp-AA124.pdf", "boarding_pass"], ["visa.pdf", "visa"], ["IMG_2048.jpg", null], ["holiday.jpg", null], ["video.png", null],
  ];
  for (const [name, type] of cases) assert.equal(typeFromName(name), type, name);
});

const people: People = { name: "Ana Test", companions: [{ id: "c1", name: "Luis Test" }, { id: "c2", name: "Mia Test" }] as People["companions"] };
const doc = (id: string, holder: string, personId?: string, tripId?: string) => ({ id, title: "Passport", type: "passport", holder, personId, tripId }) as WalletDoc;

test("documents are grouped under each person", () => {
  const docs = [doc("1", "Ana Test"), doc("2", "L. Test", "c1"), doc("3", "Zoe"), doc("4", "luis test"), doc("5", "zoe "), doc("6", "Luis Test", "gone")];
  const folders = foldersOf(docs, people);
  assert.deepEqual(folders.map((f) => [f.name, f.docs.map((d) => d.id).join("")]), [["Ana Test", "1"], ["Luis Test", "246"], ["Mia Test", ""], ["Zoe", "35"]]);
  assert.equal(personKey(doc("7", ""), people), "me");
  assert.equal(docNameFor(docs[0], people), "Passport");
  assert.equal(docNameFor(docs[1], people), "Luis's Passport");
});

test("a companion's passport only matters on trips they're on", () => {
  const trip = { id: "t", travelers: { adults: 2, children: 0, companionIds: ["c1"] } } as unknown as Trip;
  assert.ok(travelsOn(doc("1", "Ana Test"), trip, people));
  assert.ok(travelsOn(doc("2", "Luis Test", "c1"), trip, people));
  assert.ok(!travelsOn(doc("3", "Mia Test", "c2"), trip, people));
  assert.ok(travelsOn(doc("4", "Zoe", undefined, "t"), trip, people));
});
