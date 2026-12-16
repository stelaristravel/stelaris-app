"use client";
// Preferences → App brand. Switches the whole prototype between Rovai and the Stelaris preview:
// name, logo and palette only. Trips, documents and the flow stay exactly the same.
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { BrandMark } from "@/components/Brand";
import { BRANDS, setBrand, useBrand, type BrandId } from "@/store/brand";

const SWATCHES: Record<BrandId, [string, string, string]> = {
  rovai: ["bg-swatch-rovai-primary", "bg-swatch-rovai-paper", "bg-swatch-rovai-accent"],
  stelaris: ["bg-swatch-stelaris-primary", "bg-swatch-stelaris-paper", "bg-swatch-stelaris-accent"],
};

export function BrandPicker() {
  const brand = useBrand((s) => s.brand);
  const choose = (id: BrandId) => {
    if (id === brand) return;
    setBrand(id);
    toast.success(`${BRANDS[id].name} is on. Your trips and documents didn't change.`, { id: "brand" });
  };

  return (
    <fieldset>
      <legend className="sr-only">App brand</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(Object.keys(BRANDS) as BrandId[]).map((id) => {
          const on = id === brand;
          return (
            <label
              key={id}
              className={cn(
                "relative flex cursor-pointer items-center gap-4 rounded-md border bg-surface p-4 shadow-card transition-[border-color,box-shadow] duration-fast ease-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-olive-500",
                on ? "border-olive-600" : "border-line hover:border-line-strong hover:shadow-card-hover",
              )}
            >
              <input type="radio" name="app-brand" value={id} checked={on} onChange={() => choose(id)} className="sr-only" />
              <BrandMark brand={id} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl leading-tight text-ink">{BRANDS[id].name}</span>
                <span className="mt-0.5 block text-sm text-ink-3">{BRANDS[id].palette}</span>
                <span aria-hidden className="mt-2 flex gap-1.5">
                  {SWATCHES[id].map((c) => (
                    <span key={c} className={cn("size-4 rounded-full border border-line", c)} />
                  ))}
                </span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-fast",
                  on ? "border-olive-600" : "border-line-strong",
                )}
              >
                {on && <span className="size-2.5 rounded-full bg-olive-600" />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
