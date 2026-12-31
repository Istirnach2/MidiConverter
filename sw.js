// Laat de app zonder internet werken en neemt via "Delen" ontvangen bestanden aan.
// Muziek wordt nergens heen gestuurd.
const KAST='app-1', BESTANDEN=['./','manifest.webmanifest','pictogram-192.png','pictogram-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(KAST).then(c=>c.addAll(BESTANDEN.map(b=>new Request(b,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('app-')&&x!==KAST).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(u.origin!==location.origin) return;
  if(e.request.method==='POST'&&u.pathname.endsWith('/ontvang')){e.respondWith(ontvang(e.request));return}
  if(e.request.method!=='GET') return;
  const sleutel=e.request.mode==='navigate'?new URL('./',self.registration.scope).href:e.request;
  // Eerst de bewaarde versie; een nieuwe versie wordt op de achtergrond opgehaald voor de volgende keer.
  const vers=fetch(sleutel,{cache:'no-cache'}).then(async a=>{if(a.ok)await (await caches.open(KAST)).put(sleutel,a.clone());return a});
  e.waitUntil(vers.catch(()=>{}));
  e.respondWith(caches.open(KAST).then(c=>c.match(sleutel)).then(a=>a||vers));
});
async function ontvang(verzoek){
  const c=await caches.open('ontvangen'), f=(await verzoek.formData()).getAll('muziek'); let i=0;
  for(const x of f) if(typeof x!=='string') await c.put('ontvangen-'+Date.now()+'-'+i++,new Response(x,{headers:{'x-naam':encodeURIComponent(x.name||'muziek.mid')}}));
  return Response.redirect('./?gedeeld=1',303);
}
