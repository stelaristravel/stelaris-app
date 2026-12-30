// “Get there” (TL, I1, Today): where an itinerary item happens, in words a driver or a map search understands,
// and the links that start a route from wherever the traveler is. Pure: no location is read by the app.
import type { Activity, ItineraryItem, Trip } from "./types";

export type Place = { /** what to show and share */ address: string; /** false = only the neighborhood is known */ exact: boolean };

type Where = { city: string; country: string; airportCode: string; airportName: string };

const join = (...parts: (string | undefined)[]) => {
  const out: string[] = [];
  for (const p of parts) if (p && !out.some((x) => x.toLowerCase().includes(p.toLowerCase()))) out.push(p);
  return out.join(", ");
};

/** Null when there is nowhere to go (free time, or an item without a place). */
export function placeFor(item: ItineraryItem, activity: Activity | undefined, dest: Where, hotel?: Trip["hotel"]): Place | null {
  switch (item.kind) {
    case "activity":
      return { address: join(activity?.title ?? item.title, activity?.area ?? item.area, dest.city, dest.country), exact: true };
    case "flight":
      // The flight in leaves from home: the airport to reach is only known for the flight back.
      if (!item.title.startsWith("Departure")) return null;
      return { address: join(`${dest.airportName} (${dest.airportCode})`, dest.city, dest.country), exact: true };
    case "checkin":
    case "transfer":
      if (hotel) return { address: join(hotel.title, hotel.place, dest.city, dest.country), exact: true };
      return item.area ? { address: join(item.area, dest.city, dest.country), exact: false } : null;
    case "meal":
      return item.area ? { address: join(item.area, dest.city, dest.country), exact: false } : null;
    default:
      return null;
  }
}

/** Google Maps URLs API. Without an origin, Maps starts from the phone's own location. */
export const googleDirections = (address: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
