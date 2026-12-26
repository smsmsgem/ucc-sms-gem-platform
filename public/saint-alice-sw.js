const cacheName = 'saint-alice-static-v4';
const offlinePage = '/saint-alice-offline.html';

function isDevOrPreviewOrigin() {
  const host = self.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app');
}

self.addEventListener('install', event => {
  event.waitUntil(
    (isDevOrPreviewOrigin()
      ? Promise.resolve()
      : caches
          .open(cacheName)
          .then(cache =>
            cache.addAll([
              offlinePage,
              '/saint-alice-reconnect.js',
              '/saint-alice-192.png',
              '/saint-alice-512.png',
            ]),
          )
    ).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => isDevOrPreviewOrigin() || key !== cacheName)
            .map(key => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  if (isDevOrPreviewOrigin()) return;
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Never intercept /_next/static/ or API/data routes so JS/CSS chunks are always fresh.
  if (url.pathname.startsWith('/_next/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(
        async () => (await caches.match(offlinePage)) ?? Response.error(),
      ),
    );
  } else if (url.pathname === '/saint-alice-reconnect.js') {
    event.respondWith(
      fetch(request).catch(() => caches.match(request)),
    );
  }
});
