import type { Metadata } from "next";
import { SignIn } from "@/features/auth";

export const metadata: Metadata = { title: "Sign in" };

// A1-S · Sign in — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <SignIn />;
}
