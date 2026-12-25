const prefix = 'forest-charms-' + self.registration.scope;
const cacheName = prefix + 'v2.2.0';
const files = [
  './', './index.html', './style.css', './core.js', './game.js', './saves.js', './ui.js', './offline.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './touch-icon.png',
  './forest.webp', ...Array.from({length: 6}, (_, i) => './piece-' + i + '.webp')
];
const known = new Set(files.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    files.map(path => new Request(path, {cache:'reload'}))
  )).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  url.search = '';
  if (event.request.method !== 'GET' || !known.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(url.href)) || fetch(event.request);
  })());
});
