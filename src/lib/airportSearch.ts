// Airport search by code, city, airport name or country (in English or Spanish), ignoring accents.
import type { Airport } from "@/mocks/airports";

const names = (lang: string) => new Intl.DisplayNames([lang], { type: "region" });
const EN = names("en");
const ES = names("es");
/** What people type instead of the official name. */
const ALSO: Record<string, string> = { US: "USA EE UU Estados Unidos America", GB: "UK England Scotland Inglaterra Escocia Gran Bretaña", AE: "UAE EAU", NL: "Holland Holanda", CZ: "Czech Republic República Checa", TR: "Turkey Turquía" };

export const countryName = (code: string) => EN.of(code) ?? code;
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const cache = new WeakMap<Airport, { code: string; city: string; country: string; all: string }>();
function indexOf(a: Airport) {
  let entry = cache.get(a);
  if (!entry) {
    const country = fold(`${countryName(a.country)} ${ES.of(a.country) ?? ""} ${ALSO[a.country] ?? ""}`);
    const city = fold(a.city);
    entry = { code: a.code.toLowerCase(), city, country, all: ` ${a.code.toLowerCase()} ${city} ${fold(a.name)} ${country}` };
    cache.set(a, entry);
  }
  return entry;
}

/** Every word has to start a word of the airport. Best match first: code, then city, then the rest. */
export function searchAirports(list: Airport[], query: string): Airport[] {
  const q = fold(query);
  if (!q) return [];
  const words = q.split(" ");
  const rank = (a: Airport) => {
    const i = indexOf(a);
    return i.code === q ? 0 : i.city.startsWith(q) ? 1 : ` ${i.city}`.includes(` ${q}`) ? 2 : 3;
  };
  return list
    .filter((a) => words.every((w) => indexOf(a).all.includes(` ${w}`)))
    .map((a, n) => ({ a, n, r: rank(a) }))
    .sort((x, y) => x.r - y.r || x.n - y.n)
    .map((x) => x.a);
}
