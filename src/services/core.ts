"use client";
// Mock transport for every service (PROTOTYPE_SPEC §2): Promises with 400–1200 ms latency
// that can be forced to fail from the Demo panel. When the backend arrives, only src/services/ changes.
import { useDb, writeDb, type DbState } from "@/store/db";
import { setDemo, useDemo } from "@/store/demo";
import { whenOpen } from "@/store/world";
import { localToday } from "@/lib/format";

export type ServiceErrorCode = "forced" | "offline" | "not_found" | "invalid" | "auth" | "declined" | "unconfirmed" | "expired" | "rate_limited";

export class ServiceError extends Error {
  code: ServiceErrorCode;
  constructor(code: ServiceErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "ServiceError";
  }
}

export const MESSAGES: Record<ServiceErrorCode, string> = {
  forced: "Something went wrong.",
  offline: "You're offline. This needs a connection.",
  not_found: "We couldn't find that.",
  invalid: "Check the highlighted fields.",
  auth: "That email and password don't match.",
  declined: "Your card was declined.",
  unconfirmed: "Confirm your email before you sign in.",
  expired: "That link has expired or was already used. Ask for a new one.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Revalidations (after a write) skip latency and forced failures. */
let silentDepth = 0;
export function silently<T>(fn: () => Promise<T>): Promise<T> {
  silentDepth++;
  try {
    return fn();
  } finally {
    silentDepth--;
  }
}

type RequestOptions = {
  /** needs the network: fails while "Simulate offline" is on. Reads of saved data don't. */
  network?: boolean;
  /** fixed latency instead of the random 400–1200 ms */
  latency?: number;
};

export function request<T>(fn: (db: DbState) => T, opts: RequestOptions = {}): Promise<T> {
  if (silentDepth > 0) {
    try {
      return Promise.resolve(fn(useDb.getState()));
    } catch (e) {
      return Promise.reject(e);
    }
  }
  const demo = useDemo.getState();
  const failNow = demo.failNext;
  if (failNow) setDemo({ failNext: false }); // one-shot
  return (async () => {
    await whenOpen();
    await sleep(opts.latency ?? 400 + Math.round(Math.random() * 800));
    if (failNow) throw new ServiceError("forced", MESSAGES.forced);
    if (opts.network && useDemo.getState().offline) throw new ServiceError("offline", MESSAGES.offline);
    return fn(useDb.getState());
  })();
}

/** Writes to the mock db. Returns true so actions built on it report success to useAction. */
export function write(recipe: Parameters<typeof writeDb>[0]): true {
  writeDb(recipe);
  return true;
}

/** The signed-in user id, or throws. */
export function sessionUserId(db: DbState): string {
  if (!db.sessionUserId) throw new ServiceError("auth", "You're signed out.");
  return db.sessionUserId;
}

/** "Now" for the demo: the Demo panel's date (S6) with the real time of day. Client only. */
export function demoNow(): { date: string; time: string; iso: string } {
  const real = new Date();
  const date = useDemo.getState().today ?? localToday();
  const time = useDemo.getState().time ?? `${String(real.getHours()).padStart(2, "0")}:${String(real.getMinutes()).padStart(2, "0")}`;
  return { date, time, iso: `${date}T${time}:00` };
}

export function errorMessage(e: unknown): string {
  if (e instanceof ServiceError) return e.message;
  return MESSAGES.forced;
}
