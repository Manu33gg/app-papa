const root=new URL('./',self.location.href),prefix='arena-ai:'+root.pathname+':',version=prefix+'28';
const folder=new URL('../data/arena/',root);
const fonts=['outfit-latin-600-normal','outfit-latin-700-normal','outfit-latin-800-normal','plus-jakarta-sans-latin-400-normal','plus-jakarta-sans-latin-500-normal','plus-jakarta-sans-latin-600-normal','plus-jakarta-sans-latin-700-normal','jetbrains-mono-latin-500-normal','jetbrains-mono-latin-600-normal','jetbrains-mono-latin-700-normal'].map(f=>'../fonts/'+f+'.woff2');
const shell=['./','index.html','arena.css','arena.js','dati.js','ui.js','grafico.js','pagine.js','giri.js','mercato.js','previsioni.js','appuntamenti.js','scheda.js','promesse.js','fortuna.js','condividi.js','racconto.js','racconto-immagine.js','segnala.js','tu.js','tu-immagine.js','sorgente.js','copia.js','archivio.js','documenti-worker.js','telefono.js','../config.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','notte-milano.svg','corsa/riquadro.js','corsa/dati_corsa.js','corsa/telecronaca.js','corsa/piatta.js','corsa/etichette.js','corsa/proiettore.js','corsa/classifica.js','corsa/corsa.js','corsa/corsa.css','corsa/scena.js','lib/tre.min.js',...fonts];
// arena.json deve avere la forma giusta; gli altri (verbali, buste, mesi) basta che siano JSON: con la regola di arena.json i verbali non arrivavano mai alla pagina «Giri»
const buono=(u,j)=>!!j&&typeof j==='object'&&(!u.pathname.endsWith('/arena.json')||Array.isArray(j.leghe)||j.versione===2||typeof j.in_attesa==='boolean');
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(version);await c.addAll(shell.map(s=>new Request(new URL(s,root),{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==root.origin)return;
 if(u.href.startsWith(folder.href)&&u.pathname.endsWith('.json')){
  event.respondWith((async()=>{const cache=await caches.open(version),key=new URL(u);key.searchParams.delete('_');
   try{const r=await fetch(req,{cache:'no-store'});if(!r.ok)throw Error();const j=await r.clone().json();if(!buono(u,j))throw Error();await cache.put(key,r.clone());return r}
   catch{const old=await cache.match(key);if(!old)return Response.json(null);return new Response(await old.text(),{headers:{'Content-Type':'application/json','X-Arena-Copia':'1'}})}
  })());return;
 }
 if(u.href.startsWith(root.href)||u.href===new URL('../config.js',root).href||u.href.startsWith(new URL('../fonts/',root).href))event.respondWith((async()=>{const c=await caches.open(version);if(req.mode==='navigate')return u.href.startsWith(new URL('tv/',root).href)?fetch(req):(await c.match(root.href))||fetch(req);return (await c.match(req))||fetch(req)})());
});