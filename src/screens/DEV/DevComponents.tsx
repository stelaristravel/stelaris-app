"use client";
// /dev/components — every BRAND §8 component in its states, for quick visual review.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ArrowLeft, FileText, Hotel, Plane, Plus, Search, Wallet } from "lucide-react";
import { Button, IconButton } from "@/components/Button";
import { Checkbox, Input, Switch, Textarea } from "@/components/Field";
import { Chip, NumberStepper, SegmentedControl, Tabs } from "@/components/Controls";
import { AdvisoryStamp, Stamp, StatusStamp } from "@/components/Stamp";
import { BentoTile, ListRow, RouteLine, RowList, Stepper } from "@/components/Layout";
import { Banner, EmptyState, ErrorState, Skeleton } from "@/components/Feedback";
import { Illustration } from "@/components/Illustration";
import { Avatar, Postcard, BrandLockup, BrandMark, BrandWordmark } from "@/components/Brand";
import { ConfirmDialog, Sheet } from "@/components/Overlay";
import { PHOTOS } from "@/mocks/photos";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-4 text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export function DevComponents() {
  const [seg, setSeg] = useState<"itinerary" | "map">("itinerary");
  const [tab, setTab] = useState<"all" | "trips" | "alerts" | "account">("all");
  const [chips, setChips] = useState<string[]>(["Food"]);
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [sw, setSw] = useState(true);
  const [adults, setAdults] = useState(2);
  const [note, setNote] = useState("");

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 lg:px-10 lg:py-10">
      <Link href="/dev/screens" className="mb-4 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" strokeWidth={1.5} /> Screen index
      </Link>
      <h1 className="mb-8 text-4xl">Components</h1>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Plan a trip</Button>
          <Button variant="secondary">Add document</Button>
          <Button variant="ghost">View on map</Button>
          <Button variant="destructive">Delete trip</Button>
          <Button loading>Saving</Button>
          <Button disabled>Run itinerary</Button>
          <Button size="sm" icon={<Plus className="size-4" strokeWidth={1.75} />}>Add activity</Button>
          <IconButton label="Search"><Search className="size-5" strokeWidth={1.5} /></IconButton>
          <IconButton label="Notifications" tone="surface" dot><Wallet className="size-5" strokeWidth={1.5} /></IconButton>
        </div>
        <div className="mt-3 inline-flex rounded-lg bg-olive-700 p-4">
          <Button variant="inverse">Let Stelaris handle it</Button>
        </div>
      </Section>

      <Section title="Inputs">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Input label="Email" type="email" placeholder="you@example.com" />
          <Input label="Password" type="password" defaultValue="stelaris-demo" helper="At least 8 characters." />
          <Input label="Email" defaultValue="gonzalo@" error="Enter a full email address, like name@example.com." />
          <Input label="Search" hideLabel placeholder="Search documents, numbers, trips" leading={<Search className="size-[18px]" strokeWidth={1.5} />} />
          <Input label="Passport number" disabled defaultValue="•••• 4821" />
          <Textarea label="What should change?" maxLength={280} value={note} onChange={(e) => setNote(e.target.value)} placeholder="A car with more room for luggage." />
        </div>
        <div className="mt-4 grid grid-cols-1 max-w-md gap-2">
          <Checkbox label="Remember me" defaultChecked />
          <Switch label="Check-in reminders" description="24 hours before each flight" checked={sw} onChange={setSw} />
          <NumberStepper label="Adults" value={adults} onChange={setAdults} min={1} />
        </div>
      </Section>

      <Section title="Chips, segmented control, tabs">
        <div className="mb-4 flex flex-wrap gap-2">
          {["Food", "Culture", "Nature", "Nightlife", "Wellness"].map((c) => (
            <Chip key={c} selected={chips.includes(c)} onClick={() => setChips((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c]))}>
              {c}
            </Chip>
          ))}
          <Chip disabled>Disabled</Chip>
        </div>
        <SegmentedControl label="View" value={seg} onChange={setSeg} options={[{ value: "itinerary", label: "Itinerary" }, { value: "map", label: "Map" }]} />
        <Tabs className="mt-4" label="Notifications" value={tab} onChange={setTab} tabs={[{ value: "all", label: "All", count: 6 }, { value: "trips", label: "Trips" }, { value: "alerts", label: "Alerts" }, { value: "account", label: "Account" }]} />
      </Section>

      <Section title="Stamps">
        <div className="flex flex-wrap items-center gap-2">
          <Stamp>Early access</Stamp>
          <Stamp tone="sand">In 12 days</Stamp>
          <Stamp tone="ink">Free</Stamp>
          <Stamp tone="warning">Expires soon</Stamp>
          <Stamp tone="danger">Declined</Stamp>
          <Stamp tone="info">Detected</Stamp>
          <StatusStamp status="planned" />
          <StatusStamp status="ready_for_review" />
          <StatusStamp status="confirmed" />
          <StatusStamp status="traveling" />
          <AdvisoryStamp level={1} />
          <AdvisoryStamp level={2} />
          <AdvisoryStamp level={3} long />
          <AdvisoryStamp level={4} long />
        </div>
      </Section>

      <Section title="Stepper and route line">
        <Stepper steps={["Destination", "Dates", "Travelers", "Preferences"]} current={1} className="max-w-xl" />
        <RouteLine className="mt-6 max-w-xl" />
      </Section>

      <Section title="Bento tiles and list rows">
        <div className="grid grid-cols-4 gap-3 lg:grid-cols-12 lg:gap-4">
          <BentoTile className="col-span-4 lg:col-span-6">
            <h3 className="mb-2 text-xl">Wallet</h3>
            <RowList>
              <ListRow icon={<FileText strokeWidth={1.5} />} title="Passport" subtitle="Gonzalo Monge · •••• 4821" href="/wallet/doc-passport" />
              <ListRow icon={<Plane strokeWidth={1.5} />} iconTone="warning" title="USA Visa" subtitle="Expires Jun 10, 2027" meta={<Stamp tone="warning">Expires soon</Stamp>} href="/wallet/doc-visa" />
              <ListRow icon={<Hotel strokeWidth={1.5} />} title="Canaves Oia Hotel" subtitle="EXP-72913846" />
            </RowList>
          </BentoTile>
          <BentoTile tone="olive" className="col-span-2 lg:col-span-3">
            <h3 className="text-xl text-white">Plan a trip</h3>
            <p className="mt-1 text-sm text-olive-100">Where to next?</p>
          </BentoTile>
          <BentoTile tone="sunken" className="col-span-2 lg:col-span-3">
            <Skeleton className="mb-2 h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </BentoTile>
          <Postcard src={PHOTOS.santorini} alt="White houses on the cliffs of Oia" className="col-span-4 h-56 lg:col-span-6" stamp={<Stamp>In 12 days</Stamp>} />
          <BentoTile className="col-span-4 flex items-center gap-4 lg:col-span-6">
            <BrandMark size={32} />
            <BrandWordmark />
            <BrandLockup width={96} />
            <Avatar name="Gonzalo Monge" />
          </BentoTile>
        </div>
      </Section>

      <Section title="Empty, error, banners">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BentoTile><EmptyState title="No trips yet. Where to first?" body="Plan your first trip in a few steps." action={<Button>Plan a trip</Button>} illustration="route" /></BentoTile>
          <BentoTile><ErrorState body="We couldn't build your itinerary." onRetry={() => toast("Retrying")} /></BentoTile>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3">
          <Banner tone="offline">You&rsquo;re offline. Your trips and wallet are still available.</Banner>
          <Banner tone="warning" title="Your passport expires Oct 2027">Less than 6 months after your trip. Some countries won&rsquo;t let you in.</Banner>
          <Banner tone="info">Demo checkout — no charge.</Banner>
          <Banner tone="danger">Your card was declined.</Banner>
          <Banner tone="success">Trip saved.</Banner>
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-olive-500">
          {(["route", "suitcase", "passport", "bell", "map", "compass"] as const).map((n) => (
            <Illustration key={n} name={n} className="h-16" />
          ))}
        </div>
      </Section>

      <Section title="Overlays and toast">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setSheet(true)}>Open sheet</Button>
          <Button variant="destructive" onClick={() => setConfirm(true)}>Delete trip</Button>
          <Button variant="secondary" onClick={() => toast("Activity removed.", { action: { label: "Undo", onClick: () => toast("Restored.") } })}>Show toast</Button>
        </div>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Sunset in Oia" description="Oia · 1h 30m · $" footer={<div className="flex gap-2"><Button variant="secondary" block onClick={() => setSheet(false)}>Move to another day</Button><Button block onClick={() => setSheet(false)}>Change time</Button></div>}>
          <p className="text-ink-2">Find a spot on the castle ruins an hour early. The light turns the white houses gold.</p>
        </Sheet>
        <ConfirmDialog
          open={confirm}
          onClose={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            toast("Trip deleted.");
          }}
          title="Delete this trip?"
          body="Your Santorini itinerary and its links to documents will be removed. Documents stay in your Wallet."
          confirmLabel="Delete trip"
          destructive
        />
      </Section>
    </div>
  );
}
