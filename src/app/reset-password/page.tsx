import type { Metadata } from "next";
import { NewPassword } from "@/features/auth";

export const metadata: Metadata = { title: "New password" };

// A6 · New password
export default function Page() {
  return <NewPassword />;
}
