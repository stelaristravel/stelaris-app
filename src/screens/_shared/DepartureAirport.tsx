"use client";
// Which of the traveler's airports a flight search starts from (T2 Bookings, TR). Partner links take only one.
import { useState } from "react";
import { Chip } from "@/components/Controls";

/** Starts with their first airport. Undefined when they have none. */
export function useDeparture(airports: string[]) {
  const [picked, setPicked] = useState<string>();
  const from = picked && airports.includes(picked) ? picked : airports[0];
  return [from as string | undefined, setPicked] as const;
}

/** Nothing to choose with a single airport. */
export function DepartureAirport({ airports, value, onChange, className }: { airports: string[]; value: string; onChange: (code: string) => void; className?: string }) {
  if (airports.length < 2) return null;
  return (
    <div role="group" aria-label="Fly from" className={className}>
      <p aria-hidden className="mb-2 text-sm text-ink-3">Fly from</p>
      <div className="flex flex-wrap gap-2">
        {airports.map((code) => (
          <Chip key={code} selected={code === value} onClick={() => onChange(code)}>
            <span className="font-mono">{code}</span>
          </Chip>
        ))}
      </div>
    </div>
  );
}
