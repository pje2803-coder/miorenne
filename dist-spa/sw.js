/* BLUE ROSE Service Worker — push notifications */
const CACHE = "blue-rose-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      c.addAll(["/", "/index.html"]).catch(() => {})
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", () => self.clients.claim());

/* 푸시 알림 수신 */
self.addEventListener("push", (e) => {
  if (!e.data) return;
  let data = { title: "새 메시지", body: "남주에게서 메시지가 왔어요 💌", icon: "/favicon.ico" };
  try { data = { ...data, ...e.data.json() }; } catch { data.body = e.data.text(); }
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon,
      badge: "/favicon.ico",
      tag: "blue-rose-message",
      renotify: true,
    })
  );
});

/* 알림 클릭 시 앱 열기 */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clients) => {
      const c = clients.find((c) => c.url.includes(self.location.origin));
      if (c) return c.focus();
      return self.clients.openWindow("/chats");
    })
  );
});
