"use client";
// App shell (PROTOTYPE_SPEC §3): picks the chrome per route, guards signed-in screens,
// shows the offline banner (§7-L) and hosts the Demo panel (§5).
import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { useAutoReveal } from "./useAutoReveal";
import { useReducedMotion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useCurrentUser, useUnreadCount } from "@/services/session";
import { useDemo, useUi } from "@/store/demo";
import { useDb } from "@/store/db";
import { isPublicPath, withNext } from "@/lib/accessRoutes";
import { useWorld } from "@/store/world";
import { chromeForPath, screenForPath } from "@/screens/registry";
import { needsMember } from "@/lib/attention";
import { cn } from "@/lib/cn";
import { BoardingBar } from "./BoardingBar";
import { BottomNav, Sidebar } from "./Nav";
import { Banner } from "../Feedback";
import { DemoPanel } from "../demo/DemoPanel";
import { BootSkeleton } from "./BootSkeleton";
import { AdvisoryFromQuery } from "../AdvisorySheet";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const chrome = chromeForPath(pathname);
  const meta = screenForPath(pathname);
  const signedIn = useDb((s) => s.sessionUserId !== null);
  const offline = useDemo((s) => s.offline);
  const demoHidden = useUi((s) => s.demoHidden);
  const hydrated = useUi((s) => s.hydrated);
  const user = useCurrentUser();
  const unread = useUnreadCount();
  const tripsNeedYou = useDb((s) => s.trips.some((t) => t.ownerId === s.sessionUserId && needsMember(t) !== null));

  const needsSession = chrome === "tab" || chrome === "inner" || chrome === "focus";

  // Page transition (BRAND §11, 320ms): each new screen fades in and rises 6px, so moving around feels
  // continuous instead of cut. WAAPI on <main> leaves no transform behind once it ends, and query-only
  // changes (tabs, filters) don't replay it.
  const mainRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    mainRef.current?.animate(
      reduce ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
      { duration: reduce ? 160 : 320, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
  }, [pathname, reduce, hydrated]);
  useAutoReveal(mainRef, hydrated, pathname);

  // An account without the current terms can't use the app until it accepts them (Google sign-up doesn't ask).
  const termsPending = useWorld((s) => s.account !== null && s.account.terms !== "ok") && !isPublicPath(pathname) && pathname !== "/accept-terms";
  // Then, once, the onboarding. Every step can be skipped, and leaving halfway brings it back next time.
  const onboardingPending = useWorld((s) => s.account !== null && !s.account.onboarded) && needsSession;
  const detour = termsPending ? withNext("/accept-terms", pathname) : onboardingPending ? "/onboarding/1" : null;
  useEffect(() => {
    if (detour) router.replace(detour);
  }, [detour, router]);

  // Signed-out visitors go to Welcome. With real accounts proxy.ts already did it.
  // A scenario switch from the Demo panel navigates on its own: don't race it.
  const navTarget = useUi((s) => s.navTarget);
  useEffect(() => {
    if (navTarget) {
      if (pathname === navTarget.split("?")[0]) useUi.setState({ navTarget: null });
      return;
    }
    if (hydrated && needsSession && !signedIn) router.replace("/welcome");
  }, [hydrated, needsSession, signedIn, router, navTarget, pathname]);

  const offlineBanner = offline && (
    <Banner tone="offline" role="status" className="mb-4 rounded-md">
      You&rsquo;re offline. Your trips and wallet are still available.
    </Banner>
  );

  const bare = chrome === "access" || chrome === "dev";
  const demo = !demoHidden && <DemoPanel bare={bare} raised={chrome === "focus"} />;

  // Until the saved demo loads, keep the page mounted but hidden (Next validates every segment
  // during prerender, so {children} must always render) and show the skeleton instead.
  if (!hydrated) {
    return (
      <>
        <BootSkeleton />
        <div hidden>{children}</div>
      </>
    );
  }

  if (detour) return null;

  if (bare) {
    return (
      <>
        {offline && <div className="px-4 pt-4 lg:px-8">{offlineBanner}</div>}
        {children}
        {demo}
      </>
    );
  }

  if (needsSession && !signedIn) return null;

  const u = user.status === "success" && user.data ? { name: `${user.data.firstName} ${user.data.lastName}`, plan: user.data.plan } : null;
  const showBottomNav = chrome === "tab" || chrome === "inner";

  return (
    <div className="flex min-h-dvh">
      <Sidebar active={meta?.nav} tripsNeedYou={tripsNeedYou} unread={unread.status === "success" ? unread.data : 0} user={u} />
      <div className="min-w-0 flex-1">
        <main
          ref={mainRef}
          id="main"
          className={cn(
            "mx-auto w-full max-w-[1200px] px-4 pt-3 lg:px-10 lg:pt-10",
            showBottomNav ? "pb-28 lg:pb-16" : chrome === "focus" ? "pb-0 lg:pb-16" : "pb-10 lg:pb-16",
          )}
        >
          {offlineBanner}
          {chrome !== "focus" && <BoardingBar />}
          {children}
        </main>
      </div>
      {showBottomNav && <BottomNav active={meta?.nav} tripsNeedYou={tripsNeedYou} />}
      <Suspense fallback={null}>
        <AdvisoryFromQuery />
      </Suspense>
      {demo}
    </div>
  );
}
