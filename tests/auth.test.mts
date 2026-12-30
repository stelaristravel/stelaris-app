import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { accessRedirect, isPublicPath, safeNext, withNext } from "@/lib/accessRoutes";
import { sessionCookieOptions } from "@/lib/supabase/cookies";
import { strength } from "@/features/auth/lib/password";
import { TERMS_VERSION, termsStatus } from "@/features/auth/lib/terms";
import type { RealAccount } from "@/store/world";
import { emailSchema, newPasswordSchema, signInSchema, signUpSchema } from "@/features/auth/schemas/auth";

// The simulated databases live in localStorage: a plain map stands in for it. Loaded after it exists.
const saved = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => saved.get(k) ?? null,
    setItem: (k: string, v: string) => void saved.set(k, v),
    removeItem: (k: string) => void saved.delete(k),
  },
});
const { hidesAccount, toServiceError } = await import("@/features/auth/lib/errors");
const { openAccount, openDemo, useWorld } = await import("@/store/world");
const { wizardService } = await import("@/services/wizard");
const { useDb, writeDb } = await import("@/store/db");
const { setDemo, useDemo } = await import("@/store/demo");
const { ensureSeeded } = await import("@/store/actions");
const { authService } = await import("@/features/auth/service/auth");

test("after signing in, people only go to pages of this site", () => {
  assert.equal(safeNext("/trips/abc?tab=bookings#day-2"), "/trips/abc?tab=bookings#day-2");
  for (const bad of [null, undefined, "", "trips", "https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "\\\\evil.com", "/..//evil.com", "/.//evil.com", "javascript:alert(1)", "@evil.com"]) {
    assert.equal(safeNext(bad), "/", String(bad));
  }
  // Pages that would send them back again.
  for (const loop of ["/welcome", "/sign-in?next=/trips", "/auth/confirm?token_hash=x"]) assert.equal(safeNext(loop), "/", loop);
  assert.equal(withNext("/welcome", "/trips?tab=past"), "/welcome?next=%2Ftrips%3Ftab%3Dpast");
  assert.equal(withNext("/welcome", "/"), "/welcome");
});

test("signed out goes to Welcome and remembers the page; signed in skips the access screens", () => {
  assert.equal(accessRedirect("/", "", false), "/welcome");
  assert.equal(accessRedirect("/trips", "?tab=past", false), "/welcome?next=%2Ftrips%3Ftab%3Dpast");
  assert.equal(accessRedirect("/onboarding/1", "", false), "/welcome?next=%2Fonboarding%2F1");
  assert.equal(accessRedirect("/reset-password", "", false), "/forgot-password?link=expired");
  for (const open of ["/welcome", "/sign-in", "/sign-up", "/forgot-password", "/confirm-email", "/legal/terms", "/auth/confirm", "/dev/screens"]) {
    assert.equal(accessRedirect(open, "", false), null, open);
  }
  assert.equal(accessRedirect("/sign-in", "?next=%2Fwallet", true), "/wallet");
  assert.equal(accessRedirect("/welcome", "?next=%2F%2Fevil.com", true), "/");
  assert.equal(accessRedirect("/reset-password", "", true), null);
  assert.equal(accessRedirect("/trips", "", true), null);
  assert.equal(isPublicPath("/sign-in-later"), false);
});

test("terms: new from Google, up to date, or accepted in an older version", () => {
  const consent = (document: string, version = TERMS_VERSION) => ({ document, version });
  assert.equal(termsStatus([]), "new");
  assert.equal(termsStatus([consent("terms"), consent("privacy")]), "ok");
  assert.equal(termsStatus([consent("terms")]), "updated");
  assert.equal(termsStatus([consent("terms", "2020-01"), consent("privacy", "2020-01")]), "updated");
});

test("forms explain what to fix", () => {
  const first = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
    Object.fromEntries([...(r.error?.issues ?? [])].reverse().map((i) => [i.path[0], i.message]));
  assert.deepEqual(first(signUpSchema.safeParse({ firstName: " ", lastName: "", email: "jordan@", password: "short", consent: false })), {
    firstName: "Enter your first name.",
    lastName: "Enter your last name.",
    email: "Enter a full email address, like name@example.com.",
    password: "Use at least 8 characters.",
    consent: "Agree to the Terms and Privacy Policy to continue.",
  });
  assert.deepEqual(first(signInSchema.safeParse({ email: "", password: "", remember: true })), { email: "Enter your email.", password: "Enter your password." });
  assert.equal(emailSchema.parse({ email: " ana@example.com " }).email, "ana@example.com");
  assert.equal(signInSchema.parse({ email: "a@b.co", password: " spaces kept ", remember: false }).password, " spaces kept ");
  assert.deepEqual(first(newPasswordSchema.safeParse({ password: "long enough", confirm: "other" })), { confirm: "The passwords don't match." });
  assert.equal(newPasswordSchema.safeParse({ password: "x".repeat(73), confirm: "x".repeat(73) }).success, false);
  assert.deepEqual([strength("").score, strength("abc").score, strength("abcdefgh").score, strength("abcdefgh1234!").score], [0, 1, 2, 3]);
});

test("Supabase errors become clear ones, and none tells whether an email has an account", () => {
  assert.equal(toServiceError({ code: "invalid_credentials" }).code, "auth");
  assert.equal(toServiceError({ code: "email_not_confirmed" }).code, "unconfirmed");
  assert.equal(toServiceError({ code: "over_request_rate_limit" }).code, "rate_limited");
  assert.equal(toServiceError({ name: "AuthRetryableFetchError" }).code, "offline");
  assert.equal(toServiceError({ name: "AuthSessionMissingError" }).code, "expired");
  assert.equal(toServiceError({ code: "something_new", message: "internal detail" }).message, "Something went wrong.");
  assert.equal(hidesAccount({ code: "over_email_send_rate_limit" }), true);
  assert.equal(hidesAccount({ code: "over_request_rate_limit" }), false);
});

test("Remember me off: the session cookie has no end date, and can still be deleted", () => {
  assert.equal(sessionCookieOptions({ path: "/", maxAge: 100 }, true).maxAge, undefined);
  assert.equal(sessionCookieOptions({ path: "/", maxAge: 100 }, false).maxAge, 100);
  assert.equal(sessionCookieOptions({ path: "/", maxAge: 0 }, true).maxAge, 0);
});

const account = (id: string, profile: Partial<RealAccount["profile"]> = {}): RealAccount => ({
  id,
  email: `${id}@example.com`,
  plan: "free",
  terms: "ok",
  onboarded: true,
  profile: { firstName: id, lastName: "Test", homeAirports: [], interests: [], companions: [], ...profile },
});

beforeEach(() => {
  saved.clear();
  openDemo();
  ensureSeeded();
});

test("each real account has its own data, apart from the demo's and from each other's", async () => {
  assert.ok(useDb.getState().trips.length > 0);
  setDemo({ today: "2027-05-21" });

  openAccount(account("ana"));
  assert.deepEqual(useDb.getState().users.map((u) => u.id), ["ana"]);
  assert.deepEqual([useDb.getState().trips, useDb.getState().docs, useDb.getState().accounts], [[], [], []]);
  assert.equal(useDb.getState().sessionUserId, "ana");
  assert.equal(useDemo.getState().today, null); // the demo's date doesn't follow her
  writeDb((s) => ({ wizard: { destinationId: "london" } as never, users: s.users.map((u) => ({ ...u, homeAirports: ["MIA"], taste: { liked: ["london"], skipped: [] } })) }));

  openAccount(account("leo"));
  assert.equal(useDb.getState().wizard ?? null, null);
  assert.deepEqual(useDb.getState().users.map((u) => u.id), ["leo"]);

  openAccount(null);
  assert.deepEqual([useDb.getState().sessionUserId, useDb.getState().users], [null, []]);

  // Coming back keeps what she did, and shows one welcome, not one per visit.
  // Her profile comes from Supabase, also when she changed it on another device.
  openAccount({ ...account("ana", { homeAirports: ["BOG", "MDE"] }), email: "new@example.com" });
  assert.deepEqual(useDb.getState().users[0].homeAirports, ["BOG", "MDE"]);
  assert.deepEqual(useDb.getState().users[0].taste?.liked, ["london"]);

  // A page that writes while the account is still loading waits for it: the demo's data stays as it was.
  openDemo();
  const demoBefore = saved.get("rovai-db");
  useWorld.setState({ demo: false, open: false });
  const writing = wizardService.start("lisbon");
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(saved.get("rovai-db"), demoBefore);
  openAccount({ ...account("ana"), email: "new@example.com" });
  await writing;
  assert.equal(useDb.getState().wizard?.destinationId, "lisbon");
  assert.equal(saved.get("rovai-db"), demoBefore);
  assert.equal(useDb.getState().users[0].email, "new@example.com");
  assert.equal(useDb.getState().notifications.length, 1);

  openDemo();
  assert.ok(useDb.getState().trips.length > 0);
  assert.ok(useDb.getState().users.every((u) => u.id !== "ana" && u.id !== "leo"));
  assert.equal(useDemo.getState().today, "2027-05-21");
});

test("without Supabase the demo accounts still work", async () => {
  assert.equal(useWorld.getState().demo, true);
  await assert.rejects(authService.signIn({ email: "gonzalo@example.com", password: "nope", remember: true }), /don't match/);
  await authService.signOut();
  assert.equal(useDb.getState().sessionUserId, null);
  await authService.signIn({ email: "gonzalo@example.com", password: "stelaris-demo", remember: true });
  assert.equal(useDb.getState().sessionUserId, "u-gonzalo");
  assert.equal(await authService.signUp({ firstName: "Eve", lastName: "Diaz", email: "eve@example.com", password: "12345678" }), "signed-in");
  assert.equal(useDb.getState().users.at(-1)?.firstName, "Eve");
});
