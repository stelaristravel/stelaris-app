import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackToSignIn() {
  return (
    <Link href="/sign-in" className="mt-6 flex items-center justify-center gap-1.5 rounded-sm py-2 text-sm font-semibold text-olive-600 hover:underline">
      <ArrowLeft aria-hidden className="size-4" strokeWidth={1.75} />
      Back to sign in
    </Link>
  );
}
