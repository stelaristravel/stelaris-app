// Only for the boarding pass notification (lib/passNotification.ts). No caching: it never serves pages.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data?.url;
  if (typeof path !== "string" || !path.startsWith("/")) return;
  const url = new URL(path, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (!open) return self.clients.openWindow(url);
      try {
        await open.focus();
        await open.navigate(url);
      } catch {
        await self.clients.openWindow(url);
      }
    })(),
  );
});
