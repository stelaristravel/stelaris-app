import type { Metadata } from "next";
import { W4Preferences } from "@/screens/W4Preferences/W4Preferences";

export const metadata: Metadata = { title: "New trip: preferences" };

// W4 · Preferences — PROTOTYPE_SPEC §7-C
export default function Page() {
  return <W4Preferences />;
}
