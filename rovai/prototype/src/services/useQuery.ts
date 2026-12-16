"use client";
// Small query hook: first load shows loading → success | error (with retry);
// later writes to the mock db revalidate silently, without a loading flash.
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useDb } from "@/store/db";
import { useDemo, useUi } from "@/store/demo";
import { errorMessage, silently } from "./core";

export type QueryState<T> =
  | { status: "loading"; data?: undefined; error?: undefined }
  | { status: "error"; data?: undefined; error: string }
  | { status: "success"; data: T; error?: undefined };

type Settled<T> = { token: string; state: Exclude<QueryState<T>, { status: "loading" }> };

export function useQuery<T>(key: string, fetcher: () => Promise<T>): QueryState<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const token = `${key}#${attempt}`;
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const load = useEffectEvent(() => fetcher());
  const hydrated = useUi((s) => s.hydrated);

  // Initial load (and retries): real latency, can fail. Waits for the saved demo to load.
  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    load().then(
      (data) => alive && setSettled({ token, state: { status: "success", data } }),
      (e) => alive && setSettled({ token, state: { status: "error", error: errorMessage(e) } }),
    );
    return () => {
      alive = false;
    };
  }, [token, hydrated]);

  // Revalidate silently when the db or the demo date changes.
  const rev = useDb((s) => s.rev);
  const today = useDemo((s) => s.today);
  const revalidate = useEffectEvent(() => {
    silently(() => fetcher()).then(
      (data) => setSettled((prev) => (prev?.token === token ? { token, state: { status: "success", data } } : prev)),
      () => undefined,
    );
  });
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    revalidate();
  }, [rev, today]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: QueryState<T> = settled?.token === token ? settled.state : { status: "loading" };
  return { ...state, retry };
}

/** Run a service action with pending + error state. */
export function useAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fnRef = useRef(fn);
  useLayoutEffect(() => {
    fnRef.current = fn;
  });
  const run = useCallback(async (...args: A): Promise<R | undefined> => {
    setPending(true);
    setError(null);
    try {
      return await fnRef.current(...args);
    } catch (e) {
      setError(errorMessage(e));
      return undefined;
    } finally {
      setPending(false);
    }
  }, []);
  const clearError = useCallback(() => setError(null), []);
  return { run, pending, error, clearError };
}
