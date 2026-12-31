const base=new URL('./',self.location.href);
const prefix='buongiorno-papa-'+base.pathname+'-';
const cacheName=prefix+'18';
const shell=['./','index.html','style.css','app.js','art.js','manifesto-art.js','polaroid-art.js','dediche.js','ritocco.js','locale.js','extra.js','segnala.js','avvio.js','papa.js','telefono.js','copia.js','calendario.js','fregi.js','fregi/claude.js','fregi/gpt.js','fregi/gemini.js','sfondi.js','video-codec.js','video.js','scena.js','effetti.js','lib/mp4-muxer.js','../fonts/playball-latin-400-normal.woff2','../fonts/lora-latin-700-normal.woff2','../fonts/lora-latin-ext-700-normal.woff2','../fonts/lora-vietnamese-700-normal.woff2','../fonts/lora-latin-600-italic.woff2','../config.js','../fonts/lora-latin-400-normal.woff2','../fonts/lora-latin-600-normal.woff2','../fonts/lora-latin-400-italic.woff2','../fonts/caveat-latin-600-normal.woff2','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
const dataBase=new URL('../data/buongiorno/',base),guscio=new Set(shell.map(s=>new URL(s,base).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(shell.map(s=>new Request(new URL(s,base),{cache:'reload'})));   // dalla rete, non dalla memoria del browser: dopo un aggiornamento niente file vecchi
 // La prima visita può precedere il controllo del service worker.
 await Promise.all(['oggi.json','classifica.json','riserva.json','rime.json','detti.json','almanacco.json','treni/treni.json','sfondi/sfondi.json','vignette/vignette.json'].map(async file=>{
  try{const u=new URL(file,dataBase),res=await fetch(u,{cache:'no-store'});if(!res.ok)return;const d=await res.clone().json();await cache.put(u,res);
   await Promise.allSettled((d.candidati||[]).filter(c=>c.immagine&&!/^(treni|sfondi|vignette)\//.test(c.immagine)).map(c=>cache.add(new URL(c.immagine,dataBase))))}catch{}
 }));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==base.origin)return;
 if(u.href.startsWith(dataBase.href)){event.respondWith((async()=>{const cache=await caches.open(cacheName);try{const res=await fetch(r,{cache:'no-store'});if(res.ok){await cache.put(r,res.clone());return res}const saved=await cache.match(r);if(saved)return saved;if(res.status===404&&u.pathname.endsWith('.json'))return Response.json(null);return res}catch{const saved=await cache.match(r);if(saved)return saved;if(u.pathname.endsWith('.json'))return Response.json(null);return Response.error()}})());return}
 // anche i caratteri e config.js, che stanno fuori da questa cartella: senza, a rete spenta la cartolina non usciva
 if(!u.href.startsWith(base.href)&&!guscio.has(u.href))return;
 event.respondWith((async()=>{const cache=await caches.open(cacheName),hit=await cache.match(r);if(hit)return hit;try{return await fetch(r)}catch{if(r.mode==='navigate')return await cache.match(base.href);return Response.error()}})())
});