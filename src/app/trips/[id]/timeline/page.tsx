import type { Metadata } from "next";
import { TLTimeline } from "@/screens/TLTimeline/TLTimeline";

export const metadata: Metadata = { title: "Timeline" };

// TL · Timeline — PROTOTYPE_SPEC §7-H
export default function Page() {
  return <TLTimeline />;
}
