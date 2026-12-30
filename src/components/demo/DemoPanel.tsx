"use client";
// Demo panel (PROTOTYPE_SPEC §5): floating "Demo" stamp, bottom-left; hidden with ?demo=off.
// Non-modal on purpose: reviewers watch the app change while they flip settings.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, LayoutGrid, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Plan } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { loadPage } from "@/lib/loadPage";
import { useDb } from "@/store/db";
import { setDemo, useDemo, useUi } from "@/store/demo";
import { SCENARIOS } from "@/store/scenarios";
import { loadScenario, resetData, setCurrentPlan } from "@/store/actions";
import { leaveDemo, resetAccountData, useWorld } from "@/store/world";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { demoAdvanceMemberStatus, findAdvanceableTrip, MEMBER_STEPS } from "@/services/trips";
import { demoAdvisoryChange, demoJumpTripDay, findTravelingTrip, type TripJump } from "@/services/demoActions";
import { DEMO_PASSWORD } from "@/mocks/people";
import { destinationById } from "@/mocks/destinations";
import { Button, IconButton } from "../Button";
import { SegmentedControl } from "../Controls";
import { Switch } from "../Field";

const EASE = [0.23, 1, 0.32, 1] as const;

/**
 * `bare`: no sidebar or bottom nav on this route (access and dev screens), so it sits in the corner.
 * `raised`: focus screens keep their own action bar at the bottom on mobile, so the stamp sits above it.
 */
export function DemoPanel({ bare = false, raised = false }: { bare?: boolean; raised?: boolean }) {
  const open = useUi((s) => s.demoOpen);
  const setOpen = (v: boolean) => useUi.setState({ demoOpen: v });
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Esc closes and returns focus to the trigger.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        useUi.setState({ demoOpen: false });
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="demo-panel"
        className={cn(
          // Mobile: a slim tab docked to the left edge, so it covers as little of the screen as possible.
          // Desktop: just right of the sidebar (w-64 + 1rem).
          "stamp fixed z-demo h-9 bg-surface text-olive-700 shadow-lift transition-transform duration-fast ease-soft active:scale-[.98]",
          "left-0 rounded-l-none border-l-0 px-2 lg:rounded-l-[8px] lg:border-l-[1.5px] lg:px-3",
          bare ? "bottom-5 lg:left-5" : raised ? "bottom-[148px] lg:bottom-5 lg:left-[calc(16rem+1rem)]" : "bottom-[92px] lg:bottom-5 lg:left-[calc(16rem+1rem)]",
        )}
      >
        Demo
      </button>
      <AnimatePresence>{open && <Panel bare={bare} onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

function Panel({ bare, onClose }: { bare: boolean; onClose: () => void }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const titleId = useId();
  const demo = useDemo();
  const inDemo = useWorld((s) => s.demo);
  const sessionUserId = useDb((s) => s.sessionUserId);
  const user = useDb((s) => s.users.find((u) => u.id === s.sessionUserId));
  const advanceable = useDb((s) => findAdvanceableTrip(s.trips, s.sessionUserId));
  const traveling = useDb((s) => findTravelingTrip(s.trips, s.sessionUserId));

  const go = (route: string, message: string) => {
    useUi.setState({ navTarget: route });
    router.push(route);
    toast(message);
  };

  const onScenario = (id: (typeof SCENARIOS)[number]["id"]) => {
    const fromAccount = !inDemo;
    const route = loadScenario(id);
    onClose();
    // Leaves nothing of the real account on screen or in memory.
    if (fromAccount) return loadPage(route);
    go(route, `Loaded ${id} · ${SCENARIOS.find((s) => s.id === id)?.title}`);
  };

  const onReset = () => {
    if (!inDemo) return void resetAccountData();
    const route = resetData();
    go(route, "Demo data reset.");
  };

  const onJump = (which: TripJump) => {
    const label = demoJumpTripDay(which);
    if (label) go("/", label);
  };

  const onAdvisory = () => {
    const r = demoAdvisoryChange();
    toast(`${r.country} advisory changed to Level ${r.level}.`);
  };

  const onAdvance = () => {
    const r = demoAdvanceMemberStatus();
    if (r) {
      const label = MEMBER_STEPS.find((s) => s.status === r.to)?.label ?? r.to;
      toast(`${r.city}: ${label}.`);
    }
  };

  const nextLabel = advanceable
    ? `${destinationById(advanceable.destinationId)?.city}: ${MEMBER_STEPS.find((s) => s.status === advanceable.status)?.label}`
    : "No member trip to advance";

  return (
    <motion.section
      id="demo-panel"
      role="region"
      aria-labelledby={titleId}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      transition={{ duration: 0.22, ease: EASE }}
      className={cn(
        "fixed inset-x-2 bottom-2 z-overlay flex max-h-[78dvh] flex-col rounded-xl border border-line bg-surface shadow-overlay",
        "lg:inset-x-auto lg:bottom-5 lg:w-[400px] lg:max-h-[calc(100dvh-40px)]",
        bare ? "lg:left-5" : "lg:left-[calc(16rem+1rem)]",
      )}
    >
      <header className="flex items-center gap-2 border-b border-line px-5 py-3">
        <span className="stamp">Demo</span>
        <h2 id={titleId} className="flex-1 text-xl">Review controls</h2>
        <IconButton label="Close demo panel" onClick={onClose} className="-mr-2">
          <X className="size-5" strokeWidth={1.5} />
        </IconButton>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div className="mb-5 rounded-md bg-sunken px-4 py-3 text-sm text-ink-2">
          <p>These controls are only for reviewing the prototype. Travelers won&rsquo;t have them.</p>
          <p className="mt-1.5">To see a case, choose a scenario: it opens the app with a sample person and trip. The switches below it imitate things like losing the connection.</p>
        </div>

        <h3 className="font-sans text-sm font-semibold tracking-normal text-ink-2">Scenarios</h3>
        <p className="mb-2 text-xs text-ink-3">{inDemo ? "Each one replaces the trips and documents you have now." : "Each one opens the demo in this browser. Real accounts stay as they are."}</p>
        <ul className="-mx-2 mb-4">
          {SCENARIOS.map((s) => {
            const current = demo.scenarioId === s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onScenario(s.id)}
                  aria-current={current ? "true" : undefined}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-md px-2 py-2 text-left transition-colors duration-fast hover:bg-sunken",
                    current && "bg-olive-50",
                  )}
                >
                  <span className={cn("mt-0.5 w-8 shrink-0 font-mono text-xs tabular", current ? "text-olive-700" : "text-ink-3")}>{s.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink">{s.title}</span>
                    <span className="block truncate text-xs text-ink-3">{s.who}</span>
                  </span>
                  <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-ink-3" strokeWidth={1.5} />
                </button>
              </li>
            );
          })}
        </ul>
        <Button variant="secondary" size="sm" block onClick={onReset} icon={<RotateCcw className="size-4" strokeWidth={1.5} />}>
          Reset data{demo.scenarioId ? ` (${demo.scenarioId})` : ""}
        </Button>
        {inDemo && isSupabaseConfigured && (
          <Button variant="ghost" size="sm" block className="mt-2" onClick={leaveDemo}>
            Leave the demo
          </Button>
        )}

        <hr className="my-5 border-line" />

        <h3 className="mb-2 font-sans text-sm font-semibold tracking-normal text-ink-2">Plan</h3>
        <SegmentedControl<Plan>
          label="Plan of the signed-in user"
          className="mb-1 w-full"
          value={user?.plan ?? "free"}
          onChange={(p) => {
            if (!sessionUserId) return toast("Sign in first to change the plan.");
            setCurrentPlan(p);
          }}
          options={[
            { value: "free", label: "Free" },
            { value: "member", label: "Member" },
            { value: "premium", label: "Premium" },
          ]}
        />
        {!sessionUserId && <p className="mb-2 text-xs text-ink-3">Signed out. Plan applies after sign-in.</p>}

        <div className="mt-3 divide-y divide-line">
          <Switch label="Paid plans enabled" description="Off = launch mode, “Opening soon” (S11)" checked={demo.paidPlansEnabled} onChange={(v) => setDemo({ paidPlansEnabled: v })} />
          <Switch label="Simulate offline" description="Shows the offline banner; network actions fail" checked={demo.offline} onChange={(v) => setDemo({ offline: v })} />
          <Switch label="Force next request to fail" description="One-shot: the next service call errors" checked={demo.failNext} onChange={(v) => setDemo({ failNext: v })} />
        </div>

        <div className="mt-3">
          <label htmlFor="demo-today" className="mb-1.5 block text-sm font-medium text-ink">Today&rsquo;s date</label>
          <div className="flex items-center gap-2">
            <input
              id="demo-today"
              type="date"
              value={demo.today ?? ""}
              onChange={(e) => setDemo({ today: e.target.value || null })}
              className="h-11 min-w-0 flex-1 rounded-sm border border-line-strong bg-surface px-3 text-ink tabular outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200"
            />
            <input
              aria-label="Time of day"
              type="time"
              value={demo.time ?? ""}
              onChange={(e) => setDemo({ time: e.target.value || null })}
              className="h-11 w-[6.5rem] shrink-0 rounded-sm border border-line-strong bg-surface px-2 text-ink tabular outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200"
            />
            <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setDemo({ today: null, time: null })} disabled={!demo.today && !demo.time}>
              Reset
            </Button>
          </div>
          <p className="mt-1 text-xs text-ink-3">{demo.today ? `Using ${formatDate(demo.today)}${demo.time ? `, ${demo.time}` : ""} (S6 starts on May 21, 2027, 11:40)` : "Using the real date and time"}</p>
          {traveling && (
            <div className="mt-2 flex gap-2">
              <Button variant="secondary" size="sm" className="flex-1" onClick={() => onJump("day2")}>Trip day 2</Button>
              <Button variant="secondary" size="sm" className="flex-1" onClick={() => onJump("departure")}>Departure day</Button>
            </div>
          )}
        </div>

        <hr className="my-5 border-line" />

        <h3 className="mb-1 font-sans text-sm font-semibold tracking-normal text-ink-2">Travel advisory (S7)</h3>
        <p className="mb-2 text-xs text-ink-3">Colombia moves between Level 3 and Level 2 and a notification is sent.</p>
        <Button size="sm" variant="secondary" block onClick={onAdvisory} disabled={!sessionUserId}>
          Simulate advisory change
        </Button>

        <hr className="my-5 border-line" />

        <h3 className="mb-1 font-sans text-sm font-semibold tracking-normal text-ink-2">Member status (S4)</h3>
        <p className="mb-2 text-xs text-ink-3">{nextLabel}</p>
        <Button size="sm" block onClick={onAdvance} disabled={!advanceable}>
          Advance member status
        </Button>

        <hr className="my-5 border-line" />

        <Link
          href="/dev/screens"
          onClick={onClose}
          className="flex h-11 items-center gap-3 rounded-md px-2 text-sm font-medium text-olive-700 hover:bg-olive-50"
        >
          <LayoutGrid className="size-[18px]" strokeWidth={1.5} />
          Screen index
          <ArrowRight aria-hidden className="ml-auto size-4" strokeWidth={1.5} />
        </Link>
        <p className="mt-3 rounded-md bg-sunken px-3 py-2 text-xs text-ink-2">
          {inDemo && (
            <>
              Demo sign-in: <span className="font-mono">gonzalo@example.com</span> · <span className="font-mono">{DEMO_PASSWORD}</span>
              <br />
            </>
          )}
          Add <span className="font-mono">?demo=off</span> to any URL to hide this panel.
        </p>
      </div>
    </motion.section>
  );
}
