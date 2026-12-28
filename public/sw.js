/* SONARA Service Worker v1.1.0 — Fast offline shell + safe update flow */
const CACHE_NAME = 'sonara-shell-v1.1.0';
const RUNTIME_CACHE = 'sonara-runtime-v1.1.0';

const CORE_PRECACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/sonara-badge.png',
  '/assets/splash-hero.webp',
  '/assets/daily-mix-bg.webp',
  '/assets/cover-saanjh.webp',
  '/assets/cover-chill-vibes.webp',
  '/assets/cover-bollywood.webp',
  '/assets/cover-workout.webp',
  '/assets/cover-midnight-lofi.webp',
  '/assets/cover-acoustic-dawn.webp',
  '/assets/cover-neon-edm.webp',
  '/assets/cover-deep-focus.webp',
  '/assets/cover-hiphop-nights.webp',
  '/assets/cover-podcast-wave.webp',
  '/assets/cover-ambient-rain.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept range requests or external audio/API streams
  if (
    request.headers.get('range') ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Network-first for navigation / HTML so app updates arrive promptly
  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          void caches.open(CACHE_NAME).then((c) => c.put(request, clone));
          return res;
        })
        .catch(() => caches.match('/index.html')),
    );
    return;
  }

  // Cache-first for hashed Vite JS/CSS bundles
  if (url.pathname.startsWith('/assets/') && /\.(js|css)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const clone = res.clone();
              void caches.open(RUNTIME_CACHE).then((c) => c.put(request, clone));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // Stale-while-revalidate for local artwork & icons
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            void caches.open(RUNTIME_CACHE).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
