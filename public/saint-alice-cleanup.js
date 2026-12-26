(() => {
  try {
    const host = window.location.hostname;
    const isDevOrPreview =
      host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app');
    if (!isDevOrPreview) return;
    if ('caches' in window) {
      window.caches
        .keys()
        .then(keys => Promise.all(keys.map(k => window.caches.delete(k))))
        .catch(() => {});
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then(regs => Promise.all(regs.map(r => r.unregister())))
        .catch(() => {});
    }
  } catch {}
})();
