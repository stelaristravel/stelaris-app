"use client";
import { useCallback, useEffect, useState } from "react";

/** Seconds left before an action can repeat, and a way to start the wait. */
export function useCooldown(seconds: number, startNow = false): [number, () => void] {
  const [left, setLeft] = useState(startNow ? seconds : 0);
  const waiting = left > 0;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  }, [waiting]);
  return [left, useCallback(() => setLeft(seconds), [seconds])];
}
