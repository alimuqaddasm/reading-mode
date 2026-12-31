/* Reading Mode, offline trial: keeps the page itself (never lessons, notes or keys) so it opens with no internet.
   Works only inside trial/. VERSION is written by stamp.py from the files' own content. */
const VERSION = '5ade4c545115';
const FILES = ["./", "app.js", "badge.js", "fonts.css", "fonts/Amiri-400-arabic.woff2", "fonts/Amiri-400-latin-ext.woff2", "fonts/Amiri-400-latin.woff2", "fonts/Amiri-700-arabic.woff2", "fonts/Amiri-700-latin-ext.woff2", "fonts/Amiri-700-latin.woff2", "fonts/Geist-400-latin-ext.woff2", "fonts/Geist-400-latin.woff2", "fonts/Gulzar-400-arabic.woff2", "fonts/Gulzar-400-latin-ext.woff2", "fonts/Gulzar-400-latin.woff2", "fonts/NotoNastaliqUrdu-400-arabic.woff2", "fonts/NotoNastaliqUrdu-400-latin-ext.woff2", "fonts/NotoNastaliqUrdu-400-latin.woff2", "fonts/Vazirmatn-400-arabic.woff2", "fonts/Vazirmatn-400-latin-ext.woff2", "fonts/Vazirmatn-400-latin.woff2", "icons/192.png", "icons/512-full.png", "icons/512.png", "manifest.webmanifest", "offline.css", "offline.js", "style.css"];
const NAME = 'rmt-page-' + VERSION;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME); await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('rmt-page-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME);
    return await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
