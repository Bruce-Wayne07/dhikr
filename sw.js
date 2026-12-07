const V = 'dhikr-v13';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'adhan.js', 'manifest.json',
  'quran.json', 'athkar.json', 'duas.json', 'cards.json', 'words.json',
  'hafs.ttf', 'amiri-quran.woff2', 'amiri.woff2', 'amiri-bold.woff2',
  'inter-400.woff2', 'inter-600.woff2', 'inter-ext-400.woff2', 'inter-ext-600.woff2',
  'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    const copy = res.clone(); caches.open(V).then(c => c.put(e.request, copy)); return res;
  })).catch(() => caches.match('index.html')));
});
