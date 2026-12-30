// Who can open which page, and where to send everyone else. Pure, so proxy.ts and the app share it.
// It only decides navigation: the data is protected by row level security.

const under = (path: string, bases: string[]) => bases.some((b) => path === b || path.startsWith(`${b}/`));

/** For signed-out visitors. Someone signed in is sent on. */
const GUEST = ["/welcome", "/sign-in", "/sign-up", "/confirm-email"];
/** For everyone. */
const OPEN = ["/forgot-password", "/legal", "/auth", "/dev"];

export const isPublicPath = (path: string) => under(path, GUEST) || under(path, OPEN);

/** A path inside this site to go to after signing in. Anything else, such as another site, becomes Home. */
export function safeNext(value: string | null | undefined): string {
  const site = "http://site.invalid";
  const url = value?.startsWith("/") ? URL.parse(value, site) : null;
  // Browsers read "/\evil.com" and "/<tab>/evil.com" as another site: compare what the parser understood.
  if (!url || url.origin !== site || url.pathname.startsWith("//") || under(url.pathname, [...GUEST, "/auth"])) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Adds where to return to, unless it's Home. */
export function withNext(path: string, next: string): string {
  const to = safeNext(next);
  return to === "/" ? path : `${path}?next=${encodeURIComponent(to)}`;
}

/** Where proxy.ts sends this visit instead, or null to let it through. */
export function accessRedirect(path: string, search: string, signedIn: boolean): string | null {
  if (signedIn) return under(path, GUEST) ? safeNext(new URLSearchParams(search).get("next")) : null;
  if (isPublicPath(path)) return null;
  // Setting a new password needs the session that its email link opens.
  if (path === "/reset-password") return "/forgot-password?link=expired";
  return withNext("/welcome", `${path}${search}`);
}
