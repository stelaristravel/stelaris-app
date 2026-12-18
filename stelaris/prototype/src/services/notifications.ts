"use client";
// notifications service (mock). Push and email are out of scope (PROTOTYPE_SPEC §1).
import { request, sessionUserId, write } from "./core";

export const notificationsService = {
  list: () =>
    request((db) => {
      const uid = sessionUserId(db);
      return db.notifications.filter((n) => n.userId === uid).sort((a, b) => b.at.localeCompare(a.at));
    }),

  unreadCount: () =>
    request((db) => db.notifications.filter((n) => n.userId === db.sessionUserId && !n.read).length, { latency: 0 }),

  markRead: (id: string) =>
    request(() => write((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })), {
      latency: 0,
    }),

  markAllRead: () =>
    request((db) => {
      const uid = sessionUserId(db);
      return write((s) => ({ notifications: s.notifications.map((n) => (n.userId === uid ? { ...n, read: true } : n)) }));
    }),
};
