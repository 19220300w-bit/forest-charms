const prefix = 'forest-charms-' + self.registration.scope;
const cacheName = prefix + 'v3.1.0';
const biomes = ['forest','desert','ocean','ice','volcano','sakura','mushroom','cave','jungle','sky'];
const absolute = path=>new URL(path,self.registration.scope).href;
const files = [
  './', './index.html', './style.css', './core.js', './game.js', './biomes.js', './saves.js', './ui.js', './offline.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png', './touch-icon.png', './previews.json', './shells.webp',
  ...biomes.map(id=>'./'+id+'-icons.webp')
];
const known = new Set(files.map(absolute));
const scenes = new Map(biomes.map(id=>[absolute('./'+id+'.webp'),id]));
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
async function landscape(url,cache){
  try {
    const response=await fetch(url);
    if(!response.ok)throw new Error('Missing scenery');
    try{await cache.put(url,response.clone())}catch{}
    return response;
  } catch {
    // New locations stay playable offline. A preview never displaces the full-size asset.
    const previews=await cache.match(absolute('./previews.json'));
    if(!previews)return Response.error();
    const base64=(await previews.json())[scenes.get(url)];
    return new Response(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),{
      headers:{'Content-Type':'image/webp','Cache-Control':'no-store'}
    });
  }
}
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  url.search = '';
  if(event.request.method!=='GET'||(!known.has(url.href)&&!scenes.has(url.href)))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    return (await cache.match(url.href)) ||
      (scenes.has(url.href)?landscape(url.href,cache):fetch(event.request));
  })());
});
// On the first visit, the active location can start loading before worker installation.
self.addEventListener('message',event=>{
  const url=event.data?.scene;
  if(!scenes.has(url))return;
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    if(!await cache.match(url))await landscape(url,cache);
  })());
});
