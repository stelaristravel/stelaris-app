"use client";
// PR-S · Profile section — PROTOTYPE_SPEC §7-K. /profile/:section
// personal · companions · billing · loyalty · preferences · security · help
import { detectContactType } from "@/lib/contact";
import { useState, type FormEvent } from "react";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { FileText, Hotel, LifeBuoy, Mail, Pencil, Plane, Plus, ScrollText, ShieldCheck, Trash2, UserRound } from "lucide-react";
import type { Companion, Interest, LoyaltyProgram, User, UserSettings } from "@/lib/types";
import { Button, ButtonLink, IconButton } from "@/components/Button";
import { Chip, SegmentedControl } from "@/components/Controls";
import { Input, Label, Switch } from "@/components/Field";
import { Banner, EmptyState, ErrorState, LoadingBlock, Skeleton } from "@/components/Feedback";
import { BentoTile, ListRow, RowList, TileHeader } from "@/components/Layout";
import { ConfirmDialog, Sheet } from "@/components/Overlay";
import { Stamp } from "@/components/Stamp";
import { InnerHeader } from "@/components/shell/Headers";
import { formatDate, formatPrice } from "@/lib/format";
import { INTERESTS, RELATIONS, relationLabel } from "@/lib/labels";
import { PaceSlider } from "@/components/PaceSlider";
import { authService } from "@/features/auth";
import { PLANS, plansService } from "@/services/plans";
import { usersService } from "@/services/users";
import { useAction, useQuery } from "@/services/useQuery";
import { PROFILE_SECTIONS } from "../PRProfile/PRProfile";
import { AirportPicker } from "../_shared/AirportPicker";
import { BrandPicker } from "../_shared/BrandPicker";
import { useRouteId, useToday } from "../_shared/hooks";
import { useBranded } from "@/store/brand";
import { useWorld } from "@/store/world";

type SectionId = (typeof PROFILE_SECTIONS)[number]["id"];
const isSection = (s: string): s is SectionId => PROFILE_SECTIONS.some((x) => x.id === s);

/** Placeholder until the support inbox exists (listed in the Phase 2 report). */
const SUPPORT_EMAIL = "support@rovai.example";

const selectClass =
  "h-11 w-full rounded-sm border border-line-strong bg-surface px-3 text-base text-ink outline-none focus:border-olive-500 focus:ring-[3px] focus:ring-olive-200";

export function PRSection() {
  const section = useRouteId("section");
  const me = useQuery("me", usersService.me);
  if (!isSection(section)) notFound();
  const meta = PROFILE_SECTIONS.find((s) => s.id === section)!;

  return (
    <>
      <InnerHeader title={meta.title} back="/profile" />
      <div className="max-w-2xl">
        {me.status === "loading" && (
          <LoadingBlock label="Loading">
            <Skeleton className="h-12" />
            <Skeleton className="mt-3 h-12" />
            <Skeleton className="mt-3 h-12" />
          </LoadingBlock>
        )}
        {me.status === "error" && <ErrorState body={me.error} onRetry={me.retry} />}
        {me.status === "success" && (
          <>
            {section === "personal" && <Personal user={me.data} />}
            {section === "companions" && <Companions user={me.data} />}
            {section === "billing" && <Billing user={me.data} />}
            {section === "loyalty" && <Loyalty user={me.data} />}
            {section === "preferences" && <Preferences user={me.data} />}
            {section === "security" && <Security />}
            {section === "help" && <Help />}
          </>
        )}
      </div>
    </>
  );
}

// ---- Personal information ----

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Personal({ user }: { user: User }) {
  const demo = useWorld((s) => s.demo);
  const [f, setF] = useState({ firstName: user.firstName, lastName: user.lastName, email: user.email, phone: user.phone ?? "" });
  const [airport, setAirport] = useState(user.homeAirport);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof f, string>>>({});
  const save = useAction(usersService.update);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!f.firstName.trim()) next.firstName = "Enter your first name.";
    if (!f.lastName.trim()) next.lastName = "Enter your last name.";
    if (!EMAIL.test(f.email.trim())) next.email = "Enter an email like name@example.com.";
    if (f.phone.trim() && detectContactType(f.phone) !== "phone") next.phone = "Enter a phone number with 7 to 15 digits, like +1 305 555 0142.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(`pi-${first}`)?.focus();
      return;
    }
    const ok = await save.run({ firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim(), phone: f.phone.trim() || undefined, homeAirport: airport });
    if (ok) toast.success("Your information is saved.");
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <BentoTile className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input id="pi-firstName" label="First name" autoComplete="given-name" value={f.firstName} error={errors.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} />
          <Input id="pi-lastName" label="Last name" autoComplete="family-name" value={f.lastName} error={errors.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} />
        </div>
        {/* On a real account this is the sign-in email. Changing it needs its own confirmation, not built yet. */}
        <Input id="pi-email" label="Email" type="email" autoComplete="email" readOnly={!demo} helper={demo ? undefined : "You sign in with this email."} value={f.email} error={errors.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <Input id="pi-phone" label="Phone" type="tel" autoComplete="tel" optional helper="Your advisor only calls about your trips." value={f.phone} error={errors.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      </BentoTile>
      <BentoTile>
        <TileHeader title="Home airport" />
        <p className="-mt-2 mb-4 text-sm text-ink-3">We use it to pre-fill flight searches.</p>
        <AirportPicker value={airport} onChange={setAirport} />
      </BentoTile>
      {save.error && <Banner tone="danger" role="alert">{save.error}</Banner>}
      <Button type="submit" loading={save.pending} className="w-full sm:w-auto">Save changes</Button>
    </form>
  );
}

// ---- Travel companions ----

type CompanionDraft = { id?: string; name: string; relation: Companion["relation"]; birthYear: string };

function Companions({ user }: { user: User }) {
  const [draft, setDraft] = useState<CompanionDraft | null>(null);
  const [removing, setRemoving] = useState<Companion | null>(null);
  const remove = useAction(usersService.removeCompanion);

  const onRemove = async () => {
    if (!removing) return;
    if (await remove.run(removing.id)) {
      toast.success(`${removing.name} removed from your companions.`);
      setRemoving(null);
      setDraft(null);
    }
  };

  return (
    <>
      <BentoTile>
        <TileHeader
          title="Who you travel with"
          action={
            <Button size="sm" variant="secondary" icon={<Plus aria-hidden className="size-4" strokeWidth={1.75} />} onClick={() => setDraft({ name: "", relation: "partner", birthYear: "" })}>
              Add companion
            </Button>
          }
        />
        {user.companions.length === 0 ? (
          <EmptyState compact illustration={null} title="No companions yet." body="Add the people you travel with. You can pick them when you plan a trip." />
        ) : (
          <RowList className="-mx-1">
            {user.companions.map((c) => (
              <ListRow
                key={c.id}
                icon={<UserRound strokeWidth={1.5} />}
                title={c.name}
                subtitle={[relationLabel(c.relation), c.birthYear && `Born ${c.birthYear}`].filter(Boolean).join(" · ")}
                trailing={<Pencil aria-hidden className="size-4 text-ink-3" strokeWidth={1.5} />}
                onClick={() => setDraft({ id: c.id, name: c.name, relation: c.relation, birthYear: c.birthYear ? String(c.birthYear) : "" })}
              />
            ))}
          </RowList>
        )}
      </BentoTile>
      <CompanionSheet
        draft={draft}
        onClose={() => setDraft(null)}
        onRemove={() => {
          const c = user.companions.find((x) => x.id === draft?.id);
          if (c) setRemoving(c);
        }}
      />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={onRemove}
        loading={remove.pending}
        destructive
        title={`Remove ${removing?.name ?? "this companion"}?`}
        body="They're also taken off any trip they were added to."
        confirmLabel="Remove"
      />
    </>
  );
}

function CompanionSheet({ draft, onClose, onRemove }: { draft: CompanionDraft | null; onClose: () => void; onRemove: () => void }) {
  return (
    <Sheet open={!!draft} onClose={onClose} title={draft?.id ? "Edit companion" : "Add companion"} size="sm">
      {draft && <CompanionForm key={draft.id ?? "new"} initial={draft} onDone={onClose} onRemove={onRemove} />}
    </Sheet>
  );
}

function CompanionForm({ initial, onDone, onRemove }: { initial: CompanionDraft; onDone: () => void; onRemove: () => void }) {
  const [d, setD] = useState(initial);
  const [error, setError] = useState<string>();
  const add = useAction(usersService.addCompanion);
  const update = useAction(usersService.updateCompanion);
  const thisYear = Number(useToday().slice(0, 4));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!d.name.trim()) {
      setError("Enter their name.");
      document.getElementById("comp-name")?.focus();
      return;
    }
    const year = d.birthYear ? Number(d.birthYear) : undefined;
    if (year !== undefined && (!Number.isInteger(year) || year < thisYear - 110 || year > thisYear)) {
      setError(`Enter a year between ${thisYear - 110} and ${thisYear}.`);
      document.getElementById("comp-year")?.focus();
      return;
    }
    const input = { name: d.name.trim(), relation: d.relation, birthYear: year };
    const ok = d.id ? await update.run(d.id, input) : await add.run(input);
    if (ok) {
      toast.success(d.id ? "Companion updated." : `${input.name} added.`);
      onDone();
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Input id="comp-name" label="Name" autoComplete="off" value={d.name} error={error?.startsWith("Enter their") ? error : undefined} onChange={(e) => setD({ ...d, name: e.target.value })} />
      <div>
        <Label htmlFor="comp-rel">Relation</Label>
        <select id="comp-rel" value={d.relation} onChange={(e) => setD({ ...d, relation: e.target.value as Companion["relation"] })} className={selectClass}>
          {RELATIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>
      <Input
        id="comp-year"
        label="Birth year"
        optional
        inputMode="numeric"
        maxLength={4}
        helper="Helps us suggest activities for kids."
        value={d.birthYear}
        error={error?.startsWith("Enter a year") ? error : undefined}
        onChange={(e) => setD({ ...d, birthYear: e.target.value.replace(/\D/g, "") })}
      />
      {(add.error || update.error) && <Banner tone="danger" role="alert">{add.error ?? update.error}</Banner>}
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
        {d.id ? (
          <Button type="button" variant="ghost-destructive" icon={<Trash2 aria-hidden className="size-[18px]" strokeWidth={1.5} />} onClick={onRemove}>
            Remove
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" loading={add.pending || update.pending}>{d.id ? "Save companion" : "Add companion"}</Button>
      </div>
    </form>
  );
}

// ---- Plan & billing ----

/** Demo invoices: one per month of membership, newest first. */
function demoInvoices(user: User, today: string) {
  if (user.plan === "free") return [];
  const plan = PLANS.find((p) => p.id === user.plan)!;
  const [y, m] = today.split("-").map(Number);
  return [0, 1, 2].map((back) => {
    const d = new Date(Date.UTC(y, m - 1 - back, 1));
    const iso = d.toISOString().slice(0, 10);
    return { id: `INV-${iso.slice(0, 7).replace("-", "")}`, date: iso, amount: plan.price, label: `${plan.name} membership` };
  });
}

function Billing({ user }: { user: User }) {
  const branded = useBranded();
  const today = useToday();
  const [confirm, setConfirm] = useState(false);
  const cancel = useAction(plansService.cancel);
  const plan = PLANS.find((p) => p.id === user.plan)!;
  const invoices = demoInvoices(user, today);
  const paid = user.plan !== "free";

  const onCancel = async () => {
    if (await cancel.run()) {
      setConfirm(false);
      toast.success("Your membership is canceled. You're on the Free plan.");
    }
  };

  return (
    <div className="space-y-4">
      <BentoTile wash="olive">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-ink-3">Current plan</p>
            <p className="mt-0.5 font-display text-3xl">{plan.name}</p>
            <p className="mt-1 text-base text-ink-2">{plan.tagline}</p>
          </div>
          <Stamp>{paid ? formatPrice(plan.price, "month") : "Free"}</Stamp>
        </div>
        <ul className="mt-4 space-y-1.5 text-sm text-ink-2">
          {plan.features.map((f) => (
            <li key={f} className="flex gap-2">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-olive-600" strokeWidth={1.5} />
              {branded(f)}
            </li>
          ))}
        </ul>
        <ButtonLink href="/plans" variant={paid ? "secondary" : "primary"} className="mt-5">
          {paid ? "Change plan" : "See plans"}
        </ButtonLink>
      </BentoTile>

      <BentoTile>
        <TileHeader title="Invoices" />
        {invoices.length === 0 ? (
          <EmptyState compact illustration={null} title="No invoices yet." body="Invoices for a paid plan show up here." />
        ) : (
          <RowList className="-mx-1">
            {invoices.map((inv) => (
              <ListRow
                key={inv.id}
                icon={<FileText strokeWidth={1.5} />}
                title={inv.label}
                subtitle={formatDate(inv.date)}
                trailing={
                  <span className="text-right">
                    <span className="block text-base text-ink tabular">{formatPrice(inv.amount)}</span>
                    <span className="block font-mono text-xs text-ink-3">{inv.id}</span>
                  </span>
                }
              />
            ))}
          </RowList>
        )}
        {paid && <p className="mt-3 text-xs text-ink-3">Demo invoices. No card was charged.</p>}
      </BentoTile>

      {paid && (
        <Button variant="ghost-destructive" onClick={() => setConfirm(true)}>
          Cancel membership
        </Button>
      )}
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={onCancel}
        loading={cancel.pending}
        destructive
        title="Cancel your membership?"
        body={cancel.error ?? "You'll move to the Free plan. Your trips and documents stay. Trips our team is working on keep their advisor until they're done."}
        confirmLabel="Cancel membership"
      />
    </div>
  );
}

// ---- Loyalty programs ----

function Loyalty({ user }: { user: User }) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<LoyaltyProgram | null>(null);
  const remove = useAction(usersService.removeLoyalty);

  const onRemove = async () => {
    if (removing && (await remove.run(removing.id))) {
      toast.success(`${removing.program} removed.`);
      setRemoving(null);
    }
  };

  return (
    <>
      <BentoTile>
        <TileHeader
          title="Your programs"
          action={
            <Button size="sm" variant="secondary" icon={<Plus aria-hidden className="size-4" strokeWidth={1.75} />} onClick={() => setAdding(true)}>
              Add program
            </Button>
          }
        />
        <p className="-mt-2 mb-3 text-sm text-ink-3">Your advisor adds these numbers when they book for you.</p>
        {user.loyalty.length === 0 ? (
          <EmptyState compact illustration={null} title="No programs yet." body="Add your airline and hotel numbers so you earn points on every booking." />
        ) : (
          <RowList className="-mx-1">
            {user.loyalty.map((l) => (
              <ListRow
                key={l.id}
                icon={l.kind === "airline" ? <Plane strokeWidth={1.5} /> : <Hotel strokeWidth={1.5} />}
                title={l.program}
                subtitle={<span className="font-mono text-ink-2">{l.number}</span>}
                trailing={
                  <IconButton label={`Remove ${l.program}`} onClick={() => setRemoving(l)}>
                    <Trash2 className="size-[18px]" strokeWidth={1.5} />
                  </IconButton>
                }
              />
            ))}
          </RowList>
        )}
      </BentoTile>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add a loyalty program" size="sm">
        {adding && <LoyaltyForm onDone={() => setAdding(false)} />}
      </Sheet>
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={onRemove}
        loading={remove.pending}
        destructive
        title={`Remove ${removing?.program ?? "this program"}?`}
        body="Bookings already made keep the number."
        confirmLabel="Remove"
      />
    </>
  );
}

function LoyaltyForm({ onDone }: { onDone: () => void }) {
  const [kind, setKind] = useState<LoyaltyProgram["kind"]>("airline");
  const [program, setProgram] = useState("");
  const [number, setNumber] = useState("");
  const [errors, setErrors] = useState<{ program?: string; number?: string }>({});
  const add = useAction(usersService.addLoyalty);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = {
      program: program.trim() ? undefined : "Enter the program name.",
      number: number.trim().length >= 4 ? undefined : "Enter your member number.",
    };
    setErrors(next);
    if (next.program) return document.getElementById("loy-program")?.focus();
    if (next.number) return document.getElementById("loy-number")?.focus();
    if (await add.run({ kind, program: program.trim(), number: number.trim().toUpperCase() })) {
      toast.success(`${program.trim()} added.`);
      onDone();
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <SegmentedControl label="Type" value={kind} onChange={setKind} options={[{ value: "airline", label: "Airline" }, { value: "hotel", label: "Hotel" }]} />
      <Input id="loy-program" label="Program" placeholder={kind === "airline" ? "American AAdvantage" : "Marriott Bonvoy"} value={program} error={errors.program} onChange={(e) => setProgram(e.target.value)} />
      <Input id="loy-number" label="Member number" autoComplete="off" className="[&_input]:font-mono" value={number} error={errors.number} onChange={(e) => setNumber(e.target.value)} />
      {add.error && <Banner tone="danger" role="alert">{add.error}</Banner>}
      <Button type="submit" block loading={add.pending}>Add program</Button>
    </form>
  );
}

// ---- Preferences (saved as you change them) ----

const DEFAULT_SETTINGS: UserSettings = { pace: "balanced", units: "imperial", notify: { trips: true, alerts: true, account: true } };

function Preferences({ user }: { user: User }) {
  const [interests, setInterests] = useState<Interest[]>(user.interests);
  const [s, setS] = useState<UserSettings>(user.settings ?? DEFAULT_SETTINGS);
  const save = useAction(usersService.update);

  const persist = async (patch: Partial<User>) => {
    if (await save.run(patch)) toast.success("Preferences saved.", { id: "prefs" });
    else toast.error("We couldn't save that. Try again.", { id: "prefs" });
  };
  const setSettings = (next: UserSettings) => {
    setS(next);
    persist({ settings: next });
  };
  const toggleInterest = (i: Interest) => {
    const next = interests.includes(i) ? interests.filter((x) => x !== i) : [...interests, i];
    setInterests(next);
    persist({ interests: next });
  };

  return (
    <div className="space-y-4">
      <BentoTile>
        <TileHeader title="Interests" />
        <p className="-mt-2 mb-4 text-sm text-ink-3">We show these first when you swipe activities.</p>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <Chip key={i.value} selected={interests.includes(i.value)} onClick={() => toggleInterest(i.value)}>
              {i.label}
            </Chip>
          ))}
        </div>
      </BentoTile>
      <BentoTile className="space-y-5">
        <div>
          <p className="mb-2 text-sm font-medium text-ink">Usual pace</p>
          <PaceSlider label="Usual pace" value={s.pace} onChange={(pace) => setSettings({ ...s, pace })} />
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-ink">Units</p>
          <SegmentedControl
            label="Units"
            value={s.units}
            onChange={(units) => setSettings({ ...s, units })}
            options={[{ value: "imperial", label: "°F · miles" }, { value: "metric", label: "°C · km" }]}
          />
        </div>
      </BentoTile>
      <BentoTile>
        <TileHeader title="Notifications" />
        <div className="divide-y divide-line">
          <Switch label="Trips" description="Check-in, reminders, proposals and confirmations" checked={s.notify.trips} onChange={(v) => setSettings({ ...s, notify: { ...s.notify, trips: v } })} />
          <Switch label="Alerts" description="Weather, advisories and expiring documents" checked={s.notify.alerts} onChange={(v) => setSettings({ ...s, notify: { ...s.notify, alerts: v } })} />
          <Switch label="Account" description="Your plan, billing and sign-ins" checked={s.notify.account} onChange={(v) => setSettings({ ...s, notify: { ...s.notify, account: v } })} />
        </div>
      </BentoTile>
      <BentoTile>
        <TileHeader title="App brand" />
        <p className="-mt-2 mb-4 text-sm text-ink-3">Preview the app under another name and palette. Only the look changes: your trips, documents and settings stay the same.</p>
        <BrandPicker />
      </BentoTile>
    </div>
  );
}

// ---- Security ----

function Security() {
  const demo = useWorld((s) => s.demo);
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof f, string>>>({});
  const [confirmOut, setConfirmOut] = useState(false);
  const change = useAction(async (current: string, next: string) => {
    await authService.changePassword(current, next);
    return true;
  });
  const signOutOthers = useAction(async () => {
    await authService.signOutOtherDevices();
    return true;
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!f.current) next.current = "Enter your current password.";
    if (f.next.length < 8) next.next = "Use at least 8 characters.";
    else if (f.next === f.current) next.next = "Choose a password you haven't used here.";
    if (f.confirm !== f.next) next.confirm = "The passwords don't match.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) return document.getElementById(`sec-${first}`)?.focus();
    if (await change.run(f.current, f.next)) {
      toast.success("Password changed.");
      setF({ current: "", next: "", confirm: "" });
    }
  };

  const onSignOutOthers = async () => {
    if (await signOutOthers.run()) {
      setConfirmOut(false);
      toast.success("Signed out of your other devices.");
    }
  };

  return (
    <div className="space-y-4">
      <BentoTile>
        <TileHeader title="Change password" />
        <form onSubmit={submit} noValidate className="space-y-4">
          <Input id="sec-current" label="Current password" type="password" autoComplete="current-password" value={f.current} error={errors.current ?? change.error} onChange={(e) => setF({ ...f, current: e.target.value })} />
          <Input id="sec-next" label="New password" type="password" autoComplete="new-password" helper="At least 8 characters." value={f.next} error={errors.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
          <Input id="sec-confirm" label="Confirm new password" type="password" autoComplete="new-password" value={f.confirm} error={errors.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
          <Button type="submit" loading={change.pending}>Change password</Button>
        </form>
      </BentoTile>
      <BentoTile>
        <TileHeader title="Devices" />
        <p className="mb-4 text-base text-ink-2">{demo ? "Signed in on this device and 1 other." : "Lost a device or used a shared one? Close your account there."}</p>
        <Button variant="secondary" onClick={() => setConfirmOut(true)}>Sign out of other devices</Button>
      </BentoTile>
      <ConfirmDialog
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        onConfirm={onSignOutOthers}
        loading={signOutOthers.pending}
        title="Sign out of other devices?"
        body={signOutOthers.error ?? "You stay signed in here. Everywhere else, you'll need to sign in again."}
        confirmLabel="Sign out"
      />
    </div>
  );
}

// ---- Help & support ----

const FAQ = [
  { q: "Does Rovai book for me?", a: "On the Free plan you book on partner sites like Google Flights and Expedia. With a membership, our team plans, quotes and books, and you approve everything first." },
  { q: "Who can see my documents?", a: "Only you. Members can share a document with their advisor for a booking, and you can stop sharing any time." },
  { q: "Are travel advisories official?", a: "They come from the U.S. Department of State. They're informational, so check official sources before you travel." },
  { q: "Can I change a trip after I save it?", a: "Yes. Edit dates or travelers from the trip's ⋯ menu, and change the itinerary any time before you go." },
];

function Help() {
  const branded = useBranded();
  return (
    <div className="space-y-4">
      <BentoTile>
        <TileHeader title="Questions travelers ask" />
        <div className="divide-y divide-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-base font-medium text-ink [&::-webkit-details-marker]:hidden">
                {branded(f.q)}
                <Plus aria-hidden className="size-4 shrink-0 text-ink-3 transition-transform duration-fast group-open:rotate-45" strokeWidth={1.75} />
              </summary>
              <p className="swap-in max-w-[60ch] pb-3 text-base text-ink-2">{branded(f.a)}</p>
            </details>
          ))}
        </div>
      </BentoTile>
      <BentoTile className="py-2!">
        <RowList>
          <ListRow href={`mailto:${SUPPORT_EMAIL}`} external icon={<Mail strokeWidth={1.5} />} title="Email us" subtitle={`${SUPPORT_EMAIL} · We reply within one business day`} />
          <ListRow href="/legal/terms" icon={<ScrollText strokeWidth={1.5} />} title="Terms of Service" />
          <ListRow href="/legal/privacy" icon={<LifeBuoy strokeWidth={1.5} />} title="Privacy Policy" />
        </RowList>
      </BentoTile>
    </div>
  );
}
