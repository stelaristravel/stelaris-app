"use client";
// A1 layout (PROTOTYPE_SPEC §7-A): split bento on desktop — postcard photo tile + full lockup + tagline
// on the left, the form tile on the right. On mobile the photo becomes a short band on top.
import type { ReactNode } from "react";
import { BrandLockup } from "@/components/Brand";
import { PHOTOS } from "@/mocks/photos";
import { Photo } from "@/components/Photo";

const PHOTO = PHOTOS.santoriniDusk; // Unsplash photo-1580502304784-8985b7eb7260 (placeholder)
const ALT = "Rooftops of Santorini at dusk, seen from a quiet terrace";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="min-h-dvh lg:grid lg:grid-cols-12 lg:gap-4 lg:p-4">
      {/* Photo: a short band on mobile, a postcard tile on desktop */}
      <div className="relative h-40 overflow-hidden sm:h-52 lg:col-span-6 lg:h-auto lg:min-h-[calc(100dvh-2rem)] lg:rounded-lg lg:border lg:border-line lg:bg-surface lg:p-1.5 xl:col-span-7">
        <div className="relative h-full w-full overflow-hidden lg:rounded-md">
          <Photo src={PHOTO} alt={ALT} fill loading="eager" fetchPriority="high" sizes="(min-width: 1024px) 55vw, 100vw" className="photo-grade object-cover" />
          {/* ink overlay ≥ 60% only where text sits (BRAND §9) */}
          <div aria-hidden className="absolute inset-x-0 bottom-0 hidden h-2/3 bg-gradient-to-t from-ink/70 via-ink/45 to-transparent lg:block" />
          <div className="absolute inset-x-0 bottom-0 hidden p-10 lg:block">
            <BrandLockup white width={150} />
            <p className="mt-5 max-w-sm font-display text-4xl leading-tight text-white">Your journey, perfectly mapped.</p>
            <p className="mt-3 max-w-sm text-base text-white/85">Plan it yourself, or let our team plan and book it. You approve everything.</p>
          </div>
        </div>
      </div>

      <div className="relative -mt-6 rounded-t-xl bg-paper px-4 pt-7 pb-12 sm:px-8 lg:col-span-6 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:rounded-lg lg:border lg:border-line lg:bg-surface lg:px-10 lg:py-12 xl:col-span-5">
        <div className="mx-auto w-full max-w-[400px]">
          <div className="mb-7 flex justify-center lg:hidden">
            <BrandLockup width={112} />
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}

/** Heading block used by every access screen. */
export function AuthHeading({ title, body }: { title: ReactNode; body?: ReactNode }) {
  return (
    <div className="mb-7 text-center lg:text-left">
      <h1 className="text-3xl leading-tight">{title}</h1>
      {body && <p className="mt-2 text-base text-ink-2">{body}</p>}
    </div>
  );
}

/** "or" divider between the form and the social buttons. */
export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-3 text-sm text-ink-3" role="separator">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
