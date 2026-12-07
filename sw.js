/* =========================================================
   SERVICE WORKER
   Membuat website bisa diinstal sebagai aplikasi dan tetap
   terbuka saat sinyal lemah. Peta & pencarian tetap butuh internet.

   Setiap kali mengubah file CSS/JS, naikkan angka VERSION
   supaya HP mengambil versi terbaru.
   ========================================================= */
const VERSION = 'v1';
const CACHE = 'jejak-setir-' + VERSION;

const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tema.css', './css/layout.css', './css/komponen.css', './css/beranda.css',
  './css/catat.css', './css/riwayat.css', './css/badge.css',
  './js/config.js', './js/utils.js', './js/storage.js', './js/hitung.js', './js/tampilan.js',
  './js/editor.js', './js/detail.js', './js/pengaturan.js', './js/selebrasi.js', './js/app.js',
  './icons/icon-192.png', './icons/icon-512.png'
];

/* Library & font dari luar yang boleh disimpan */
const CDN_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('jejak-setir-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isCdn = CDN_HOSTS.includes(url.hostname);
  // Tile peta, rute (OSRM), dan pencarian (Nominatim) selalu langsung ke internet
  if (!sameOrigin && !isCdn) return;

  // File aplikasi: utamakan versi terbaru dari internet, pakai simpanan kalau offline
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
