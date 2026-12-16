"use client";
// W4 · Preferences — PROTOTYPE_SPEC §7-C. Interests (pre-filled from onboarding), pace (segmented),
// budget $ / $$ / $$$. [Start swiping] creates the `draft` trip → SW.
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Chip, SegmentedControl } from "@/components/Controls";
import { Banner } from "@/components/Feedback";
import { BUDGETS, INTERESTS, PACES } from "@/lib/labels";
import { wizardService } from "@/services/wizard";
import { useAction } from "@/services/useQuery";
import { useRequireDestination, useWizard, WizardFrame } from "../_shared/Wizard";

const PACE_HINT = { relaxed: "2 activities a day, long lunches", balanced: "3 a day, with free time", packed: "4 or more, early starts" } as const;
const BUDGET_HINT = { $: "Street food and free sights", $$: "A mix of both", $$$: "Tasting menus and private tours" } as const;

export function W4Preferences() {
  const router = useRouter();
  const { draft, set } = useWizard();
  const ready = useRequireDestination(draft);
  const create = useAction(wizardService.createTrip);

  const start = async () => {
    const id = await create.run();
    if (id) router.push(`/trips/${id}/swipe`);
    else toast.error("We couldn't create your trip. Try again.");
  };

  if (!ready) return null;
  return (
    <WizardFrame
      step={3}
      title="What do you enjoy?"
      lead="We'll show these activities first. You can change them any time."
      next={{ label: "Start swiping", onClick: start, loading: create.pending }}
    >
      <section aria-labelledby="w4-interests">
        <h3 id="w4-interests" className="mb-3 font-sans text-base font-semibold tracking-normal text-ink">Interests</h3>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <Chip
              key={i.value}
              selected={draft.interests.includes(i.value)}
              onClick={() => set({ interests: draft.interests.includes(i.value) ? draft.interests.filter((x) => x !== i.value) : [...draft.interests, i.value] })}
            >
              {i.label}
            </Chip>
          ))}
        </div>
        {draft.interests.length === 0 && <p className="mt-2 text-sm text-ink-3">None picked: we&rsquo;ll show a bit of everything.</p>}
      </section>

      <section className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <h3 className="mb-3 font-sans text-base font-semibold tracking-normal text-ink">Pace</h3>
          <SegmentedControl label="Pace" value={draft.pace} onChange={(pace) => set({ pace })} options={PACES} className="w-full" />
          <p className="mt-2 text-sm text-ink-3">{PACE_HINT[draft.pace]}</p>
        </div>
        <div>
          <h3 className="mb-3 font-sans text-base font-semibold tracking-normal text-ink">Budget</h3>
          <SegmentedControl label="Budget" value={draft.budget} onChange={(budget) => set({ budget })} options={BUDGETS} className="w-full" />
          <p className="mt-2 text-sm text-ink-3">{BUDGET_HINT[draft.budget]}</p>
        </div>
      </section>

      {create.error && (
        <Banner tone="danger" role="alert" className="mt-6">
          {create.error}
        </Banner>
      )}
    </WizardFrame>
  );
}
