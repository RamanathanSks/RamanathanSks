const IMAGE_CACHE_NAME = 'ram-port-images-v2';
const STORAGE_ORIGIN = 'https://firebasestorage.googleapis.com';
const MAX_CACHED_IMAGES = 150;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('ram-port-images-') && key !== IMAGE_CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);
  const isStorageMedia =
    url.origin === STORAGE_ORIGIN && url.searchParams.get('alt') === 'media';

  if (!isStorageMedia) {
    return;
  }

  event.respondWith(cacheFirstImage(request));
});

self.addEventListener('message', (event) => {
  const payload = event.data;
  if (payload?.type === 'PRUNE_CACHE' && Array.isArray(payload.activeUrls)) {
    event.waitUntil(pruneDeletedImages(payload.activeUrls));
  }
});

async function cacheFirstImage(request) {
  const cache = await caches.open(IMAGE_CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    cache.put(request, response.clone()).then(() => trimCache(cache));
  }
  return response;
}

async function pruneDeletedImages(activeUrls) {
  const activeSet = new Set(activeUrls);
  const cache = await caches.open(IMAGE_CACHE_NAME);
  const keys = await cache.keys();
  await Promise.all(
    keys
      .filter((req) => !activeSet.has(req.url))
      .map((req) => cache.delete(req)),
  );
}

async function trimCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_CACHED_IMAGES) {
    return;
  }
  const excess = keys.length - MAX_CACHED_IMAGES;
  await Promise.all(keys.slice(0, excess).map((req) => cache.delete(req)));
}
