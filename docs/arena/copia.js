// La copia dei dati sul telefono: l'app la disegna subito, prima ancora di aspettare la rete, e la usa quando la rete non c'è.
// Sta in IndexedDB; se è vietato, nella memoria delle pagine (Cache API). Non in localStorage: quella è una sola, da circa cinque milioni di caratteri,
// per tutte le app dello stesso indirizzo, e il Buongiorno ci tiene la rubrica e le preferenze.
// La prima lettura la fa partire index.html, mentre arrivano gli altri file, così l'apertura non rallenta: qui la si aspetta.
const NOME='arena-copia',VOCE='ultima',VECCHIA='arena-v2:';

const apri=()=>new Promise((ok,no)=>{const r=indexedDB.open(NOME,1);r.onupgradeneeded=()=>r.result.createObjectStore('dati');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('occupato'))});
async function conDb(modo,fa){
 const db=await apri();
 try{return await new Promise((ok,no)=>{const t=db.transaction('dati',modo),r=fa(t.objectStore('dati'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}finally{db.close()}
}
const indirizzo=()=>new URL('copia-dei-dati',location.href).href;
async function leggi(){
 try{return await (window.arenaCopia||conDb('readonly',s=>s.get(VOCE)))||null}
 catch{const r=await (await caches.open(NOME)).match(indirizzo());return r?{da:r.headers.get('X-Da'),testo:await r.text()}:null}
}
/** La copia salvata l'ultima volta: {da: indirizzo dei dati, testo: il JSON} oppure null. Non dà mai errore e non fa aspettare più di un secondo e mezzo. */
export const letta=Promise.race([leggi().catch(()=>null),new Promise(r=>setTimeout(r,1500,null))]);

/** Salva la copia al posto di quella di prima. Vero se c'è riuscita: solo allora si cancella quella vecchia di localStorage. */
export async function salva(da,testo){
 try{await conDb('readwrite',s=>s.put({da,testo},VOCE))}
 catch{try{await (await caches.open(NOME)).put(indirizzo(),new Response(testo,{headers:{'X-Da':da}}))}catch{return false}}
 try{for(const k of Object.keys(localStorage))if(k.startsWith(VECCHIA))localStorage.removeItem(k)}catch{}
 return true;
}
/** La copia lasciata in localStorage dalle versioni di prima del 2027: serve una volta sola, al primo avvio di questa. */
export function diPrima(da){try{return localStorage.getItem(VECCHIA+da)}catch{return null}}
