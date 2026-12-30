"use client";
import { useAction } from "@/services/useQuery";
import { authService } from "../service/auth";
import { useGo } from "./useGo";

/** Signs out and goes to Welcome. On failure it stays here with `error`. */
export function useSignOut() {
  const go = useGo();
  const action = useAction(async () => {
    await authService.signOut();
    await go("/welcome");
  });
  return { signOut: action.run, pending: action.pending, error: action.error };
}
