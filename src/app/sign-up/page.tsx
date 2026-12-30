import type { Metadata } from "next";
import { SignUp } from "@/features/auth";

export const metadata: Metadata = { title: "Create account" };

// A2 · Create account — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <SignUp />;
}
