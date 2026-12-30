"use client";
// A4 · Onboarding, step 2: who you travel with, and optionally their names.
import { Plus, X } from "lucide-react";
import type { Companion, User } from "@/lib/types";
import { Button, IconButton } from "@/components/Button";
import { Input } from "@/components/Field";
import { cn } from "@/lib/cn";
import { newId } from "@/lib/ids";
import { RELATIONS, TRAVEL_STYLES } from "@/lib/labels";

export function CompanionsStep({
  style,
  setStyle,
  companions,
  setCompanions,
}: {
  style: User["travelStyle"];
  setStyle: (s: User["travelStyle"]) => void;
  companions: Companion[];
  setCompanions: (c: Companion[]) => void;
}) {
  const update = (id: string, patch: Partial<Companion>) => setCompanions(companions.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const showCompanions = style && style !== "solo";
  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Travel style">
        {TRAVEL_STYLES.map((s) => {
          const on = style === s.value;
          return (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setStyle(s.value)}
              className={cn(
                "h-14 rounded-md border text-base font-medium transition-[background-color,border-color,scale] duration-fast ease-soft active:scale-[.98]",
                on ? "border-olive-600 bg-olive-50 text-olive-700" : "border-line bg-surface text-ink-2 hover:border-line-strong",
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {showCompanions && (
        <div className="mt-8">
          <h2 className="font-sans text-base font-semibold tracking-normal">
            Add their names <span className="font-normal text-ink-3">(optional)</span>
          </h2>
          <p className="mt-1 text-sm text-ink-3">You can pick them when you plan a trip.</p>
          <ul className="mt-4 space-y-3">
            {companions.map((c, i) => (
              <li key={c.id} className="flex items-end gap-2">
                <Input className="min-w-0 flex-1" label={`Companion ${i + 1}`} value={c.name} autoComplete="off" onChange={(e) => update(c.id, { name: e.target.value })} />
                <label className="sr-only" htmlFor={`rel-${c.id}`}>Relation</label>
                <select
                  id={`rel-${c.id}`}
                  value={c.relation}
                  onChange={(e) => update(c.id, { relation: e.target.value as Companion["relation"] })}
                  className="h-11 rounded-sm border border-line-strong bg-surface px-3 text-base text-ink outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200"
                >
                  {RELATIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
                <IconButton label={`Remove ${c.name || `companion ${i + 1}`}`} onClick={() => setCompanions(companions.filter((x) => x.id !== c.id))}>
                  <X className="size-5" strokeWidth={1.5} />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            className="mt-3 -ml-3"
            icon={<Plus aria-hidden className="size-[18px]" strokeWidth={1.75} />}
            onClick={() => setCompanions([...companions, { id: newId("c"), name: "", relation: style === "family" ? "child" : style === "partner" ? "partner" : "friend" }])}
          >
            Add companion
          </Button>
        </div>
      )}
    </div>
  );
}
