"use client";
// /dev/screens — every screen in every state, for the Tuesday review (PROTOTYPE_SPEC §5, §10).
// Grouped index of every screen ID with its review states (?state=) and optional live previews (390px frames).
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { OVERLAYS, SCREENS } from "@/screens/registry";
import { BrandWordmark } from "@/components/Brand";
import { Stamp } from "@/components/Stamp";
import { Switch } from "@/components/Field";
import { Button, buttonClass } from "@/components/Button";
import { Banner } from "@/components/Feedback";
import { openSavedDemo } from "@/store/actions";
import { useWorld } from "@/store/world";
import { useDemo } from "@/store/demo";

const groups = [...new Set(SCREENS.map((s) => s.group))];
const BUILT_UP_TO = 5; // current phase; screens from later phases show as stubs

export function DevScreens() {
  const [live, setLive] = useState(false);
  const scenario = useDemo((s) => s.scenarioId);
  const inDemo = useWorld((s) => s.demo);
  const withState = (url: string, state: string, i: number) => (i === 0 ? url : `${url}${url.includes("?") ? "&" : "?"}state=${state}`);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-10 lg:py-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" className="mb-4 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
            <ArrowLeft className="size-4" strokeWidth={1.5} /> Back to the app
          </Link>
          <div className="flex items-center gap-3">
            <BrandWordmark size={28} />
            <Stamp tone="ink">Screen index</Stamp>
          </div>
          <h1 className="mt-3 text-4xl">Every screen, every state</h1>
          <p className="mt-1 max-w-[60ch] text-ink-2">
            {SCREENS.length} screens and {OVERLAYS.length} overlays from PROTOTYPE_SPEC §7. Previews use the current demo data
            {scenario ? ` (${scenario})` : ""}. Load a scenario from the Demo panel to change it.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-80">
          <Switch label="Live previews" description="Loads each screen in a 390px frame" checked={live} onChange={setLive} />
          <Link href="/dev/components" className={buttonClass({ variant: "secondary", size: "sm" })}>
            Component gallery
          </Link>
        </div>
      </header>

      {!inDemo && (
        <Banner
          className="mb-8"
          title="These screens need the demo data."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                openSavedDemo();
                window.location.reload();
              }}
            >
              Open the demo
            </Button>
          }
        >
          Real accounts stay as they are. You can leave the demo from its panel.
        </Banner>
      )}

      {groups.map((group) => (
        <section key={group} className="mb-12" aria-labelledby={`g-${group}`}>
          <h2 id={`g-${group}`} className="mb-4 text-2xl">{group}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {SCREENS.filter((s) => s.group === group).map((s) => (
              <article key={s.id} className="flex flex-col rounded-lg border border-line bg-surface p-4 shadow-card">
                <div className="mb-2 flex items-center gap-2">
                  <Stamp>{s.id}</Stamp>
                  <Stamp tone={s.phase <= BUILT_UP_TO ? "olive" : "ink"}>{s.phase <= BUILT_UP_TO ? "Built" : `Phase ${s.phase}`}</Stamp>
                  <span className="ml-auto text-xs text-ink-3">{s.spec}</span>
                </div>
                <h3 className="text-lg">{s.title}</h3>
                <p className="mb-3 truncate font-mono text-xs text-ink-3">{s.route}</p>
                {live && (
                  <div className="relative mb-3 h-[338px] overflow-hidden rounded-md border border-line bg-paper">
                    <iframe
                      title={`${s.title} preview`}
                      src={`${s.sample}${s.sample.includes("?") ? "&" : "?"}demo=embed`}
                      loading="lazy"
                      className="pointer-events-none absolute top-0 left-0 h-[844px] w-[390px] origin-top-left scale-[0.4]"
                      tabIndex={-1}
                    />
                  </div>
                )}
                <ul className="mt-auto flex flex-wrap gap-1.5" aria-label="States">
                  {s.states.map((st, i) => (
                    <li key={st}>
                      <Link
                        href={withState(s.sample, st, i)}
                        className="inline-flex h-8 items-center rounded-full border border-line px-3 text-xs text-ink-2 transition-colors duration-fast hover:border-line-strong hover:text-ink"
                      >
                        {st}
                      </Link>
                    </li>
                  ))}
                  <li className="ml-auto">
                    <Link href={s.sample} className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-olive-700 hover:bg-olive-50">
                      Open <ExternalLink className="size-3.5" strokeWidth={1.5} />
                    </Link>
                  </li>
                </ul>
              </article>
            ))}
          </div>
        </section>
      ))}

      <section aria-labelledby="g-overlays">
        <h2 id="g-overlays" className="mb-4 text-2xl">L · Overlays & system</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OVERLAYS.map((o) => (
            <article key={o.id} className="rounded-lg border border-line bg-surface p-4 shadow-card">
              <div className="mb-2 flex items-center gap-2">
                <Stamp>{o.id}</Stamp>
                <Stamp tone={o.phase <= BUILT_UP_TO ? "olive" : "ink"}>{o.phase <= BUILT_UP_TO ? "Built" : `Phase ${o.phase}`}</Stamp>
              </div>
              <h3 className="text-lg">{o.title}</h3>
              <p className="text-xs text-ink-3">{o.spec}</p>
              {o.id === "404" && <Link href="/this-page-does-not-exist" className="mt-2 inline-block text-sm text-olive-700 underline">Open 404</Link>}
              {o.id !== "404" && <Link href="/dev/components" className="mt-2 inline-block text-sm text-olive-700 underline">See in gallery</Link>}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
