const prefix='forest-charms-'+self.registration.scope;
const cacheName=prefix+'v4.1.0';
const absolute=path=>new URL(path,self.registration.scope).href;
const core=['index.html','style.css','core.js','journey.js','frame.js','game.js','biomes.js','saves.js',
  'progress.js','ui.js','album.js','runners.js','offline.js','previews.json'].map(absolute);
const optional=['manifest.webmanifest','icon-192.png','icon-512.png','touch-icon.png'].map(absolute);
const biomes=['forest','desert','ocean','ice','volcano','sakura','mushroom','cave','jungle','sky','pharmacy','holiday','cats'];
const art=new Map(['shells',...biomes.flatMap(id=>[id,id+'-icons'])].map(id=>[absolute(id+'.webp'),id]));
const known=new Set([...core,...optional,...art.keys()]);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    // Only code and the compact atlas are required to play all locations and themes.
    await cache.addAll(core.map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    const cache=await caches.open(cacheName);
    // Artwork is unchanged since 3.1. Keep visited landscapes, even across an update.
    const earlier=['v4.0.0','v3.5.0','v3.4.0','v3.3.0','v3.2.0','v3.1.0'].map(v=>prefix+v).find(name=>names.includes(name));
    if(earlier){
      const old=await caches.open(earlier);
      for(const url of art.keys()){
        try{
          const image=await old.match(url);
          if(image)await cache.put(url,image);
        }catch{}
      }
    }
    await Promise.all(names.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
    await self.clients.claim();
    await Promise.allSettled(optional.map(url=>cache.add(url)));
  })());
});

const requests=new Map();
async function resource(url,cache){
  const hit=await cache.match(url);
  if(hit)return hit;
  // CSS and the preloader can request the same scene simultaneously.
  if(!requests.has(url)){
    const job=(async()=>{
      try{
        const response=await fetch(url);
        if(!response.ok || (art.has(url)&&!response.headers.get('content-type')?.startsWith('image/')))
          throw new Error('Asset unavailable');
        try{await cache.put(url,response.clone())}catch{}
        return response;
      }catch(error){
        if(!art.has(url))throw error;
        const atlas=await cache.match(absolute('previews.json'));
        const base64=(await atlas.json())[art.get(url)];
        // A fallback must never replace the original in either cache.
        return new Response(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)),{
          headers:{'Content-Type':'image/webp','Cache-Control':'no-store','X-Charms-Preview':'1'}
        });
      }
    })();
    requests.set(url,job.finally(()=>requests.delete(url)));
  }
  return (await requests.get(url)).clone();
}
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  url.search='';
  const target=url.href===absolute('./')?absolute('index.html'):url.href;
  if(!known.has(target))return;
  event.respondWith((async()=>{
    try{return await resource(target,await caches.open(cacheName))}
    catch{return fetch(event.request)}
  })());
});
self.addEventListener('message',event=>{
  const url=event.data?.scene;
  if(!art.has(url))return;
  event.waitUntil(caches.open(cacheName).then(cache=>resource(url,cache)).catch(()=>{}));
});
