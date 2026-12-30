"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { loadPage } from "@/lib/loadPage";
import { useWorld } from "@/store/world";

/**
 * Moves on after signing in or out. Real accounts load the page from zero, so nothing that the previous person had
 * on screen or in memory is left. That promise never resolves: the button keeps its spinner until the page changes.
 */
export function useGo() {
  const router = useRouter();
  return useCallback(
    (path: string): Promise<void> => {
      if (useWorld.getState().demo) {
        router.push(path);
        return Promise.resolve();
      }
      loadPage(path);
      return new Promise(() => {});
    },
    [router],
  );
}
