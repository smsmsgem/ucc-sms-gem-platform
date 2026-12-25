'use client';

import { useEffect } from 'react';

export default function InstallWorker() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Immediately clear any legacy static caches that could hold stale /_next/ chunks.
    if ('caches' in window) {
      void window.caches
        .keys()
        .then(keys =>
          Promise.all(
            keys
              .filter(key => key.startsWith('saint-alice-static-v1') || key.startsWith('saint-alice-static-v2'))
              .map(key => window.caches.delete(key)),
          ),
        )
        .catch(() => undefined);
    }

    if ('serviceWorker' in navigator && window.isSecureContext) {
      void navigator.serviceWorker
        .register('/saint-alice-sw.js', { updateViaCache: 'none' })
        .then(reg => reg.update().catch(() => undefined))
        .catch(() => undefined);
    }
  }, []);
  return null;
}
