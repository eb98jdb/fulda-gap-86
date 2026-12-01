// Fulda Gap '86 offline cache. The game is one self-contained page, so caching it
// and its icons is all that is needed to play with no network at all.
const CACHE = 'fulda-gap-86-__BUILD__';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
// recorded radio voices (voices version only): fetched in the background after install, so the game opens at once
const VOICE = [__VOICE__];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
  caches.open(CACHE).then(c => Promise.all(VOICE.map(v => c.add(v).catch(() => { })))).catch(() => { });
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fulda-gap-86-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  // the page itself: try the server first (picks up new builds), fall back to the cached copy offline
  if (r.mode === 'navigate') {
    e.respondWith(Promise.race([fetch(r), new Promise((_, no) => setTimeout(no, 3000))])
      .then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok && r.url.includes('/voice/')) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })));
});
