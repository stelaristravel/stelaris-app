"use client";
// Home airport search (A4 step 3, Profile › Personal information). Pre-fills the partner flight links.
import { useState } from "react";
import { Plane, Search } from "lucide-react";
import { countryName } from "@/lib/airportSearch";
import { cn } from "@/lib/cn";
import { catalogService } from "@/services/catalog";
import { useQuery } from "@/services/useQuery";
import { Button } from "@/components/Button";
import { Input } from "@/components/Field";
import { Stamp } from "@/components/Stamp";

export function AirportPicker({ value, onChange }: { value?: string; onChange: (code: string | undefined) => void }) {
  const [q, setQ] = useState("");
  const results = useQuery(`airports:${q}`, () => catalogService.searchAirports(q));
  return (
    <div>
      {value && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-md border border-olive-200 bg-olive-50 px-4 py-3">
          <span className="flex items-center gap-3">
            <Plane aria-hidden className="size-5 text-olive-600" strokeWidth={1.5} />
            <span className="text-base text-ink">Flying from</span>
            <Stamp>{value}</Stamp>
          </span>
          <Button size="sm" variant="ghost" onClick={() => onChange(undefined)}>Clear</Button>
        </div>
      )}
      <Input label="Search airports" placeholder="Country, city, airport or code" value={q} onChange={(e) => setQ(e.target.value)} leading={<Search className="size-[18px]" strokeWidth={1.5} />} autoComplete="off" />
      <div className="mt-3 max-h-72 overflow-y-auto rounded-md border border-line bg-surface" aria-live="polite">
        {results.status === "loading" && <p className="px-4 py-3 text-sm text-ink-3">Searching…</p>}
        {results.status === "error" && <p className="px-4 py-3 text-sm text-danger">{results.error}</p>}
        {results.status === "success" && results.data.length === 0 && <p className="px-4 py-3 text-sm text-ink-3">“{q.trim()}” isn&rsquo;t in this demo&rsquo;s list, which has the main airports of each country. Check the spelling, or try the country or a bigger city nearby.</p>}
        {results.status === "success" && results.data.length > 0 && (
          <ul className="divide-y divide-line" aria-label="Airports">
            {results.data.map((a) => (
              <li key={a.code}>
                <button
                  type="button"
                  aria-pressed={value === a.code}
                  onClick={() => onChange(a.code)}
                  className={cn("flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition-colors duration-fast hover:bg-sunken/60", value === a.code && "bg-olive-50")}
                >
                  <span className="w-11 font-mono text-sm font-medium text-ink">{a.code}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base text-ink">
                      {a.city}, <span className="text-ink-2">{countryName(a.country)}</span>
                    </span>
                    <span className="block truncate text-sm text-ink-3">{a.name}</span>
                  </span>
                  {value === a.code && <span className="text-sm font-medium text-olive-700">Selected</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
