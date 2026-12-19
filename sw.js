// BM Bible - Offline Service Worker - v4
const CACHE = 'bm-bible-offline-v4';
const CORE = ['index.html','bible-manifest.json','jesus.jpg','bible-icon-192.png','bible-icon-512.png','bm-bible-icon-192.png','bm-bible-icon-512.png','bible.json','en_kjv.json'];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    try { await c.add('./'); } catch (err) {}
    for (let f of CORE) { try { await c.add(f); } catch (err) {} }
  }).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.map(k=>{
    if(k.indexOf('bm-bible-offline-')===0 && k!==CACHE) return caches.delete(k);
  }))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  if(e.request.method!=='GET') return;
  const url = e.request.url;
  if(url.includes('ntfy.sh') || url.includes('script.google.com')) return;
  if(url.includes('bible.json') || url.includes('en_kjv.json') || url.includes('Bible-Database') || url.includes('bible@master')){
    e.respondWith(
      caches.open(CACHE).then(async cache=>{
        let cached = await cache.match(e.request, {ignoreSearch:true});
        let net = fetch(e.request).then(res=>{
          if(res && res.ok) cache.put(e.request.url.split('?')[0], res.clone());
          return res;
        }).catch(()=>null);
        if(cached){ net.catch(()=>{}); return cached; }
        let res = await net;
        if(res) return res;
        return cache.match(e.request, {ignoreSearch:true});
      })
    );
    return;
  }
  if (e.request.mode === 'navigate' || e.request.destination === 'document') {
    e.respondWith(
      fetch(e.request).then(res=>{
        if(res && res.ok){
          let copy = res.clone();
          caches.open(CACHE).then(c=>c.put(e.request.url.split('?')[0], copy));
        }
        return res;
      }).catch(()=>caches.match(e.request, {ignoreSearch:true}).then(r => r || caches.match('./index.html')).then(r => r || caches.match('index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, {ignoreSearch:true}).then(cached=>{
      let net = fetch(e.request).then(res=>{
        if(res && res.ok){
          let copy = res.clone();
          caches.open(CACHE).then(c=>c.put(e.request.url.split('?')[0], copy));
        }
        return res;
      }).catch(()=>cached);
      return cached || net;
    })
  );
});