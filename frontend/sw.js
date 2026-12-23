const cacheName = 'starfall-offline-v2';
const files = [
  './',
  './index.html',
  './style.css',
  './responsive.css',
  './device.js',
  './aliens.js',
  './renderer.js',
  './app.js',
  './offline.js',
  './sw.js',
  './assets/orion-nebula.jpg',
];
const publicAssets = new Map(files.map(file => {
  const url = new URL(file, self.registration.scope);
  const type = file.endsWith('.html') || file === './' ? 'text/html' :
    file.endsWith('.css') ? 'text/css' :
    file.endsWith('.js') ? 'javascript' : 'image/jpeg';
  return [url.pathname, { url: url.href, type }];
}));

function isExpectedResponse(response, type) {
  if (response.status !== 200 || response.redirected) return false;
  const contentType = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  return type === 'javascript'
    ? contentType === 'text/javascript' || contentType === 'application/javascript'
    : contentType === type;
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(cacheName)
      .then(async cache => {
        const responses = await Promise.all([...publicAssets.values()].map(async asset => {
          const response = await fetch(asset.url, { cache: 'no-store' });
          if (!isExpectedResponse(response, asset.type)) {
            throw new Error('Invalid offline asset');
          }
          return [asset.url, response];
        }));
        await Promise.all(responses.map(([url, response]) => cache.put(url, response)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names
        .filter(name => name.startsWith('starfall-offline-') && name !== cacheName)
        .map(name => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  const asset = publicAssets.get(url.pathname);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !asset) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const saved = await cache.match(asset.url);
    const controller = new AbortController();
    const timer = saved ? setTimeout(() => controller.abort(), 5000) : null;
    try {
      const response = await fetch(request, { signal: controller.signal });
      if (isExpectedResponse(response, asset.type)) {
        await cache.put(asset.url, response.clone()).catch(() => {});
        return response;
      }
      return saved || response;
    } catch {
      return saved || Response.error();
    } finally {
      if (timer) clearTimeout(timer);
    }
  })());
});
