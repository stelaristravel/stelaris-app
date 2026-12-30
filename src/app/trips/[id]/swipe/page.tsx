import type { Metadata } from "next";
import { SWSwipe } from "@/screens/SWSwipe/SWSwipe";

export const metadata: Metadata = { title: "Choose activities" };

// SW · Swipe activities — PROTOTYPE_SPEC §7-D
export default function Page() {
  return <SWSwipe />;
}
