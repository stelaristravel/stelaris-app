"use client";
// “Get there” inside an itinerary item (I1, TL): directions from wherever the traveler is, or the place in words
// to give a driver. The app never reads the location: the maps app does, on its own permission.
import { Check, Copy, Navigation, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { googleDirections, type Place } from "@/lib/directions";
import { Button, buttonClass } from "@/components/Button";

export function GetThere({ place }: { place: Place }) {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(place.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Copied. Paste it in Uber or send it to your driver.");
    } catch {
      toast.error("Couldn't copy. Press and hold the address to copy it.");
    }
  };
  const share = async () => {
    try {
      await navigator.share({ text: place.address, url: googleDirections(place.address) });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) copy(); // closing the share sheet isn't an error
    }
  };

  return (
    <section aria-label="Get there" className="rounded-md border border-line p-4">
      <h3 className="font-sans text-base font-semibold tracking-normal text-ink">Get there</h3>
      <p className="mt-1 text-base text-ink-2 select-text">{place.address}</p>
      {!place.exact && <p className="mt-1 text-sm text-ink-3">That&rsquo;s the neighborhood. Check the exact place before you leave.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={googleDirections(place.address)} target="_blank" rel="noopener noreferrer" className={buttonClass({ size: "sm" })}>
          <Navigation aria-hidden className="size-4" strokeWidth={1.75} />
          Directions
          <span className="sr-only">(opens Google Maps in a new tab)</span>
        </a>
        <Button variant="secondary" size="sm" onClick={copy} icon={copied ? <Check aria-hidden className="size-4" strokeWidth={2} /> : <Copy aria-hidden className="size-4" strokeWidth={1.75} />}>
          {copied ? "Copied" : "Copy address"}
        </Button>
        {canShare && (
          <Button variant="secondary" size="sm" onClick={share} icon={<Share2 aria-hidden className="size-4" strokeWidth={1.75} />}>
            Share
          </Button>
        )}
      </div>
      <p className="mt-2.5 text-sm text-ink-3">Directions open in Google Maps, from where you are. Going by car? Give the address to Uber or your driver.</p>
    </section>
  );
}
