import type { Metadata } from "next";
import { A3ForgotPassword } from "@/screens/A3ForgotPassword/A3ForgotPassword";

export const metadata: Metadata = { title: "Reset password" };

// A3 · Forgot password — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <A3ForgotPassword />;
}
