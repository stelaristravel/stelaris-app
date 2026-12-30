// Supabase in the browser, for Client Components. It keeps a single instance.
import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { SESSION_ONLY_COOKIE, sessionCookieOptions } from "./cookies";
import type { Database } from "./database.types";
import { supabaseEnv } from "./env";

const readCookies = () => parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? "" }));

export function createClient() {
  const { url, publishableKey } = supabaseEnv();
  return createBrowserClient<Database>(url, publishableKey, {
    cookies: {
      getAll: readCookies,
      setAll: (all) => {
        const sessionOnly = readCookies().some((c) => c.name === SESSION_ONLY_COOKIE);
        all.forEach(({ name, value, options }) => {
          document.cookie = serializeCookieHeader(name, value, sessionCookieOptions(options, sessionOnly));
        });
      },
    },
  });
}
