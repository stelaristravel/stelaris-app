import type { Metadata } from "next";
import { PRSection } from "@/screens/PRSection/PRSection";

export const metadata: Metadata = { title: "Profile" };

// PR-S · Profile section — PROTOTYPE_SPEC §7-K
export default function Page() {
  return <PRSection />;
}
