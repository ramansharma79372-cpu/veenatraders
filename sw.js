const C='veena-v16',F=['./','index.html','app.js?v=16','manifest.json','logo.png','icon-512.png','icon-192.png','icon-maskable-512.png','favicon-64.png','firebase-config.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.allSettled(F.map(u=>c.add(u)))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||r.headers.has('range')||u.hostname.endsWith('googleapis.com')||u.hostname.endsWith('firebaseio.com'))return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone()).catch(()=>{});return res}).catch(()=>hit);
    return hit||net}))});
