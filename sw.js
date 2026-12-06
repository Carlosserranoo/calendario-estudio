const CACHE='estudio-v16';
const ASSETS=['./index.html','./manifest.webmanifest','./icon.svg','./sync.js','./firebase-config.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(ASSETS.map(a=>new Request(a,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k!==CACHE&&k.startsWith('estudio-')).map(k=>caches.delete(k)));await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);try{
 const r=await fetch(e.request,{cache:'no-store'});if(r.ok){try{await c.put(e.request,r.clone());if(e.request.mode==='navigate')await c.put(new URL('index.html',self.registration.scope).href,r.clone())}catch{}}return r;
 }catch{return (await c.match(e.request))||(e.request.mode==='navigate'?await c.match(new URL('index.html',self.registration.scope).href):null)||Response.error()}})());
});
