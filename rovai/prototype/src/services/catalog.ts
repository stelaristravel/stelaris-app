"use client";
// catalog service (mock): destinations, activities, airports.
import { DESTINATIONS, destinationById } from "@/mocks/destinations";
import { activitiesFor } from "@/mocks/activities";
import { AIRPORTS } from "@/mocks/people";
import { request, ServiceError } from "./core";
import { withAdvisory } from "./advisories";

export const catalogService = {
  destinations: () => request(() => DESTINATIONS.map(withAdvisory)),

  searchDestinations: (query: string) =>
    request(() => {
      const q = query.trim().toLowerCase();
      if (!q) return DESTINATIONS.map(withAdvisory);
      return DESTINATIONS.map(withAdvisory).filter((d) => `${d.city} ${d.country} ${d.airportCode}`.toLowerCase().includes(q));
    }, { latency: 250 }),

  destination: (id: string) =>
    request(() => {
      const d = destinationById(id);
      if (!d) throw new ServiceError("not_found", "We couldn't find that destination.");
      return withAdvisory(d);
    }),

  activities: (destinationId: string) => request(() => activitiesFor(destinationId)),

  searchAirports: (query: string) =>
    request(() => {
      const q = query.trim().toLowerCase();
      return q ? AIRPORTS.filter((a) => `${a.code} ${a.city} ${a.name}`.toLowerCase().includes(q)) : AIRPORTS;
    }, { latency: 200 }),
};
