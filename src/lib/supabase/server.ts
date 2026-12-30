// Supabase on the server, acting as the signed-in traveler: Server Components, Server Functions and Route Handlers.
// Create one per request. It reads cookies, so with Cache Components it must run inside <Suspense>.
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SESSION_ONLY_COOKIE, sessionCookieOptions } from "./cookies";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

export async function createClient() {
  const { url, publishableKey } = supabaseEnv();
  const store = await cookies();
  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        try {
          all.forEach(({ name, value, options }) => store.set(name, value, sessionCookieOptions(options, store.has(SESSION_ONLY_COOKIE))));
        } catch {
          // Server Components can't write cookies. proxy.ts already refreshed the session.
        }
      },
    },
  });
}

/**
 * The verified user id and email, or null when signed out.
 * Never use getSession() for this on the server: it trusts the cookie without checking it.
 */
export async function getVerifiedUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  return { id: data.claims.sub, email: data.claims.email ?? null };
}
