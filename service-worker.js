// Bump VERSION for every release. Phones then download the new files in the
// background and the app shows an "Update" banner; nothing changes until it is tapped.
const VERSION = 'v3';
const CACHE_NAME = 'trip-ledger-' + VERSION;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './privacy-policy.html',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png',
  './fonts/special-elite-latin-400-normal.woff2',
  './fonts/work-sans-latin-400-normal.woff2',
  './fonts/work-sans-latin-500-normal.woff2',
  './fonts/work-sans-latin-600-normal.woff2',
  './fonts/work-sans-latin-700-normal.woff2',
  './fonts/jetbrains-mono-latin-500-normal.woff2',
  './fonts/jetbrains-mono-latin-700-normal.woff2'
];

self.addEventListener('install', (event) => {
  // fetch fresh copies (not from the browser's HTTP cache) so the new version is complete
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))
    )
  );
  // no skipWaiting here: the page asks first, through the Update banner
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('trip-ledger-') && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Cache-first, falling back to the network, so the app works fully offline
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            cache.put(event.request, response.clone());
          }
          return response;
        }).catch(() =>
          event.request.mode === 'navigate' ? cache.match('./index.html') : Response.error()
        );
      })
    )
  );
});
