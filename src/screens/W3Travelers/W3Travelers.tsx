"use client";
// W3 · Travelers — PROTOTYPE_SPEC §7-C. Steppers for adults (min 1) and children, saved companions as chips,
// (+ Add companion) → sheet with name and relation. Every child needs an age before [Next: preferences].
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import type { Companion } from "@/lib/types";
import { Button } from "@/components/Button";
import { Chip, NumberStepper } from "@/components/Controls";
import { Input, Label } from "@/components/Field";
import { Banner } from "@/components/Feedback";
import { Sheet } from "@/components/Overlay";
import { agesAfterToggle, agesError, fitAges, missingAges } from "@/lib/ages";
import { RELATIONS, relationLabel, travelersLabel } from "@/lib/labels";
import { usersService } from "@/services/users";
import { useAction } from "@/services/useQuery";
import { ChildAgeFields, childAgeId, pickedChildren } from "../_shared/ChildAges";
import { useRequireDestination, useWizard, WizardFrame } from "../_shared/Wizard";

export function W3Travelers() {
  const router = useRouter();
  const { draft, set, me } = useWizard();
  const ready = useRequireDestination(draft);
  const [adding, setAdding] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const companions = me?.companions ?? [];
  const missing = missingAges(draft.childAges, draft.children);
  const problem = showErrors ? agesError(missing.length) : null;

  const toggle = (c: Companion) => {
    const companionIds = draft.companionIds.includes(c.id) ? draft.companionIds.filter((x) => x !== c.id) : [...draft.companionIds, c.id];
    // The counts never drop below who's picked: you + adult companions, and child companions.
    const picked = companions.filter((x) => companionIds.includes(x.id));
    const kids = picked.filter((x) => x.relation === "child").length;
    const children = Math.max(draft.children, kids);
    const childIds = (ids: string[]) => pickedChildren([...companions, c], ids).map((x) => x.id);
    set({
      companionIds,
      adults: Math.max(draft.adults, 1 + picked.length - kids),
      children,
      childAges: agesAfterToggle(draft.childAges, childIds(draft.companionIds), childIds(companionIds), children),
    });
  };

  const next = () => {
    if (missing.length > 0) {
      setShowErrors(true);
      document.getElementById(childAgeId("w3", missing[0]))?.focus();
      return;
    }
    router.push("/trips/new/preferences");
  };

  if (!ready) return null;
  return (
    <WizardFrame
      step={2}
      title="Who's going?"
      lead="Count yourself as one of the adults."
      next={{ label: "Next: preferences", onClick: next, hint: problem ? <span className="font-medium text-danger">{problem}</span> : travelersLabel(draft) }}
    >
      <div className="divide-y divide-line rounded-lg border border-line bg-surface px-4 shadow-card">
        <NumberStepper label="Adults" hint="18 and over" value={draft.adults} min={1} max={9} onChange={(adults) => set({ adults })} />
        <NumberStepper label="Children" hint="Under 18" value={draft.children} max={8} onChange={(children) => set({ children, childAges: fitAges(draft.childAges, children) })} />
        {draft.children > 0 && (
          <div className="py-4">
            <ChildAgeFields idPrefix="w3" childCount={draft.children} ages={draft.childAges} picked={pickedChildren(companions, draft.companionIds)} showErrors={showErrors} onChange={(childAges) => set({ childAges })} />
          </div>
        )}
      </div>

      <div className="mt-6">
        <h3 className="mb-1 font-sans text-base font-semibold tracking-normal text-ink">Traveling with</h3>
        <p className="mb-3 text-sm text-ink-3">
          {companions.length ? "Pick who's coming. We use it to suggest activities." : "Save the people you travel with. Next time, they're one tap away."}
        </p>
        <div className="flex flex-wrap gap-2">
          {companions.map((c) => (
            <Chip key={c.id} selected={draft.companionIds.includes(c.id)} onClick={() => toggle(c)}>
              {c.name}
              <span className="text-ink-3"> · {relationLabel(c.relation)}</span>
            </Chip>
          ))}
          <Chip onClick={() => setAdding(true)} icon={<Plus aria-hidden className="size-4" strokeWidth={1.75} />}>
            Add companion
          </Chip>
        </div>
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Add companion" size="sm">
        {adding && (
          <AddCompanionForm
            onAdded={(c) => {
              setAdding(false);
              toggle(c);
            }}
          />
        )}
      </Sheet>
    </WizardFrame>
  );
}

function AddCompanionForm({ onAdded }: { onAdded: (c: Companion) => void }) {
  const [name, setName] = useState("");
  const [relation, setRelation] = useState<Companion["relation"]>("partner");
  const [error, setError] = useState<string>();
  const add = useAction(usersService.addCompanion);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Enter their name.");
      document.getElementById("w3-name")?.focus();
      return;
    }
    const c = await add.run({ name, relation });
    if (c) {
      toast.success(`${c.name} added to this trip and your companions.`);
      onAdded(c);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Input id="w3-name" label="Name" autoComplete="off" value={name} error={error} onChange={(e) => setName(e.target.value)} />
      <div>
        <Label htmlFor="w3-rel">Relation</Label>
        <select
          id="w3-rel"
          value={relation}
          onChange={(e) => setRelation(e.target.value as Companion["relation"])}
          className="h-11 w-full rounded-sm border border-line-strong bg-surface px-3 text-base text-ink outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200"
        >
          {RELATIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>
      {add.error && <Banner tone="danger" role="alert">{add.error}</Banner>}
      <Button type="submit" block loading={add.pending}>Add companion</Button>
    </form>
  );
}
