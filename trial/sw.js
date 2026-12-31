/* Reading Mode, offline trial: keeps the page itself (never lessons, notes or keys) so it opens with no internet.
   Works only inside trial/. VERSION and FILES (each file with its fingerprint) are written by stamp.py. A new version is
   taken in only when every file arrived and matches; until then the old one keeps working. */
const VERSION = 'b2b5bf770415';
const FILES = {"app.js": "e1f89785659fee55", "badge.js": "1830f72afac73727", "fonts.css": "ba3e1f82c72cc9bc", "fonts/Amiri-400-arabic.woff2": "9abf8a10b4a2f27b", "fonts/Amiri-400-latin-ext.woff2": "199be132b6fbb2fe", "fonts/Amiri-400-latin.woff2": "d600850a2b0f3d86", "fonts/Amiri-700-arabic.woff2": "c775d9f8c3a7cf0d", "fonts/Amiri-700-latin-ext.woff2": "caca5182eb853679", "fonts/Amiri-700-latin.woff2": "f53eb332acb23ec7", "fonts/Geist-400-latin-ext.woff2": "824f485b5d26e2f2", "fonts/Geist-400-latin.woff2": "19f9c92546aa300c", "fonts/Gulzar-400-arabic.woff2": "92dc772098b0f1fd", "fonts/Gulzar-400-latin-ext.woff2": "58b0fb46bc95054e", "fonts/Gulzar-400-latin.woff2": "09850fef2bd26d16", "fonts/NotoNastaliqUrdu-400-arabic.woff2": "609856a4affa1748", "fonts/NotoNastaliqUrdu-400-latin-ext.woff2": "9b3df13c9b8fb70a", "fonts/NotoNastaliqUrdu-400-latin.woff2": "8860316c5372a2f2", "fonts/Vazirmatn-400-arabic.woff2": "84a382e46c30fb4f", "fonts/Vazirmatn-400-latin-ext.woff2": "21529facfd236f6b", "fonts/Vazirmatn-400-latin.woff2": "d29c041cd4294af8", "icons/192.png": "b19802c6b507b3fd", "icons/512-full.png": "3cc9c8a6b8f5d2d3", "icons/512.png": "a62cd54b63211e74", "index.html": "ac260833c287f0ec", "manifest.webmanifest": "ce293f42f8f7148d", "offline.css": "f525821c5f64047e", "offline.js": "18c502a0025216dc", "style.css": "780a3c039f5f1bcc"};
const NAME = 'rmt-page-' + VERSION;
const TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8', woff2: 'font/woff2', png: 'image/png', webmanifest: 'application/manifest+json' };
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  await Promise.all(Object.entries(FILES).map(async ([f, want]) => {
    const r = await fetch(f + '?v=' + VERSION, { cache: 'reload' }); if (!r.ok) throw new Error(f + ': ' + r.status);
    const b = await r.arrayBuffer(), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
    if (!h.startsWith(want)) throw new Error(f + ' is not the published version yet');
    await c.put(f === 'index.html' ? './' : f, new Response(b, { headers: { 'Content-Type': TYPE[f.split('.').pop()] || 'application/octet-stream' } }));
  }));
  await self.skipWaiting();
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
