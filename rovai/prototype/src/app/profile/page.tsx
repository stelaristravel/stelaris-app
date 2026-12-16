import type { Metadata } from "next";
import { PRProfile } from "@/screens/PRProfile/PRProfile";

export const metadata: Metadata = { title: "Profile" };

// PR · Profile — PROTOTYPE_SPEC §7-K
export default function Page() {
  return <PRProfile />;
}
