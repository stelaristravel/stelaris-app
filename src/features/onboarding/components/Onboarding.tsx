"use client";
// A4 · Onboarding — PROTOTYPE_SPEC §7-A. Three short skippable steps on the dashed-route stepper:
// 1 interests · 2 who you travel with (+ companions) · 3 home airport (pre-fills the partner flight links).
// [Continue] · (Skip) · last step [Start planning] → Home. Answers are saved per step.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Companion, Interest, User } from "@/lib/types";
import { Button } from "@/components/Button";
import { Chip } from "@/components/Controls";
import { Banner, LoadingBlock, Skeleton } from "@/components/Feedback";
import { Stepper } from "@/components/Layout";
import { BrandLockup } from "@/components/Brand";
import { INTERESTS } from "@/lib/labels";
import { usersService } from "@/services/users";
import { useAction, useQuery } from "@/services/useQuery";
import { useDb } from "@/store/db";
import { useUi } from "@/store/demo";
import { AirportPicker } from "@/screens/_shared/AirportPicker";
import { useRouteId } from "@/screens/_shared/hooks";
import { CompanionsStep } from "./CompanionsStep";

const STEPS = ["Interests", "Companions", "Home airport"];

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
  const save = useAction(usersService.saveOnboarding);
  const finish = useAction(usersService.finishOnboarding);

  // Local answers, prefilled from what is already saved.
  const [interests, setInterests] = useState<Interest[]>(user.interests);
  const [style, setStyle] = useState<User["travelStyle"]>(user.travelStyle);
  const [companions, setCompanions] = useState<Companion[]>(user.companions);
  const [airport, setAirport] = useState<string | undefined>(user.homeAirport);

  const next = async (skip = false) => {
    if (!skip) {
      const patch =
        step === 1 ? { interests } : step === 2 ? { travelStyle: style, companions: companions.filter((c) => c.name.trim()) } : { homeAirport: airport };
      const ok = await save.run(patch);
      if (!ok) return;
    }
    if (step < 3) router.push(`/onboarding/${step + 1}`);
    else {
      await finish.run();
      router.push("/");
    }
  };

  const title = ["What do you enjoy when you travel?", "Who do you usually travel with?", "Where do you usually fly from?"][step - 1];
  const body = [
    "Pick as many as you like. We use them to suggest activities.",
    "We'll set up your trips for the right number of people.",
    "We use it to pre-fill flight searches on partner sites.",
  ][step - 1];

  return (
    <section aria-labelledby="onb-title" className="flex flex-1 flex-col">
      <h1 id="onb-title" className="text-3xl leading-tight">{title}</h1>
      <p className="mt-2 text-base text-ink-2">{body}</p>

      <div className="mt-7 flex-1">
        {step === 1 && (
          <div className="flex flex-wrap gap-2.5" role="group" aria-label="Interests">
            {INTERESTS.map((i) => (
              <Chip
                key={i.value}
                selected={interests.includes(i.value)}
                onClick={() => setInterests((cur) => (cur.includes(i.value) ? cur.filter((x) => x !== i.value) : [...cur, i.value]))}
                className="h-10 px-4 text-base"
              >
                {i.label}
              </Chip>
            ))}
          </div>
        )}
        {step === 2 && <CompanionsStep style={style} setStyle={setStyle} companions={companions} setCompanions={setCompanions} />}
        {step === 3 && <AirportPicker value={airport} onChange={setAirport} />}
      </div>

      {save.error && <Banner tone="danger" role="alert" className="mt-6">{save.error}</Banner>}

      <div className="sticky bottom-0 -mx-4 mt-8 flex flex-col-reverse gap-2 border-t border-line bg-paper/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] backdrop-blur-sm sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0">
        <Button variant="ghost" onClick={() => next(true)} disabled={save.pending || finish.pending}>Skip</Button>
        <Button onClick={() => next()} loading={save.pending || finish.pending} className="sm:min-w-44">
          {step === 3 ? "Start planning" : "Continue"}
        </Button>
      </div>
    </section>
  );
}
