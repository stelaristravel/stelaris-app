import type { Metadata } from "next";
import { Onboarding } from "@/features/onboarding";

export const metadata: Metadata = { title: "Get started" };

// A4 · Onboarding — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <Onboarding />;
}
