// The airports a traveler flies from, in the order they were chosen. The first is where flight searches start.
export const MAX_HOME_AIRPORTS = 5;

/** Adds it at the end, or removes it. With the list full, nothing is added. */
export function toggleAirport(codes: string[], code: string): string[] {
  if (codes.includes(code)) return codes.filter((c) => c !== code);
  return codes.length < MAX_HOME_AIRPORTS ? [...codes, code] : codes;
}
