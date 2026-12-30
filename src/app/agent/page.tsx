import type { Metadata } from "next";
import { M4Agent } from "@/screens/M4Agent/M4Agent";

export const metadata: Metadata = { title: "Agent" };

// M4 · Your agent — PROTOTYPE_SPEC §7-G
export default function Page() {
  return <M4Agent />;
}
