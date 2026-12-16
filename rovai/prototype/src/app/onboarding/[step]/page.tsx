import type { Metadata } from "next";
import { A4Onboarding } from "@/screens/A4Onboarding/A4Onboarding";

export const metadata: Metadata = { title: "Get started" };

// A4 · Onboarding — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <A4Onboarding />;
}
