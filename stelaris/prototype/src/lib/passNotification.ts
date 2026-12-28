// The boarding pass as a phone notification on flight day. What the web allows: a notification that waits for the
// traveler (requireInteraction) and opens the gate view. What it doesn't: pinning. The traveler can swipe it away,
// and iPhone only shows notifications from a web app added to the Home Screen.
import type { WalletDoc } from "./types";

export type PassNotice = "ready" | "shown" | "denied" | "unsupported";

const supported = () =>
  typeof window !== "undefined" && window.isSecureContext && "serviceWorker" in navigator && "Notification" in window && "showNotification" in (window.ServiceWorkerRegistration?.prototype ?? {});

const tagOf = (docId: string) => `boarding-pass-${docId}`;

/** What can be offered now. Asks for nothing. */
export async function passNoticeState(docId: string): Promise<PassNotice> {
  if (!supported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration("/");
  const open = (await reg?.getNotifications({ tag: tagOf(docId) })) ?? [];
  return open.length > 0 ? "shown" : "ready";
}

/** Text for the lock screen: flight, times, gate and seat. Never the confirmation number or the passenger's name. */
export function passNoticeText(doc: Pick<WalletDoc, "meta">): { title: string; body: string } {
  const m = doc.meta ?? {};
  const parts = [m.Boarding && `Boarding ${m.Boarding}`, m.Gate && `Gate ${m.Gate}`, m.Seat && `Seat ${m.Seat}`].filter(Boolean);
  return { title: `Boarding pass${m.Flight ? ` · ${m.Flight}` : ""}${m.To ? ` to ${m.To}` : ""}`, body: [...parts, "Tap to show it at the gate."].join(" · ") };
}

/** Call it from a tap: browsers only ask for permission then. Throws if the browser couldn't show it. */
export async function showPassNotice(doc: Pick<WalletDoc, "id" | "meta">): Promise<PassNotice> {
  if (!supported()) return "unsupported";
  if ((await Notification.requestPermission()) !== "granted") return Notification.permission === "denied" ? "denied" : "ready";
  await navigator.serviceWorker.register("/sw.js");
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), 8000))]);
  const { title, body } = passNoticeText(doc);
  await reg.showNotification(title, { body, tag: tagOf(doc.id), requireInteraction: true, data: { url: `/wallet/${doc.id}?gate=1` } });
  return "shown";
}
