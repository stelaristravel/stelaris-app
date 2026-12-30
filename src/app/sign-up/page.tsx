import type { Metadata } from "next";
import { A2SignUp } from "@/screens/A2SignUp/A2SignUp";

export const metadata: Metadata = { title: "Create account" };

// A2 · Create account — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <A2SignUp />;
}
