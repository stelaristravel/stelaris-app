// Every screen of the prototype (PROTOTYPE_SPEC §7), with its route, chrome and reviewable states.
// Drives the app shell, the route stubs and /dev/screens. Keep it in sync with src/app/.

/**
 * access: auth screens, no nav · tab: top bar + bottom nav · inner: back header + bottom nav ·
 * focus: back header, no bottom nav (sticky actions) · dev: review tools
 */
export type Chrome = "access" | "tab" | "inner" | "focus" | "dev";
export type NavKey = "home" | "trips" | "wallet" | "notifications" | "profile" | "plan";

export type ScreenMeta = {
  id: string;
  title: string;
  /** Next.js route pattern, [param] style */
  route: string;
  /** concrete URL for /dev/screens */
  sample: string;
  group: string;
  spec: string;
  phase: number;
  chrome: Chrome;
  nav?: NavKey;
  /** states to review in /dev/screens (first = default) */
  states: string[];
  /** component name, in src/features or src/screens */
  component: string;
};

export const SCREENS: ScreenMeta[] = [
  // A · Access
  { id: "A1", title: "Welcome", route: "/welcome", sample: "/welcome", group: "A · Access", spec: "§7-A", phase: 2, chrome: "access", states: ["default"], component: "Welcome" },
  { id: "A1-S", title: "Sign in", route: "/sign-in", sample: "/sign-in", group: "A · Access", spec: "§7-A", phase: 2, chrome: "access", states: ["default", "wrong-password"], component: "SignIn" },
  { id: "A2", title: "Create account", route: "/sign-up", sample: "/sign-up", group: "A · Access", spec: "§7-A", phase: 2, chrome: "access", states: ["default", "errors", "check-email"], component: "SignUp" },
  { id: "A3", title: "Forgot password", route: "/forgot-password", sample: "/forgot-password", group: "A · Access", spec: "§7-A", phase: 2, chrome: "access", states: ["default", "sent", "link-expired"], component: "ForgotPassword" },
  { id: "A4", title: "Onboarding", route: "/onboarding/[step]", sample: "/onboarding/1", group: "A · Access", spec: "§7-A", phase: 2, chrome: "access", states: ["step-1", "step-2", "step-3"], component: "A4Onboarding" },
  { id: "A5", title: "Confirm email", route: "/confirm-email", sample: "/confirm-email", group: "A · Access", spec: "PLAN 3", phase: 2, chrome: "access", states: ["default", "link-expired"], component: "ConfirmEmail" },
  { id: "A6", title: "New password", route: "/reset-password", sample: "/reset-password", group: "A · Access", spec: "PLAN 3", phase: 2, chrome: "access", states: ["default"], component: "NewPassword" },
  { id: "A7", title: "Accept terms", route: "/accept-terms", sample: "/accept-terms", group: "A · Access", spec: "PLAN 3", phase: 2, chrome: "access", states: ["default"], component: "AcceptTerms" },
  // B · Home
  { id: "H1", title: "Home", route: "/", sample: "/", group: "B · Home", spec: "§7-B", phase: 2, chrome: "tab", nav: "home", states: ["default", "empty", "loading", "traveling", "check-in", "premium"], component: "H1Home" },
  // C · Wizard
  { id: "W1", title: "Destination", route: "/trips/new/destination", sample: "/trips/new/destination", group: "C · Plan a trip", spec: "§7-C", phase: 2, chrome: "focus", nav: "plan", states: ["default", "no-results", "advisory"], component: "W1Destination" },
  { id: "W2", title: "Dates", route: "/trips/new/dates", sample: "/trips/new/dates", group: "C · Plan a trip", spec: "§7-C", phase: 2, chrome: "focus", nav: "plan", states: ["default", "invalid"], component: "W2Dates" },
  { id: "W3", title: "Travelers", route: "/trips/new/travelers", sample: "/trips/new/travelers", group: "C · Plan a trip", spec: "§7-C", phase: 2, chrome: "focus", nav: "plan", states: ["default"], component: "W3Travelers" },
  { id: "W4", title: "Preferences", route: "/trips/new/preferences", sample: "/trips/new/preferences", group: "C · Plan a trip", spec: "§7-C", phase: 2, chrome: "focus", nav: "plan", states: ["default"], component: "W4Preferences" },
  // D · Swipe & itinerary
  { id: "SW", title: "Swipe activities", route: "/trips/[id]/swipe", sample: "/trips/santorini-2027/swipe", group: "D · Swipe & itinerary", spec: "§7-D", phase: 2, chrome: "focus", nav: "trips", states: ["default", "end-of-deck", "loading", "error"], component: "SWSwipe" },
  { id: "G1", title: "Running", route: "/trips/[id]/running", sample: "/trips/santorini-2027/running", group: "D · Swipe & itinerary", spec: "§7-D", phase: 2, chrome: "focus", nav: "trips", states: ["loading", "error"], component: "G1Running" },
  { id: "I1", title: "Itinerary", route: "/trips/[id]/itinerary", sample: "/trips/santorini-2027/itinerary", group: "D · Swipe & itinerary", spec: "§7-D", phase: 2, chrome: "inner", nav: "trips", states: ["list", "map", "loading", "error"], component: "I1Itinerary" },
  // E · Hotels & transport
  { id: "HT", title: "Hotels", route: "/trips/[id]/hotels", sample: "/trips/santorini-2027/hotels", group: "E · Hotels & transport", spec: "§7-E", phase: 2, chrome: "focus", nav: "trips", states: ["free", "member"], component: "HTHotels" },
  { id: "TR", title: "Transport", route: "/trips/[id]/transport", sample: "/trips/santorini-2027/transport", group: "E · Hotels & transport", spec: "§7-E", phase: 2, chrome: "focus", nav: "trips", states: ["free", "member"], component: "TRTransport" },
  { id: "RV", title: "Review & save", route: "/trips/[id]/review", sample: "/trips/santorini-2027/review", group: "E · Hotels & transport", spec: "§7-E", phase: 2, chrome: "focus", nav: "trips", states: ["free", "member"], component: "RVReview" },
  // F · Plans
  { id: "P1", title: "Plans", route: "/plans", sample: "/plans", group: "F · Plans & membership", spec: "§7-F", phase: 4, chrome: "inner", nav: "profile", states: ["paid-on", "opening-soon"], component: "P1Plans" },
  { id: "P2", title: "Checkout (demo)", route: "/plans/checkout", sample: "/plans/checkout", group: "F · Plans & membership", spec: "§7-F", phase: 4, chrome: "focus", nav: "profile", states: ["default", "declined", "success"], component: "P2Checkout" },
  // G · Member & Premium
  { id: "M1", title: "Request status", route: "/trips/[id]/status", sample: "/trips/london-2027/status", group: "G · Member & Premium", spec: "§7-G", phase: 4, chrome: "inner", nav: "trips", states: ["default", "ready-for-review"], component: "M1Status" },
  { id: "M2", title: "Proposal review", route: "/trips/[id]/proposal", sample: "/trips/london-2027/proposal", group: "G · Member & Premium", spec: "§7-G", phase: 4, chrome: "focus", nav: "trips", states: ["default", "all-decided"], component: "M2Proposal" },
  { id: "M3", title: "Messages", route: "/trips/[id]/messages", sample: "/trips/london-2027/messages", group: "G · Member & Premium", spec: "§7-G", phase: 4, chrome: "focus", nav: "trips", states: ["default", "empty"], component: "M3Messages" },
  { id: "M4", title: "Your agent", route: "/agent", sample: "/agent", group: "G · Member & Premium", spec: "§7-G", phase: 4, chrome: "focus", nav: "home", states: ["default"], component: "M4Agent" },
  // H · Trips
  { id: "T1", title: "Trips", route: "/trips", sample: "/trips", group: "H · Trips", spec: "§7-H", phase: 2, chrome: "tab", nav: "trips", states: ["upcoming", "planning", "past", "empty"], component: "T1Trips" },
  { id: "T2", title: "Trip hub", route: "/trips/[id]", sample: "/trips/santorini-2027", group: "H · Trips", spec: "§7-H", phase: 2, chrome: "inner", nav: "trips", states: ["itinerary", "timeline", "bookings", "documents", "status"], component: "T2TripHub" },
  { id: "TL", title: "Timeline", route: "/trips/[id]/timeline", sample: "/trips/santorini-2027/timeline", group: "H · Trips", spec: "§7-H", phase: 2, chrome: "inner", nav: "trips", states: ["default", "now-marker"], component: "TLTimeline" },
  // I · Wallet
  { id: "WL1", title: "Wallet", route: "/wallet", sample: "/wallet", group: "I · Travel Wallet", spec: "§7-I", phase: 3, chrome: "tab", nav: "wallet", states: ["default", "empty", "expiry-warning"], component: "WL1Wallet" },
  { id: "WL2", title: "Add document", route: "/wallet/add", sample: "/wallet/add", group: "I · Travel Wallet", spec: "§7-I", phase: 3, chrome: "focus", nav: "wallet", states: ["default", "reading", "upload-failed", "too-large"], component: "WL2AddDocument" },
  { id: "WL3", title: "Review detected info", route: "/wallet/review", sample: "/wallet/review", group: "I · Travel Wallet", spec: "§7-I", phase: 3, chrome: "focus", nav: "wallet", states: ["default", "unrecognized", "duplicate"], component: "WL3ReviewDocument" },
  { id: "WL4", title: "Document detail", route: "/wallet/[docId]", sample: "/wallet/doc-passport", group: "I · Travel Wallet", spec: "§7-I", phase: 3, chrome: "inner", nav: "wallet", states: ["default", "added-by-rovai", "boarding-pass"], component: "WL4Document" },
  // J · Notifications
  { id: "N1", title: "Notifications", route: "/notifications", sample: "/notifications", group: "J · Notifications", spec: "§7-J", phase: 2, chrome: "tab", nav: "notifications", states: ["default", "empty"], component: "N1Notifications" },
  // K · Profile
  { id: "PR", title: "Profile", route: "/profile", sample: "/profile", group: "K · Profile", spec: "§7-K", phase: 2, chrome: "tab", nav: "profile", states: ["default"], component: "PRProfile" },
  { id: "PR-S", title: "Profile section", route: "/profile/[section]", sample: "/profile/personal", group: "K · Profile", spec: "§7-K", phase: 2, chrome: "inner", nav: "profile", states: ["personal", "companions", "billing", "loyalty", "preferences", "security", "help"], component: "PRSection" },
  // L · System
  { id: "LG", title: "Terms & privacy", route: "/legal/[doc]", sample: "/legal/terms", group: "L · System", spec: "§7-A", phase: 2, chrome: "access", states: ["terms", "privacy"], component: "LGLegal" },
];

/** Overlays and system states reviewed in /dev/screens (no route of their own). */
export const OVERLAYS = [
  { id: "AD1", title: "Travel advisory sheet", spec: "§7-L", phase: 5 },
  { id: "OFF", title: "Offline banner", spec: "§7-L", phase: 1 },
  { id: "ERR", title: "Generic error", spec: "§7-L", phase: 1 },
  { id: "404", title: "Not found", spec: "§7-L", phase: 1 },
];

function toRegex(pattern: string): RegExp {
  if (pattern === "/") return /^\/$/;
  return new RegExp(`^${pattern.replace(/\[[^\]]+\]/g, "[^/]+")}/?$`);
}

const compiled = SCREENS.map((s) => ({ meta: s, re: toRegex(s.route), dynamic: s.route.includes("[") }));

/** Match a pathname to its screen. Static routes win over dynamic ones (/trips/new/... before /trips/[id]). */
export function screenForPath(pathname: string): ScreenMeta | undefined {
  return (
    compiled.find((c) => !c.dynamic && c.re.test(pathname))?.meta ??
    compiled.find((c) => c.dynamic && c.re.test(pathname))?.meta
  );
}

export function chromeForPath(pathname: string): Chrome {
  if (pathname.startsWith("/dev")) return "dev";
  return screenForPath(pathname)?.chrome ?? "inner";
}
