// BM Bible - Offline Service Worker - v3
const CACHE = 'bm-bible-offline-v3';
const CORE = ['index.html','bible-manifest.json','jesus.jpg','bible-icon-192.png','bible-icon-512.png','bm-bible-icon-192.png','bm-bible-icon-512.png'];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    try { await c.add('./'); } catch (err) {}
    for (let f of CORE) { try { await c.add(f); } catch (err) {} }
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>{ if(k!==CACHE) return caches.delete(k); }))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const url = e.request.url;
  if(url.includes('bible.json') || url.includes('en_kjv.json') || url.includes('Bible-Database') || url.includes('bible@master')){
    e.respondWith(
      caches.open(CACHE).then(async cache=>{
        let cached = await cache.match(e.request);
        fetch(e.request).then(res=>{
          if(res && res.ok) cache.put(e.request, res.clone());
        }).catch(()=>{});
        if(cached) return cached;
        let res = await fetch(e.request);
        if(res && res.ok) cache.put(e.request, res.clone());
        return res;
      }).catch(()=>caches.match(e.request))
    );
    return;
  }
  if (e.request.mode === 'navigate' || e.request.destination === 'document') {
    e.respondWith(
      fetch(e.request).then(res=>{
        if(res && res.ok && e.request.method==='GET'){
          let copy = res.clone();
          caches.open(CACHE).then(c=>c.put(e.request, copy));
        }
        return res;
      }).catch(()=>caches.match(e.request).then(r => r || caches.match('./index.html')).then(r => r || caches.match('index.html')))
    );
    return;
  }
  e.respondWith(
    fetch(e.request).then(res=>{
      if(res && res.ok && e.request.method==='GET'){
        let copy = res.clone();
        caches.open(CACHE).then(c=>c.put(e.request, copy));
      }
      return res;
    }).catch(()=>caches.match(e.request))
  );
});