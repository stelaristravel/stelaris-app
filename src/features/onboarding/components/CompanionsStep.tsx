"use client";
// A4 · Onboarding, step 2: who you travel with, and optionally their names. Anyone under 18 needs their age.
import { Plus, X } from "lucide-react";
import type { User } from "@/lib/types";
import { Button, IconButton } from "@/components/Button";
import { CompanionFields } from "@/components/CompanionFields";
import { cn } from "@/lib/cn";
import type { CompanionErrors } from "@/lib/companions";
import { TRAVEL_STYLES } from "@/lib/labels";
import { newRow, type CompanionRow } from "../lib/companionRows";

export const rowId = (key: string) => `comp-${key}`;

export function CompanionsStep({
  style,
  setStyle,
  rows,
  setRows,
  errors,
}: {
  style: User["travelStyle"];
  setStyle: (s: User["travelStyle"]) => void;
  rows: CompanionRow[];
  setRows: (rows: CompanionRow[]) => void;
  errors: Record<string, CompanionErrors>;
}) {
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
          <p className="mt-1 text-sm text-ink-3">You can pick them when you plan a trip. If someone is under 18, choose their age.</p>
          <ul className="mt-4 space-y-3">
            {rows.map((row, i) => (
              <li key={row.key} className="rounded-md border border-line bg-surface p-4">
                <CompanionFields
                  idPrefix={rowId(row.key)}
                  nameLabel={`Companion ${i + 1}`}
                  value={row}
                  errors={errors[row.key]}
                  onChange={(next) => setRows(rows.map((r) => (r.key === row.key ? { ...r, ...next } : r)))}
                  action={
                    <IconButton label={`Remove ${row.name.trim() || `companion ${i + 1}`}`} onClick={() => setRows(rows.filter((r) => r.key !== row.key))}>
                      <X className="size-5" strokeWidth={1.5} />
                    </IconButton>
                  }
                />
              </li>
            ))}
          </ul>
          <Button
            variant="ghost"
            className="mt-3 -ml-3"
            icon={<Plus aria-hidden className="size-[18px]" strokeWidth={1.75} />}
            onClick={() => setRows([...rows, newRow(style)])}
          >
            Add companion
          </Button>
        </div>
      )}
    </div>
  );
}
