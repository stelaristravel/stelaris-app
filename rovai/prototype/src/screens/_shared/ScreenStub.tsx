"use client";
// Placeholder for screens that later phases build. Shows the right chrome, the spec section
// and the states /dev/screens will review, so the shell and navigation can be walked today.
import Link from "next/link";
import { SCREENS } from "@/screens/registry";
import { BentoTile } from "@/components/Layout";
import { InnerHeader, PageTop } from "@/components/shell/Headers";
import { BrandLockup } from "@/components/Brand";
import { Stamp } from "@/components/Stamp";
import { Skeleton } from "@/components/Feedback";
import { buttonClass } from "@/components/Button";

export function ScreenStub({ id }: { id: string }) {
  const meta = SCREENS.find((s) => s.id === id)!;
  const body = (
    <BentoTile>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Stamp>{meta.id}</Stamp>
        <Stamp tone="ink">Phase {meta.phase}</Stamp>
      </div>
      <h2 className="text-2xl">{meta.title}</h2>
      <p className="mt-1 text-sm text-ink-2">
        Built in Phase {meta.phase}, per PROTOTYPE_SPEC {meta.spec}. The shell, navigation and data are live.
      </p>
      <p className="mt-4 mb-2 text-sm font-medium text-ink-2">States to review</p>
      <ul className="flex flex-wrap gap-2">
        {meta.states.map((s) => (
          <li key={s} className="rounded-full border border-line px-3 py-1 text-xs text-ink-2">{s}</li>
        ))}
      </ul>
    </BentoTile>
  );

  if (meta.chrome === "access") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
        <div className="flex justify-center">
          <BrandLockup width={120} />
        </div>
        {body}
        <Link href="/" className={buttonClass({ variant: "ghost" })}>Go to Home</Link>
      </main>
    );
  }

  if (meta.chrome === "tab") {
    return (
      <>
        <PageTop title={meta.title} />
        <div className="grid grid-cols-4 gap-3 lg:grid-cols-12 lg:gap-4">
          <div className="col-span-4 lg:col-span-7">{body}</div>
          <Skeleton className="col-span-2 h-36 rounded-lg lg:col-span-5 lg:h-auto" />
          <Skeleton className="col-span-2 h-36 rounded-lg lg:col-span-4" />
          <Skeleton className="col-span-4 h-32 rounded-lg lg:col-span-8" />
        </div>
      </>
    );
  }

  return (
    <>
      <InnerHeader title={meta.title} />
      <div className="max-w-2xl">{body}</div>
    </>
  );
}
