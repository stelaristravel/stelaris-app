"use client";
// Demo actions (PROTOTYPE_SPEC §5). These change the starting state; they are not app features.
import type { Plan } from "@/lib/types";
import { replaceDb, useDb, writeDb } from "./db";
import { DEFAULT_DEMO, setDemo, useDemo } from "./demo";
import { defaultWorld, scenarioById, type ScenarioId } from "./scenarios";

/** Load a scenario's seed + demo settings. Returns the route it starts at. */
export function loadScenario(id: ScenarioId): string {
  const scenario = scenarioById(id);
  const { db, demo } = scenario.build(new Date());
  replaceDb(db);
  useDemo.setState({ ...DEFAULT_DEMO, ...demo, scenarioId: id }, true);
  return scenario.start;
}

/** Reset data: restore the current scenario's seed (or the default world). Returns the start route. */
export function resetData(): string {
  const current = useDemo.getState().scenarioId;
  if (current) return loadScenario(current);
  const { db, demo } = defaultWorld(new Date());
  replaceDb(db);
  useDemo.setState({ ...DEFAULT_DEMO, ...demo }, true);
  return "/";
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
