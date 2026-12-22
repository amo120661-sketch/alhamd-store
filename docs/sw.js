// Service Worker لمتجر الحمد: يستقبل إشعارات Web Push حتى لو كان التطبيق مغلقاً
const CACHE_NAME = 'alhamd-store-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = String(data.title || 'الحمد جملة وتجزئة').slice(0, 80);
  const scope = self.registration.scope;
  const options = {
    body: String(data.body || '').slice(0, 600),
    icon: data.icon || new URL('./icon-192.png', scope).href,
    badge: data.badge || new URL('./icon-192.png', scope).href,
    tag: data.tag || 'alhamd-broadcast',
    renotify: true,
    data: { url: data.url || './' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url || './',
    self.registration.scope
  ).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windows) {
        if ('focus' in client) {
          await client.focus();
          if ('navigate' in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })()
  );
});
