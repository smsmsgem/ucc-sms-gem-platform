let checking = false;

async function reconnect() {
  if (checking || !navigator.onLine) return;
  checking = true;
  try {
    const response = await fetch('/login?connection-check=' + Date.now(), {
      cache: 'no-store', credentials: 'same-origin',
    });
    if (!response.ok || !(await response.text()).includes('<html')) return;
    const target = location.pathname === '/saint-alice-offline.html' ? '/login' : location.pathname + location.search;
    location.replace(target);
  } catch {
    // Retry while this recovery page remains open.
  } finally {
    checking = false;
  }
}

window.addEventListener('online', reconnect);
window.setInterval(reconnect, 5000);
void reconnect();
