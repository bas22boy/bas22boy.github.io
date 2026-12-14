/* global self, clients */
/**
 * Web Push in the service worker (#208). vite.config.ts loads this file into the generated
 * service worker (workbox `importScripts`). The server sends JSON: {title, body, url, tag}.
 */

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = typeof data.title === "string" && data.title ? data.title : "Homemeal";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body : "",
      tag: typeof data.tag === "string" ? data.tag : undefined,
      icon: "/icon-v3-192.png",
      badge: "/icon-v3-192.png",
      data: { url: typeof data.url === "string" ? data.url : "/" },
    }),
  );
});

/** Only a page of this app: a path such as /lijst, never another site. */
function pathOf(url) {
  try {
    const target = new URL(url, self.location.origin);
    if (target.origin !== self.location.origin) return "/";
    return target.pathname + target.search + target.hash;
  } catch {
    return "/";
  }
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = pathOf(event.notification.data && event.notification.data.url);
  event.waitUntil(
    (async () => {
      const open = await clients.matchAll({ type: "window", includeUncontrolled: true });
      const app = open.find((c) => new URL(c.url).origin === self.location.origin);
      if (app) {
        // The open app moves to the page itself (lib/webPush.ts, onPushTap): no reload
        await app.focus();
        app.postMessage({ type: "weekhap-open", url: path });
        return;
      }
      await clients.openWindow(path);
    })(),
  );
});
