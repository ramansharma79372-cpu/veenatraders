const C='veena-v11',F=['./','index.html','app.js','manifest.json','logo.png','icon-512.png','icon-192.png','icon-maskable-512.png','favicon-64.png','firebase-config.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.allSettled(F.map(u=>c.add(u))))));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.hostname.endsWith('googleapis.com')||u.hostname.endsWith('firebaseio.com'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const x=r.clone();caches.open(C).then(c=>c.put(e.request,x))}return r}).catch(()=>caches.match(e.request)))});
