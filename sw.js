// Naikkan nombor versi setiap kali fail aplikasi berubah.
const V = 'ez-pbd-v20';
const FAIL = ['./', 'app.css', 'manifest.webmanifest', 'js/app.js', 'js/bahasa.js', 'js/agih.js', 'js/cetak.js', 'js/store.js', 'js/drive.js', 'js/dskp.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FAIL.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ez-pbd-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Rangkaian dahulu supaya kemas kini terus sampai; cache apabila tiada internet.
  e.respondWith(fetch(new Request(e.request, { cache: 'no-cache' })).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(e.request, c))); }
    return r;
  }).catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
