import type { AppNotification, NotificationKind } from "@/lib/types";

// Notification catalog (PROTOTYPE_SPEC §7-J). Copy follows BRAND §10: specific, no exclamation marks.
type Seed = { kind: NotificationKind; title: string; body: string; link: string; minutesAgo: number; read?: boolean };

export function makeNotifications(userId: string, now: Date, seeds: Seed[]): AppNotification[] {
  return seeds.map((s, i) => ({
    id: `n-${userId}-${s.kind}-${i}`,
    userId,
    kind: s.kind,
    title: s.title,
    body: s.body,
    link: s.link,
    read: s.read ?? false,
    at: new Date(now.getTime() - s.minutesAgo * 60_000).toISOString(),
  }));
}

export const N = {
  welcome: (link = "/profile"): Seed => ({ kind: "account", title: "Welcome to Stelaris", body: "Your trips, bookings and documents now live in one place.", link, minutesAgo: 60 * 24 * 30, read: true }),
  tripReminder: (city: string, days: number, link: string, minutesAgo = 60 * 5): Seed => ({ kind: "trip_reminder", title: `Your ${city} trip starts in ${days} days`, body: "Your itinerary and documents are ready in the trip hub.", link, minutesAgo }),
  weather: (city: string, when: string, link: string, minutesAgo = 60 * 30): Seed => ({ kind: "weather", title: `Rain expected ${when} in ${city}`, body: "Your outdoor plans that day might be better in the morning.", link, minutesAgo }),
  docExpiry: (doc: string, when: string, link: string, minutesAgo = 60 * 50): Seed => ({ kind: "doc_expiry", title: `Your ${doc} expires ${when}`, body: "Some countries require 6 months of validity after you leave.", link, minutesAgo }),
  checkin: (code: string, city: string, link: string, minutesAgo = 20): Seed => ({ kind: "checkin", title: `Check-in is open for ${code} to ${city}`, body: "Your boarding pass is in your Wallet.", link, minutesAgo }),
  advisory: (country: string, level: number, link: string, minutesAgo = 15): Seed => ({ kind: "advisory", title: `${country} advisory changed to Level ${level}`, body: "Informational. Read the State Department notice before you travel.", link, minutesAgo }),
  proposal: (advisor: string, city: string, link: string, minutesAgo = 120): Seed => ({ kind: "proposal", title: `${advisor} sent your ${city} proposal`, body: "Review each option and approve or request changes.", link, minutesAgo }),
  bookingConfirmed: (what: string, city: string, link: string, minutesAgo = 1): Seed => ({ kind: "booking_confirmed", title: `Your ${what} in ${city} is confirmed`, body: "We added the confirmations to your Wallet.", link, minutesAgo }),
  message: (from: string, link: string, minutesAgo = 90): Seed => ({ kind: "message", title: `New message from ${from}`, body: "Open the conversation to reply.", link, minutesAgo }),
};
