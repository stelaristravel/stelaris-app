"use client";
// Demo actions (PROTOTYPE_SPEC §5). These change the starting state; they are not app features.
import type { Plan } from "@/lib/types";
import { clearScans } from "@/lib/scanStore";
import { replaceDb, useDb, writeDb } from "./db";
import { enterDemo } from "./world";
import { DEFAULT_DEMO, setDemo, useDemo } from "./demo";
import { ALEX, GONZALO } from "@/mocks/people";
import { STRESS_USER } from "@/mocks/stress";
import { defaultWorld, scenarioById, type ScenarioId } from "./scenarios";

const SEED_USERS = new Set([GONZALO.id, ALEX.id, STRESS_USER.id]);

/** Load a scenario's seed + demo settings. Returns the route it starts at. On a real account it switches to the demo first. */
export function loadScenario(id: ScenarioId, keepAccounts = true): string {
  enterDemo();
  const scenario = scenarioById(id);
  const { db, demo } = scenario.build(new Date());
  // Accounts created in this browser can still sign in after switching scenarios; only Reset data removes them.
  const now = useDb.getState();
  const users = now.users.filter((u) => !SEED_USERS.has(u.id));
  const accounts = now.accounts.filter((a) => !SEED_USERS.has(a.userId));
  void clearScans(); // the documents they belong to are replaced
  replaceDb(keepAccounts ? { ...db, users: [...db.users, ...users], accounts: [...db.accounts, ...accounts] } : db);
  useDemo.setState({ ...DEFAULT_DEMO, ...demo, scenarioId: id }, true);
  return scenario.start;
}

/** Reset data: restore the current scenario's seed (or the default world). Returns the start route. */
export function resetData(): string {
  const current = useDemo.getState().scenarioId;
  if (current) return loadScenario(current, false);
  const { db, demo } = defaultWorld(new Date());
  void clearScans();
  replaceDb(db);
  useDemo.setState({ ...DEFAULT_DEMO, ...demo }, true);
  return "/";
}

/** From a real account to the demo, as it was left. */
export function openSavedDemo() {
  enterDemo();
  ensureSeeded();
}

/** First visit with nothing saved: seed the default world. */
export function ensureSeeded() {
  if (useDb.getState().seeded) return;
  const { db, demo } = defaultWorld(new Date());
  replaceDb(db);
  setDemo(demo);
}

export function setCurrentPlan(plan: Plan) {
  writeDb((s) => ({ users: s.users.map((u) => (u.id === s.sessionUserId ? { ...u, plan } : u)) }));
}
