// Formatting helpers. Voice per BRAND §10: "May 20 – 27, 2027", "10:45 AM", "$59.99/mo".
// All calendar dates are "YYYY-MM-DD" strings treated as UTC so SSR and browser agree.

const DAY_MS = 86_400_000;

export function parseDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today in the browser's own calendar, as "YYYY-MM-DD". Call only after mount. */
export function localToday(): string {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  return toISODate(new Date(parseDate(iso).getTime() + days * DAY_MS));
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((parseDate(toIso).getTime() - parseDate(fromIso).getTime()) / DAY_MS);
}

export function nightsBetween(start: string, end: string): number {
  return Math.max(0, daysBetween(start, end));
}

export function eachDay(start: string, end: string): string[] {
  const n = daysBetween(start, end);
  return Array.from({ length: Math.max(0, n) + 1 }, (_, i) => addDays(start, i));
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts });

const monthDay = fmt({ month: "short", day: "numeric" });
const monthDayYear = fmt({ month: "short", day: "numeric", year: "numeric" });
const weekdayMonthDay = fmt({ weekday: "short", month: "short", day: "numeric" });
const monthYear = fmt({ month: "short", year: "numeric" });
const monthShort = fmt({ month: "short" });

/** "May 20" */
export const formatDay = (iso: string) => monthDay.format(parseDate(iso));
/** "May 20, 2027" */
export const formatDate = (iso: string) => monthDayYear.format(parseDate(iso));
/** "Thu, May 20" */
export const formatWeekday = (iso: string) => weekdayMonthDay.format(parseDate(iso));
/** "Feb 2027" */
export const formatMonthYear = (iso: string) => monthYear.format(parseDate(iso));

/** "May 20 – 27, 2027" · "May 28 – Jun 3, 2027" · "Dec 28, 2026 – Jan 4, 2027" */
export function formatRange(start: string, end: string): string {
  const a = parseDate(start);
  const b = parseDate(end);
  const sameYear = a.getUTCFullYear() === b.getUTCFullYear();
  const sameMonth = sameYear && a.getUTCMonth() === b.getUTCMonth();
  if (sameMonth) return `${monthShort.format(a)} ${a.getUTCDate()} – ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
  if (sameYear) return `${monthDay.format(a)} – ${monthDay.format(b)}, ${b.getUTCFullYear()}`;
  return `${monthDayYear.format(a)} – ${monthDayYear.format(b)}`;
}

/** "MAY 20" for day chips and stamps */
export const formatStampDay = (iso: string) => formatDay(iso).toUpperCase();

/** "10:45 AM" from "10:45" */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function hhmmOf(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "$59.99/mo" inside the app (BRAND §10) */
export function formatPrice(amount: number, unit?: "total" | "night" | "day" | "month"): string {
  const value = Number.isInteger(amount) ? `$${amount.toLocaleString("en-US")}` : `$${amount.toFixed(2)}`;
  const suffix = { total: "", night: " / night", day: " / day", month: "/mo" } as const;
  return unit ? value + suffix[unit] : value;
}

/** "2h ago", "3d ago", "Just now", relative to a reference "now" timestamp */
export function formatRelative(at: string, nowIso: string): string {
  const diff = Math.max(0, new Date(nowIso).getTime() - new Date(at).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return formatDay(at.slice(0, 10));
}

export function pluralize(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Mask all but the last 4 characters: "•••• 4821" */
export function maskNumber(value: string): string {
  const clean = value.replace(/\s+/g, "");
  return clean.length <= 4 ? clean : `•••• ${clean.slice(-4)}`;
}
