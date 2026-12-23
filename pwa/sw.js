// Fulda Gap '86 offline cache. The game is one self-contained page, so caching it
// and its icons is all that is needed to play with no network at all.
const CACHE = 'fulda-gap-86-__BUILD__';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
// Recorded radio voices (voices version only) live in a cache of their own that survives new builds. Each pack's
// address carries a fingerprint (?v=), so a new build only downloads the packs whose recordings changed.
// The shared packs are fetched in the background after install; each mission's pack is kept the first time it is
// used, and the game fetches the next mission's pack ahead (frame-rate review, 1 Dec: no more 44 MB per update).
const VCACHE = 'fulda-gap-86-voice';
const VOICE = [__VOICE__];
const VOICE_ALL = [__VOICEALL__];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
  caches.open(VCACHE).then(c => Promise.all(VOICE.map(v => c.match(v).then(hit => hit || c.add(v)).catch(() => { })))).catch(() => { });
});
self.addEventListener('activate', e => {
  const keep = new Set(VOICE_ALL.map(v => new URL(v, self.registration.scope).href));
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fulda-gap-86-') && k !== CACHE && k !== VCACHE).map(k => caches.delete(k))))
    .then(() => caches.open(VCACHE)).then(c => c.keys().then(rs => Promise.all(rs.filter(r => !keep.has(r.url)).map(r => c.delete(r)))))   // packs from older recordings
    .catch(() => { }).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  // the page itself: try the server first (picks up new builds), fall back to the cached copy offline. Only the game's
  // own page: the other pages beside it (/joeyapples78/, /soundcheck.html) go straight to the server, so they are never
  // saved as the offline game, and an 11 MB page is not cut off by the 3 s wait (22 Dec)
  const sc = new URL(self.registration.scope).pathname, pth = new URL(r.url).pathname;
  if (r.mode === 'navigate' && pth !== sc && pth !== sc + 'index.html') return;
  if (r.mode === 'navigate') {
    e.respondWith(Promise.race([fetch(r), new Promise((_, no) => setTimeout(no, 3000))])
      .then(res => {
        if (res.type === 'opaqueredirect') return res;   // the browser follows it
        // an error page from the server (a 502 while it restarts) must never become the offline game: play the saved copy instead
        if (!res.ok) return caches.match('./index.html').then(hit => hit || res);
        const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return res;
      })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // voice packs: the exact fingerprinted copy from the voice cache, or fetch it once and keep it
  if (r.url.includes('/voice/')) {
    e.respondWith(caches.open(VCACHE).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r)));
});
