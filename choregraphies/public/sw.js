// Service worker minimal : rend le site installable (condition du menu Partager Android)
// et garde l'interface dispo hors ligne. L'API n'est jamais mise en cache.
const CACHE = 'choreo-v4';
const SHELL = ['/', '/index.html', '/app.js', '/style.css', '/share.html', '/manifest.webmanifest', '/icons/icon-192.png', '/fonts/bodoni-moda.woff2', '/fonts/bodoni-moda-italic.woff2', '/fonts/jost.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: u.pathname === '/share.html' })));
});

// ——— Notifications push ———
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Nos idées de danses', {
    body: d.body || '', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png',
    tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find((c) => new URL(c.url).origin === self.location.origin);
    if (w) {
      // On recharge la fenêtre existante directement sur l'idée (plus fiable qu'un message)
      try { if ('navigate' in w) { const n = await w.navigate(url); await (n || w).focus(); return; } } catch {}
      try { await w.focus(); w.postMessage({ type: 'open', url }); return; } catch {}
    }
    await clients.openWindow(url);
  })());
});
