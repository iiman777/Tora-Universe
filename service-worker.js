/* Private companion chat notifications. No message content is accepted or displayed. */
"use strict";

self.addEventListener("push", event => {
  event.waitUntil((async () => {
    let payload = {};
    try { payload = event.data ? event.data.json() : {}; } catch {}
    const title = "Новое сообщение";
    await self.registration.showNotification(title, {
      body: "У вас новое сообщение в личном чате.",
      tag: "tora-companion-message",
      renotify: true,
      icon: "./assets/tora-icon-192.png",
      badge: "./assets/tora-badge-96.png",
      data: { url: self.registration.scope + "#companionChannel" }
    });
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL("#companionChannel", self.registration.scope).href;
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target);
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});
