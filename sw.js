const C = "comeback-v18", OCR = "comeback-ocr-1"; /* чтение этикеток большое: лежит отдельно и не скачивается заново с каждым обновлением */
const FILES = ["./", "index.html", "styles.css", "data.js", "how.js", "exlib.js", "core.js", "ui.js", "screens.js", "app.js", "label.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "fonts/geologica-cyrillic.woff2", "fonts/geologica-latin.woff2", "fonts/onest-cyrillic.woff2", "fonts/onest-latin.woff2", "img/st1.jpg", "img/st2.jpg", "img/st3.jpg", "img/st4.jpg", "img/st5.jpg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("comeback-") && k !== C && k !== OCR).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  const keep = (n, r) => { if (r.ok) { const cp = r.clone(); caches.open(n).then(c => c.put(e.request, cp)).catch(() => {}); } return r; };
  if (u.pathname.includes("/ocr/")) { e.respondWith(caches.match(e.request).then(m => m || fetch(e.request).then(r => keep(OCR, r)))); return; }
  e.respondWith(fetch(e.request).then(r => keep(C, r)).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
