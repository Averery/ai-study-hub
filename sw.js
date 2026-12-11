const CACHE_NAME = 'ai-study-hub-v17';
const ASSETS = [
  './',
  './index.html?v=17',
  './styles.css?v=17',
  './mindmap.js?v=17',
  './app.js?v=17',
  './learning.js?v=17',
  './manifest.json',
  './icon.svg',
  './vendor/marked.min.js',
  './vendor/mermaid.min.js',
  './vendor/qrcode.min.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.url.includes('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        if (resp && resp.ok && (e.request.url.includes('/static_bundle/') || e.request.url.includes('/kb-assets/') || e.request.url.includes('/q-assets/'))) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(e.request))
  );
});
