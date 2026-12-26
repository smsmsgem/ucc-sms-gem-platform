'use client';

import { useEffect } from 'react';

export default function InstallWorker() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const host = window.location.hostname;
    const isDevOrPreview =
      process.env.NODE_ENV !== 'production' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.run.app');

    // Immediately clear any legacy static caches that could hold stale /_next/ chunks.
    try {
      if ('caches' in window && window.caches) {
        void window.caches
          .keys()
          .then(keys =>
            Promise.all(
              keys
                .filter(key => isDevOrPreview || key !== 'saint-alice-static-v4')
                .map(key => window.caches.delete(key)),
            ),
          )
          .catch(() => undefined);
      }
    } catch {
      // Ignore storage access restrictions inside embedded iframes
    }

    try {
      if ('serviceWorker' in navigator && window.isSecureContext) {
        if (isDevOrPreview) {
          void navigator.serviceWorker
            .getRegistrations()
            .then(regs => Promise.all(regs.map(reg => reg.unregister())))
            .catch(() => undefined);
        } else {
          void navigator.serviceWorker
            .register('/saint-alice-sw.js', { updateViaCache: 'none' })
            .then(reg => reg.update().catch(() => undefined))
            .catch(() => undefined);
        }
      }
    } catch {
      // Ignore service worker restrictions inside embedded iframes
    }
  }, []);
  return null;
}
