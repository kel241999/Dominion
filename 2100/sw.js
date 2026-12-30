// Always asks the site first, so a refresh shows the newest game. Without a connection it opens the copy it kept.
const BOX='dominion2100-v1';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dominion2100-')&&n!==BOX).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(q).then(r=>{if(r.ok){const c=r.clone();caches.open(BOX).then(b=>b.put(q,c)).catch(()=>{})}return r}).catch(()=>caches.match(q).then(r=>r||(q.mode==='navigate'?caches.match('./'):null)||Response.error())))
});
