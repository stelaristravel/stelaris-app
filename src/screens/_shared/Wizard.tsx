"use client";
// Plan-a-trip wizard frame (PROTOTYPE_SPEC §7-C): header back · “Plan a trip” · (Save draft), the 4-step
// stepper on the dashed route line, and the action bar (sticky at the bottom on mobile).
// The draft lives in the store, so back/forward and a refresh keep every choice.
import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { WizardDraft } from "@/lib/types";
import { Button } from "@/components/Button";
import { Stepper } from "@/components/Layout";
import { InnerHeader } from "@/components/shell/Headers";
import { missingAges } from "@/lib/ages";
import { freshDraft, wizardService } from "@/services/wizard";
import { useAction } from "@/services/useQuery";
import { useDb } from "@/store/db";
import { useUi } from "@/store/demo";
import { TextReveal } from "@/components/TextReveal";

export const WIZARD_STEPS = [
  { label: "Destination", href: "/trips/new/destination" },
  { label: "Dates", href: "/trips/new/dates" },
  { label: "Travelers", href: "/trips/new/travelers" },
  { label: "Preferences", href: "/trips/new/preferences" },
] as const;

/** The draft in progress (or a fresh one) and a setter that saves as you go. */
export function useWizard() {
  const stored = useDb((s) => s.wizard);
  const me = useDb((s) => s.users.find((u) => u.id === s.sessionUserId));
  const draft: WizardDraft = stored ?? freshDraft(me);
  const set = (patch: Partial<WizardDraft>) => {
    wizardService.save(patch).catch(() => toast.error("We couldn't save that choice. Try again."));
  };
  return { draft, set, me };
}

/**
 * Steps 2–4 need a destination: a cold visit goes back to W1. Opened from /dev/screens (`?state=`),
 * the step gets a Santorini draft instead so it can be reviewed on its own.
 */
export function useRequireDestination(draft: WizardDraft) {
  const router = useRouter();
  const review = useSearchParams().get("state");
  const missing = !draft.destinationId;
  const hydrated = useUi((s) => s.hydrated);
  useEffect(() => {
    // A scenario loaded from the Demo panel clears the draft and navigates on its own: don't race it.
    // Until the account opens, the saved draft isn't here yet.
    if (!hydrated || !missing || useUi.getState().navTarget) return;
    if (review) wizardService.save({ destinationId: "santorini" });
    else router.replace("/trips/new/destination");
  }, [hydrated, missing, review, router]);
  return !missing;
}

export function WizardFrame({
  step,
  title,
  lead,
  children,
  next,
}: {
  /** 0-based */
  step: number;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  next: { label: string; onClick: () => void; disabled?: boolean; loading?: boolean; hint?: ReactNode };
}) {
  const router = useRouter();
  const { draft } = useWizard();
  const saveDraft = useAction(wizardService.createTrip);
  const back = step === 0 ? "/" : WIZARD_STEPS[step - 1].href;

  const onSaveDraft = async () => {
    if (!draft.destinationId) {
      toast("Choose a destination first. Then we can save your draft.");
      return;
    }
    // Same rule as [Next]: a trip never leaves the wizard with a child's age missing.
    if (missingAges(draft.childAges, draft.children).length > 0) {
      toast("Add each child's age first. Then we can save your draft.");
      if (step !== 2) router.push(WIZARD_STEPS[2].href);
      return;
    }
    const id = await saveDraft.run();
    if (id) {
      toast.success("Draft saved. Pick it up any time from Trips.");
      router.push("/trips?tab=planning");
    } else toast.error("We couldn't save your draft. Try again.");
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-0.75rem)] max-w-3xl flex-col lg:block lg:min-h-0">
      <InnerHeader
        title="Plan a trip"
        back={back}
        action={
          <Button variant="ghost" size="sm" onClick={onSaveDraft} loading={saveDraft.pending}>
            Save draft
          </Button>
        }
      />
      <Stepper steps={WIZARD_STEPS.map((s) => s.label)} current={step} className="mb-8 lg:mb-10" />
      <TextReveal as="h2" className="text-[1.75rem] leading-tight text-balance lg:text-4xl">{title}</TextReveal>
      {lead && <p className="mt-2 max-w-[60ch] text-base text-ink-2">{lead}</p>}
      <div className="mt-6 mb-8">{children}</div>

      <div className="sticky bottom-0 z-sticky -mx-4 mt-auto border-t border-line bg-paper/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm lg:static lg:mx-0 lg:mt-10 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        {next.hint && <div className="mb-2 text-sm text-ink-2 lg:hidden" aria-live="polite">{next.hint}</div>}
        <div className="flex items-center gap-3">
          {step > 0 && (
            <Link href={back} className="hidden h-11 items-center rounded-md px-4 text-base font-semibold text-ink-2 hover:bg-sunken lg:inline-flex">
              Back
            </Link>
          )}
          {next.hint && <div className="hidden flex-1 text-sm text-ink-2 lg:block" aria-live="polite">{next.hint}</div>}
          <Button className="w-full lg:ml-auto lg:w-auto" onClick={next.onClick} disabled={next.disabled} loading={next.loading}>
            {next.label}
          </Button>
        </div>
      </div>
    </div>
  );
}
