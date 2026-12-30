"use client";
// A4 · Onboarding — PROTOTYPE_SPEC §7-A. Three short skippable steps on the dashed-route stepper:
// 1 pace, in hours a day · 2 who you travel with (+ companions, with the age of minors) · 3 the airports near them (pre-fill the partner flight links).
// [Continue] · (Skip) · last step [Start planning] → Home. Answers are saved per step.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@/lib/types";
import type { CompanionErrors } from "@/lib/companions";
import { Button } from "@/components/Button";
import { Banner, LoadingBlock, Skeleton } from "@/components/Feedback";
import { Stepper } from "@/components/Layout";
import { BrandLockup } from "@/components/Brand";
import { usersService } from "@/services/users";
import { useAction, useQuery } from "@/services/useQuery";
import { useDb } from "@/store/db";
import { useUi } from "@/store/demo";
import { AirportPicker } from "@/screens/_shared/AirportPicker";
import { useRouteId, useToday } from "@/screens/_shared/hooks";
import { rowErrors, savedRows } from "../lib/companionRows";
import { onboardingService } from "../service/onboarding";
import { CompanionsStep, rowId } from "./CompanionsStep";
import { PaceStep } from "./PaceStep";

const STEPS = ["Pace", "Companions", "Airports"];

export function Onboarding() {
  const router = useRouter();
  const stepParam = Number(useRouteId("step"));
  const step = stepParam >= 1 && stepParam <= 3 ? stepParam : 1;
  const signedIn = useDb((s) => s.sessionUserId !== null);
  const me = useQuery("me", usersService.me);

  // The page mounts before the session is open: until then nobody looks signed in.
  const hydrated = useUi((s) => s.hydrated);
  useEffect(() => {
    if (hydrated && !signedIn) router.replace("/welcome");
  }, [hydrated, signedIn, router]);

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pt-8 pb-10 sm:pt-12">
      <div className="mb-8 flex justify-center">
        <BrandLockup width={104} />
      </div>
      <Stepper steps={STEPS} current={step - 1} className="mb-8" />
      {me.status === "loading" && (
        <LoadingBlock label="Loading your profile">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="mt-6 h-40 w-full rounded-lg" />
        </LoadingBlock>
      )}
      {me.status === "error" && <Banner tone="danger" action={<Button size="sm" variant="secondary" onClick={me.retry}>Try again</Button>}>{me.error}</Banner>}
      {me.status === "success" && <StepBody key={step} step={step} user={me.data} />}
    </main>
  );
}

function StepBody({ step, user }: { step: number; user: User }) {
  const router = useRouter();
  const today = useToday();

  // Local answers, prefilled from what is already saved.
  const [pace, setPace] = useState(user.pace);
  const [style, setStyle] = useState(user.travelStyle);
  const [rows, setRows] = useState(() => savedRows(user.companions, today));
  const [errors, setErrors] = useState<Record<string, CompanionErrors>>({});
  const [airports, setAirports] = useState(user.homeAirports);

  const save = useAction(async () => {
    if (step === 1) return onboardingService.savePace(pace);
    if (step === 2) {
      setRows(await onboardingService.saveCompanions(style, rows, today));
      return true;
    }
    return onboardingService.saveHomeAirports(airports);
  });
  const finish = useAction(onboardingService.finish);
  const error = save.error ?? finish.error;

  /** Marks what's missing in the companions and goes to the first one. */
  const companionsReady = () => {
    const found = style && style !== "solo" ? rowErrors(rows) : {};
    setErrors(found);
    const first = rows.find((r) => found[r.key]);
    if (!first) return true;
    const field = document.getElementById(`${rowId(first.key)}-${found[first.key].name ? "name" : "age"}`);
    field?.focus({ preventScroll: true });
    // Centered: at the edge it would be behind the bar with the buttons.
    field?.scrollIntoView({ block: "center" });
    return false;
  };

  const next = async (skip = false) => {
    if (!skip) {
      if (step === 2 && !companionsReady()) return;
      if (!(await save.run())) return;
    }
    if (step < 3) router.push(`/onboarding/${step + 1}`);
    else if (await finish.run()) router.push("/");
  };

  const title = ["How full do you like your days?", "Who do you usually travel with?", "Which airports do you fly from?"][step - 1];
  const body = [
    "Hours of activities a day. You can change it on each trip.",
    "We'll set up your trips for the right number of people.",
    "Pick all the ones near you. We use them to pre-fill flight searches on partner sites.",
  ][step - 1];

  return (
    <section aria-labelledby="onb-title" className="flex flex-1 flex-col">
      <h1 id="onb-title" className="text-3xl leading-tight">{title}</h1>
      <p className="mt-2 text-base text-ink-2">{body}</p>

      <div className="mt-7 flex-1">
        {step === 1 && <PaceStep value={pace} onChange={setPace} />}
        {step === 2 && <CompanionsStep style={style} setStyle={setStyle} rows={rows} setRows={setRows} errors={errors} />}
        {step === 3 && <AirportPicker value={airports} onChange={setAirports} />}
      </div>

      {error && <Banner tone="danger" role="alert" className="mt-6">{error}</Banner>}

      <div className="sticky bottom-0 -mx-4 mt-8 flex flex-col-reverse gap-2 border-t border-line bg-paper/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] backdrop-blur-sm sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0">
        <Button variant="ghost" onClick={() => next(true)} disabled={save.pending || finish.pending}>Skip</Button>
        <Button onClick={() => next()} loading={save.pending || finish.pending} className="sm:min-w-44">
          {step === 3 ? "Start planning" : "Continue"}
        </Button>
      </div>
    </section>
  );
}
