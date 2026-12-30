import type { Metadata } from "next";
import { ForgotPassword } from "@/features/auth";

export const metadata: Metadata = { title: "Reset password" };

// A3 · Forgot password — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <ForgotPassword />;
}
