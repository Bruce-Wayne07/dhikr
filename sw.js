const V = 'dhikr-v19';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'adhan.js', 'manifest.json',
  'quran.json', 'athkar.json', 'duas.json', 'cards.json', 'words.json',
  'hafs.ttf', 'amiri-quran.woff2', 'amiri.woff2', 'amiri-bold.woff2',
  'inter-400.woff2', 'inter-600.woff2', 'inter-ext-400.woff2', 'inter-ext-600.woff2',
  'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Leave other sites alone (Qur'an audio, translation, notifications): iPhones cannot play audio
  // that a service worker has passed through, and those files should not fill the offline store.
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    const copy = res.clone(); caches.open(V).then(c => c.put(e.request, copy)); return res;
  })).catch(() => caches.match('index.html')));
});

// Notifications from the Dhikr notification service
self.addEventListener('push', e => {
  let m = { title: 'Dhikr', body: '', url: '#/' };
  try { m = Object.assign(m, e.data.json()); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.title, { body: m.body, icon: 'icon-192.png', badge: 'icon-192.png', tag: m.title, data: { url: m.url } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./' + ((e.notification.data && e.notification.data.url) || ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
