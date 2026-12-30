// Runs before each page: renews the Supabase session so travelers aren't signed out at random, and sends signed-out
// visitors to Welcome. It is not the security check. Row level security and getVerifiedUser() are.
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { accessRedirect } from "@/lib/accessRoutes";
import { DEMO_COOKIE } from "@/lib/demoMode";
import { SESSION_ONLY_COOKIE, sessionCookieOptions } from "@/lib/supabase/cookies";
import { isSupabaseConfigured, supabaseEnv } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.next();

  let response = NextResponse.next({ request });
  const sessionOnly = request.cookies.has(SESSION_ONLY_COOKIE);
  const cacheHeaders = new Headers();
  const { url, publishableKey } = supabaseEnv();
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all, headers) => {
        all.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, sessionCookieOptions(options, sessionOnly)));
        // Keeps a CDN from storing one traveler's session and serving it to another.
        Object.entries(headers).forEach(([key, value]) => cacheHeaders.set(key, value));
        cacheHeaders.forEach((value, key) => response.headers.set(key, value));
      },
    },
  });

  // Nothing may run between creating the client and this call: it is what renews the session.
  const { data } = await supabase.auth.getClaims();
  if (request.cookies.has(DEMO_COOKIE)) return response;

  const { pathname, search } = request.nextUrl;
  const to = accessRedirect(pathname, search, Boolean(data));
  if (!to) return response;

  // A redirect is a new response: the renewed session has to travel with it.
  const redirect = NextResponse.redirect(new URL(to, request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  cacheHeaders.forEach((value, key) => redirect.headers.set(key, value));
  return redirect;
}

export const config = {
  // Pages only: not build files, images, the service worker or anything with a file extension.
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-z0-9]+$).*)"],
};
