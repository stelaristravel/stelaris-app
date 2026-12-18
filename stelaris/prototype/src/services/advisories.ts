"use client";
// advisories service (mock). Real levels come from the U.S. State Department feed later.
import type { AdvisoryLevel, Destination } from "@/lib/types";
import { useDb } from "@/store/db";
import { destinationById } from "@/mocks/destinations";
import { request, ServiceError } from "./core";

export const ADVISORY_LABELS: Record<AdvisoryLevel, string> = {
  1: "Exercise normal precautions",
  2: "Exercise increased caution",
  3: "Reconsider travel",
  4: "Do not travel",
};

const SUMMARIES: Record<string, string> = {
  GR: "Exercise increased caution in Greece due to the risk of terrorism.",
  GB: "Exercise increased caution in the United Kingdom due to terrorism.",
  PT: "Exercise normal precautions in Portugal.",
  JP: "Exercise normal precautions in Japan.",
  MX: "Exercise increased caution in Mexico City due to crime. Some states have higher levels.",
  CO: "Reconsider travel to Colombia due to crime and terrorism. Some areas have higher levels.",
  // S7 demo: the summary follows the level when the Demo panel changes it.
  "CO:2": "Exercise increased caution in Colombia due to crime and terrorism. Some areas have higher levels.",
};

/** A destination with the current advisory: the seed level unless the demo changed it (S7). */
export function withAdvisory<D extends Destination>(d: D): D {
  const o = useDb.getState().advisoryOverrides?.[d.countryCode];
  return o ? { ...d, advisoryLevel: o.level, advisoryUpdated: o.updated } : d;
}

export const advisoriesService = {
  forDestination: (destinationId: string) =>
    request(() => {
      const found = destinationById(destinationId);
      if (!found) throw new ServiceError("not_found", "We couldn't find that destination.");
      const d = withAdvisory(found);
      return {
        level: d.advisoryLevel,
        label: ADVISORY_LABELS[d.advisoryLevel],
        country: d.country,
        summary: SUMMARIES[`${d.countryCode}:${d.advisoryLevel}`] ?? SUMMARIES[d.countryCode] ?? "",
        updated: d.advisoryUpdated,
        url: "https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html",
      };
    }, { latency: 300 }),
};
