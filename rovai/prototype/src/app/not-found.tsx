import Link from "next/link";
import { Illustration } from "@/components/Illustration";
import { buttonClass } from "@/components/Button";

// 404 (PROTOTYPE_SPEC §7-L)
export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 px-4 text-center">
      <Illustration name="compass" className="h-24" />
      <h1 className="text-3xl">This page took a wrong turn.</h1>
      <p className="text-sm text-ink-2">The link may be old, or the trip was removed.</p>
      <Link href="/" className={buttonClass({ variant: "primary" }) + " mt-2"}>
        Go home
      </Link>
    </div>
  );
}
