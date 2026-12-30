"use client";
// Hotels by country (HT): five hotels with a link to each one's own page, the trip's country first (mocks/hotels).
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { Select } from "@/components/Field";
import { BentoTile } from "@/components/Layout";
import { TextReveal } from "@/components/TextReveal";
import { countryName } from "@/lib/airportSearch";
import { hotelCountries, hotelsIn } from "@/lib/hotels";
import type { Destination } from "@/lib/types";
import { useBrandName } from "@/store/brand";

export function HotelsByCountry({ destination }: { destination: Pick<Destination, "city" | "countryCode"> }) {
  const brandName = useBrandName();
  const [code, setCode] = useState(destination.countryCode);
  const hotels = hotelsIn(code, destination.city);
  const countries = hotelCountries();
  const listed = countries.includes(code);
  return (
    <BentoTile>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <TextReveal as="h2" mode="scroll" className="text-xl lg:text-2xl">Hotels by country</TextReveal>
          <p className="mt-1 max-w-[60ch] text-base text-ink-2">
            Well-known hotels, linked to their own websites. This isn&rsquo;t a ranking, and {brandName} hasn&rsquo;t checked rooms or prices for your dates.
          </p>
        </div>
        <Select label="Country" value={code} onChange={(e) => setCode(e.target.value)} className="shrink-0 sm:w-60">
          {!listed && <option value={code}>{countryName(code)}</option>}
          {countries.map((c) => (
            <option key={c} value={c}>{countryName(c)}</option>
          ))}
        </Select>
      </div>
      {hotels.length === 0 ? (
        <p className="mt-5 text-base text-ink-2">No hotels listed for {countryName(code)} yet. Choose another country.</p>
      ) : (
        <ul aria-label={`Hotels in ${countryName(code)}`} className="mt-3 -mb-2 divide-y divide-line">
          {hotels.map((h) => (
            <li key={h.url}>
              <a
                href={h.url}
                target="_blank"
                rel="noopener noreferrer"
                className="-mx-2 flex min-h-14 items-center gap-3 rounded-md px-2 py-2.5 transition-colors duration-fast hover:bg-sunken/60"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-medium text-ink">{h.name}</span>
                  <span className="block text-sm text-ink-2">{h.city}</span>
                </span>
                <span className="sr-only">(hotel website, opens in a new tab)</span>
                <ExternalLink aria-hidden className="size-4 shrink-0 text-ink-3" strokeWidth={1.75} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </BentoTile>
  );
}
