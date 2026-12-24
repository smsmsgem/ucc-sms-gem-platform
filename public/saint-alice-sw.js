const cacheName = 'saint-alice-static-v2';
const offlinePage = '/saint-alice-offline.html';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([
    offlinePage, '/saint-alice-reconnect.js', '/saint-alice-192.png', '/saint-alice-512.png',
  ])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('saint-alice-static-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () =>
      await caches.match(offlinePage) ?? Response.error()
    ));
  } else if (url.pathname === '/saint-alice-reconnect.js') {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
  } else if (url.pathname.startsWith('/_next/static/') &&
             ['script','style','font'].includes(request.destination)) {
    event.respondWith(caches.open(cacheName).then(async cache => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request,response.clone());
      return response;
    }));
  }
});
