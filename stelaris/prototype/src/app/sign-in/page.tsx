import type { Metadata } from "next";
import { A1SignIn } from "@/screens/A1SignIn/A1SignIn";

export const metadata: Metadata = { title: "Sign in" };

// A1-S · Sign in — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <A1SignIn />;
}
