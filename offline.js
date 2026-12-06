// Keeps the web app playable offline (docs/WEB_AND_IPHONE.md 5, "Web details").
//
// On install it stores every file listed in precache.json (written by
// tool/build_web.ps1: the app, its puzzles, sounds and pictures). Every
// request then goes to the network first, so an online player always gets
// the latest version, and falls back to the stored copy when offline. Each
// build stamps this file, so browsers install the new copy and refresh the
// stored files. Requests for the site's own files skip the browser's
// HTTP cache check-free period, so updates arrive on the next visit.

const CACHE = 'puzzles';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const response = await fetch('precache.json', { cache: 'no-store' });
      if (!response.ok) return;
      const files = await response.json();
      const cache = await caches.open(CACHE);
      // One missing file must not stop the others being stored.
      await Promise.all(
        files.map((file) =>
          fetch(file, { cache: 'no-cache' })
            .then((r) => (r.ok ? cache.put(file, r) : undefined))
            .catch(() => {}),
        ),
      );
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  // The site's own files are always checked with the server (an unchanged
  // file costs a short "not modified" answer), so a new version shows on
  // the next visit instead of after the browser's 10-minute cache.
  const own = new URL(request.url).origin === self.location.origin;
  event.respondWith(
    // A page request cannot be re-sent with new options, so it is rebuilt
    // from its address.
    fetch(own ? new Request(request.url, { cache: 'no-cache' }) : request)
      .then((response) => {
        if (response.ok || response.type === 'opaque') {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE);
        return (
          (await cache.match(request)) ||
          (await cache.match(request, { ignoreSearch: true })) ||
          // Opening the app asks for its folder ("/"): the stored page.
          (request.mode === 'navigate' && (await cache.match('index.html'))) ||
          Response.error()
        );
      }),
  );
});

// Build 2026-12-06 18:57:22
