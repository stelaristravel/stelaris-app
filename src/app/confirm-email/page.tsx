import type { Metadata } from "next";
import { ConfirmEmail } from "@/features/auth";

export const metadata: Metadata = { title: "Confirm your email" };

// A5 · Confirm email
export default function Page() {
  return <ConfirmEmail />;
}
