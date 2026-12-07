// Verifica su richiesta: un documento entra nella lista dei collegamenti solo se esiste.
self.onmessage=async({data:urls})=>{
 await Promise.all(urls.map(async(url,index)=>{
  if(!url)return;
  try{const r=await fetch(url,{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(6000)});
   if(r.ok&&!r.headers.get('content-type')?.includes('text/html'))self.postMessage(index)
  }catch{/* Il documento resta indicato come non disponibile. */}
 }));
 self.close();
};