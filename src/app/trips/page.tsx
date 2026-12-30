import type { Metadata } from "next";
import { T1Trips } from "@/screens/T1Trips/T1Trips";

export const metadata: Metadata = { title: "Trips" };

// T1 · Trips — PROTOTYPE_SPEC §7-H
export default function Page() {
  return <T1Trips />;
}
