"use client";
// Airports near home (A4 step 3, Profile › Personal information): up to five. They pre-fill the partner flight links.
import { useState } from "react";
import { Check, Search, X } from "lucide-react";
import { countryName } from "@/lib/airportSearch";
import { MAX_HOME_AIRPORTS, toggleAirport } from "@/lib/homeAirports";
import { cn } from "@/lib/cn";
import { catalogService } from "@/services/catalog";
import { useQuery } from "@/services/useQuery";
import { Input } from "@/components/Field";

export function AirportPicker({ value, onChange }: { value: string[]; onChange: (codes: string[]) => void }) {
  const [q, setQ] = useState("");
  const results = useQuery(`airports:${q}`, () => catalogService.searchAirports(q));
  const full = value.length >= MAX_HOME_AIRPORTS;
  return (
    <div>
      {/* Always there, also empty: the list below doesn't jump while picking several. */}
      <div className={cn("mb-5 rounded-md border px-4 py-3", value.length > 0 ? "border-olive-200 bg-olive-50" : "border-line bg-surface")}>
        <div className="flex min-h-8 flex-wrap items-center gap-2">
          {value.length === 0 && <span className="text-base text-ink-3">No airports yet.</span>}
          {value.map((code) => (
            <button
              key={code}
              type="button"
              aria-label={`Remove ${code}`}
              onClick={() => onChange(toggleAirport(value, code))}
              className="relative inline-flex h-8 items-center gap-1 rounded-full border border-olive-600 bg-surface pr-2 pl-3 font-mono text-sm font-medium text-olive-700 transition-[background-color,scale] duration-fast ease-soft before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] hover:bg-olive-50 active:scale-[.98]"
            >
              {code}
              <X aria-hidden className="size-4" strokeWidth={1.75} />
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-3" role="status">
          {full
            ? `${MAX_HOME_AIRPORTS} of ${MAX_HOME_AIRPORTS}. Remove one to change it.`
            : value.length > 1
              ? `Flight searches start with ${value[0]}.`
              : `Add up to ${MAX_HOME_AIRPORTS}.`}
        </p>
      </div>
      <Input label="Search airports" placeholder="Country, city, airport or code" value={q} onChange={(e) => setQ(e.target.value)} leading={<Search className="size-[18px]" strokeWidth={1.5} />} autoComplete="off" />
      <div className="mt-3 max-h-72 overflow-y-auto rounded-md border border-line bg-surface">
        <div aria-live="polite">
          {results.status === "loading" && <p className="px-4 py-3 text-sm text-ink-3">Searching…</p>}
          {results.status === "error" && <p className="px-4 py-3 text-sm text-danger">{results.error}</p>}
          {results.status === "success" && results.data.length === 0 && <p className="px-4 py-3 text-sm text-ink-3">“{q.trim()}” isn&rsquo;t in this demo&rsquo;s list, which has the main airports of each country. Check the spelling, or try the country or a bigger city nearby.</p>}
        </div>
        {results.status === "success" && results.data.length > 0 && (
          <ul className="divide-y divide-line" aria-label="Airports">
            {results.data.map((a) => {
              const on = value.includes(a.code);
              return (
                <li key={a.code}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={full && !on}
                    onClick={() => onChange(toggleAirport(value, a.code))}
                    className={cn("flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition-colors duration-fast enabled:hover:bg-sunken/60 disabled:opacity-45", on && "bg-olive-50")}
                  >
                    <span className="w-11 font-mono text-sm font-medium text-ink">{a.code}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base text-ink">
                        {a.city}, <span className="text-ink-2">{countryName(a.country)}</span>
                      </span>
                      <span className="block truncate text-sm text-ink-3">{a.name}</span>
                    </span>
                    {on && <Check aria-hidden className="size-5 shrink-0 text-olive-700" strokeWidth={2} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
