/* Better-Me service worker: network first, so new versions show up at once; cache is the offline fallback. */
const CACHE='better-me-v10';
const SHELL=['./','style.css','app.js','i18n.js','vendor/supabase.js','manifest.webmanifest','icons/icon.svg','icons/icon-192.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  // The origin is shared with other GitHub Pages projects: only remove this app's own old caches.
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('better-me-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const {request}=e,url=new URL(request.url);
  if(request.method!=='GET')return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){e.respondWith(fontFirst(request));return;}
  // Everything else off-origin (account data, private photos) is never cached here.
  if(url.origin!==location.origin)return;
  e.respondWith(networkFirst(request));
});
async function networkFirst(request){
  const cache=await caches.open(CACHE);
  // Store under the bare path: one entry per file, whatever its ?v= is.
  const key=request.url.split(/[?#]/)[0];
  try{
    const res=await fetch(request.mode==='navigate'?request:new Request(request,{cache:'no-cache'}));
    if(res.ok)await cache.put(key,res.clone());
    return res;
  }catch(err){
    const hit=await cache.match(key)||(request.mode==='navigate'&&await cache.match('./'));
    if(hit)return hit;
    throw err;
  }
}
async function fontFirst(request){
  const cache=await caches.open(CACHE),hit=await cache.match(request);
  if(hit)return hit;
  const res=await fetch(request);
  if(res.ok||res.type==='opaque')await cache.put(request,res.clone());
  return res;
}

self.addEventListener('push',e=>{
  let m={};try{m=e.data.json();}catch(err){}
  e.waitUntil(self.registration.showNotification(m.title||'Better-Me',{body:m.body||'',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'better-me-reminder',renotify:true,data:{page:m.page||'home'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=new URL('./#'+(e.notification.data?.page||'home'),self.registration.scope).href;
  e.waitUntil((async()=>{
    const open=(await self.clients.matchAll({type:'window'})).find(c=>c.url.startsWith(self.registration.scope));
    if(!open)return self.clients.openWindow(url);
    await open.focus();return open.navigate(url);
  })());
});
