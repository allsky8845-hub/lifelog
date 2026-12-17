// 앱 화면만 저장해 두고, 기록 데이터는 항상 Supabase에서 받아요.
const CACHE='lifelog-v4',KEEP=['nanal-cfg'];
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./icon.svg','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!KEEP.includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));
});
// 알람 알림을 누르면 열려 있는 앱으로 가거나 새로 열어요
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c)return c.focus();return self.clients.openWindow('./')}))});
// 앱을 닫아도 오는 알람: 서버(nanal 함수)가 빈 푸시를 보내면, 보여 줄 내용을 서버에서 가져와 알림으로 띄워요.
// 앱 안 알람과 같은 tag를 써서 같은 알람이 두 번 뜨지 않아요.
self.addEventListener('push',e=>{e.waitUntil((async()=>{
  let items=[];
  try{
    const r=await (await caches.open('nanal-cfg')).match('./nanal-fn');const fn=r&&await r.text();
    const s=await self.registration.pushManager.getSubscription();
    if(fn&&s){const x=await fetch(fn,{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify({endpoint:s.endpoint})});items=(await x.json()).items||[]}
  }catch(_){}
  if(!items.length)items=[{title:'나날 알람',body:'앱을 열어 확인해 주세요.',tag:'nanal'}];
  await Promise.all(items.map(i=>self.registration.showNotification(i.title,{body:i.body,tag:i.tag,icon:'icon-192.png',badge:'icon-192.png'})));
})())});
