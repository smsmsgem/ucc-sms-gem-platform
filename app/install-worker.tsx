'use client';

import { useEffect } from 'react';

export default function InstallWorker() {
  useEffect(() => {
    if ('serviceWorker' in navigator && window.isSecureContext) {
      void navigator.serviceWorker.register('/saint-alice-sw.js', { updateViaCache: 'none' }).catch(() => undefined);
    }
  },[]);
  return null;
}
