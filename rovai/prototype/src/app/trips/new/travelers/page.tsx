import type { Metadata } from "next";
import { W3Travelers } from "@/screens/W3Travelers/W3Travelers";

export const metadata: Metadata = { title: "New trip: travelers" };

// W3 · Travelers — PROTOTYPE_SPEC §7-C
export default function Page() {
  return <W3Travelers />;
}
