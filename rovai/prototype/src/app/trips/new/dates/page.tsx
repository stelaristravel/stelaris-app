import type { Metadata } from "next";
import { W2Dates } from "@/screens/W2Dates/W2Dates";

export const metadata: Metadata = { title: "New trip: dates" };

// W2 · Dates — PROTOTYPE_SPEC §7-C
export default function Page() {
  return <W2Dates />;
}
