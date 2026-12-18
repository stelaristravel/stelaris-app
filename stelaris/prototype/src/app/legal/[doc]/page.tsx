import type { Metadata } from "next";
import { LGLegal } from "@/screens/LGLegal/LGLegal";

export const metadata: Metadata = { title: "Legal" };

// LG · Terms & privacy — PROTOTYPE_SPEC §7-A
export default function Page() {
  return <LGLegal />;
}
