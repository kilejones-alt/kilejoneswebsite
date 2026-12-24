'use strict';
const CACHE='kile-home-20261224perf';
const IMMUTABLE=new Set([
  "/styles.css?v=20261224perf",
  "/home-fonts.css?v=20261224perf",
  "/hero-ink.js?v=20261224perf",
  "/script.js?v=20261224perf",
  "/assets/home-fonts/0640890476fc.woff2",
  "/assets/home-fonts/6e618344335c.woff2",
  "/assets/home-fonts/7ced53420784.woff2",
  "/assets/home-fonts/8b74e9bc6e41.woff2",
  "/assets/home-fonts/c6860ffe6f98.woff2",
  "/assets/home-fonts/cecb8f0bc58b.woff2",
  "/assets/home-fonts/d84ca6bdf94e.woff2",
  "/assets/home-fonts/e2291e842cf5.woff2",
  "/assets/home-fonts/e3a28eade21a.woff2",
  "/assets/media/the-left-arm-cover-200-20261224.webp",
  "/assets/media/the-left-arm-cover-400-20261224.webp",
  "/assets/media/the-left-arm-cover-600-20261224.webp",
  "/assets/media/the-left-arm-cover-800-20261224.webp"
]);
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kile-home-')&&k!==CACHE).map(k=>caches.delete(k)))));
});
self.addEventListener('fetch',event=>{
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||req.mode==='navigate'||url.origin!==self.location.origin||!IMMUTABLE.has(url.pathname+url.search))return;
  event.respondWith((async()=>{
    try {
      const cache=await caches.open(CACHE);
      const hit=await cache.match(req);
      if(hit)return hit;
      const response=await fetch(req);
      if(response.ok&&response.type==='basic'&&!response.redirected){
        try{await cache.put(req,response.clone());}catch(_){}
      }
      return response;
    }catch(error){return fetch(req);}
  })());
});
