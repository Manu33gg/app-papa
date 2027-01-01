// Le lettere: com'è fatto il collegamento che le porta e dove l'app le mette via. Niente server e niente testi sul sito: la lettera viaggia tutta
// nella parte dell'indirizzo dopo il cancelletto, che il telefono non manda a nessuno, e poi resta soltanto nella memoria di quel telefono.
// Lo usano posta.js (chi riceve), scrivi.js (chi scrive) e copia.js (la copia di sicurezza). Prove: node tests/prova_sorprese.mjs
export const CHIAVE='buongiorno-lettere',LUNGO=220,PACCHETTO=12,FIRMA=24;
/** I disegni tra cui scegliere (le figure sono in disegni.js), con il nome che si legge. */
export const DISEGNI={caffe:'Caffè',treno:'Trenino',cuore:'Cuore',sole:'Sole',torta:'Torta',casa:'Casa',telefono:'Telefono',brindisi:'Brindisi'};
const TANTI=400,TROPPO=16000,GONFIO=60000;        // quante se ne tengono; quanto può essere lungo un collegamento e quanto può diventare aprendolo

// ---- com'è fatta una lettera: {codice, testo, disegno, quando, firma, scritto} e, da chi lo riceve, anche {arrivato, letto, dopo}
/** Una data che esiste davvero, «2027-01-10»; le lettere non si scrivono per altri secoli. */
export function dataVera(v){const m=/^(20[2-9]\d)-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return false;const g=new Date(Date.UTC(m[1],m[2]-1,m[3]));return g.getUTCMonth()===m[2]-1&&g.getUTCDate()===+m[3]}
/** Il testo com'è scritto, senza segni invisibili e senza righe vuote a mucchi, mai più lungo di quello che ci sta. */
export const testoPulito=(v,max=LUNGO)=>typeof v==='string'?[...v.normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g,' ').replace(/[ \u00a0]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/\n{3,}/g,'\n\n').trim()].slice(0,max).join('').trim():'';
const riga=(v,max)=>[...testoPulito(v,max*2).replace(/\s+/g,' ')].slice(0,max).join('').trim(),istante=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?v:'';
/** Una lettera rimessa in ordine, da qualunque parte arrivi, oppure null se dentro non c'è scritto niente. */
export function lettera(x){
 if(!x||typeof x!=='object')return null;const testo=testoPulito(x.testo),codice=/^[0-9a-z]{4,24}$/.test(x.codice||'')?x.codice:'';if(!testo||!codice)return null;
 return {codice,testo,disegno:Object.hasOwn(DISEGNI,x.disegno)?x.disegno:'cuore',quando:dataVera(x.quando)?x.quando:'',firma:riga(x.firma,FIRMA),scritto:dataVera(x.scritto)?x.scritto:''};
}
export const nuovoCodice=()=>[...crypto.getRandomValues(new Uint8Array(5))].map(n=>(n%36).toString(36)).join('');

// ---- il collegamento
// Una riga per lettera, ognuna con la sua riprova di tre segni: se il collegamento arriva tagliato, le righe intere si salvano lo stesso.
const riprova=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return((h>>>0)%46656).toString(36).padStart(3,'0')};
const conRiprova=x=>{const s=JSON.stringify(x);return riprova(s)+s},rileggi=r=>{try{return riprova(r.slice(3))===r.slice(0,3)?JSON.parse(r.slice(3)):null}catch{return null}};
// Base64 per gli indirizzi, ma con i due segni scritti come due lettere dell'alfabeto: in chat un trattino basso può diventare corsivo e un segno in fondo può restare fuori.
const inCodice=b=>{let s='';for(const n of b)s+=String.fromCharCode(n);return btoa(s).replace(/=+$/,'').replace(/[+/z]/g,c=>({'+':'za','/':'zb',z:'zz'})[c])};
const daCodice=t=>{let s=t.replace(/z(.?)/g,(_,c)=>({a:'+',b:'/',z:'z'})[c]||'');if(s.length%4===1)s=s.slice(0,-1);return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
/** Stringe o allarga. Di un pacco tagliato a metà si tiene quello che esce prima del taglio. */
async function passa(dati,macchina,tetto=GONFIO){
 const scrive=macchina.writable.getWriter(),legge=macchina.readable.getReader(),pezzi=[];let n=0,intero=true;
 const lettura=(async()=>{for(;;){const {done,value}=await legge.read();if(done)return;pezzi.push(value);n+=value.length;if(n>tetto){legge.cancel().catch(()=>{});throw Error('troppo grande')}}})().catch(()=>{intero=false});
 // si chiude solo dopo aver lasciato uscire tutto: un flusso che si guasta butta via quello che non è ancora stato letto
 try{await scrive.write(dati);await new Promise(r=>setTimeout(r));await scrive.close()}catch{intero=false}
 await lettura;const out=new Uint8Array(n);let k=0;for(const p of pezzi){out.set(p,k);k+=p.length}return {out,intero};
}
/** L'indirizzo da mandare: porta da una a dodici lettere. base: la pagina di chi scrive (o l'app). */
export async function scriviCollegamento(base,lista,{firma='',scritto=''}={}){
 const buoni=lista.map(b=>lettera({...b,firma,scritto})).filter(Boolean).slice(0,PACCHETTO);if(!buoni.length)throw Error('nessuna lettera');
 const righe=[{v:1,n:buoni.length,f:buoni[0].firma,s:buoni[0].scritto},...buoni.map(b=>[b.testo,b.disegno,b.quando,b.codice])].map(x=>conRiprova(x)+'\n').join(''),dati=new TextEncoder().encode(righe);
 // il primo segno dice com'è fatto il resto: 1 = stretto, 0 = così com'è (per un browser che non sa stringere)
 const pacco=typeof CompressionStream==='function'?'1'+inCodice((await passa(dati,new CompressionStream('deflate-raw'))).out):'0'+inCodice(dati);
 return new URL('./#lettera='+pacco,base).href;
}
/**
 * Rilegge un collegamento: {lettere, guasto}. guasto: '' se è tutto intero, 'meta' se è arrivato tagliato (e qualche lettera può esserci lo stesso),
 * 'rotto' se non si capisce, 'nuovo' se l'ha scritto un'app più nuova di questa, 'browser' se questo browser è troppo vecchio per aprirlo.
 */
export async function leggiCollegamento(ancora){
 const pacco=(/^#?lettera=([0-9A-Za-z]*)/.exec(ancora||'')||[])[1]||'',niente=guasto=>({lettere:[],guasto});
 if(pacco.length<2)return niente('meta');if(pacco.length>TROPPO)return niente('rotto');if(!/^[01]/.test(pacco))return niente(/^[2-9]/.test(pacco)?'nuovo':'rotto');
 let dati;try{dati=daCodice(pacco.slice(1))}catch{return niente('rotto')}
 if(pacco[0]==='1'){if(typeof DecompressionStream!=='function')return niente('browser');try{dati=(await passa(dati,new DecompressionStream('deflate-raw'))).out}catch{return niente('browser')}}
 const righe=new TextDecoder().decode(dati).split('\n'),testa=rileggi(righe[0]);
 if(!testa||typeof testa.v!=='number')return niente(righe.length<2?'meta':'rotto');if(testa.v>1)return niente('nuovo');
 const attesi=Math.min(PACCHETTO,Math.max(1,testa.n|0)),lettere=[];
 for(const r of righe.slice(1,1+PACCHETTO)){const x=rileggi(r),b=Array.isArray(x)&&lettera({testo:x[0],disegno:x[1],quando:x[2],codice:x[3],firma:testa.f,scritto:testa.s});if(b)lettere.push(b)}
 return {lettere,guasto:lettere.length>=attesi?'':lettere.length||righe.length<=attesi+1?'meta':'rotto'};
}

// ---- la memoria del telefono
export function leggiLista(){
 try{const j=JSON.parse(localStorage.getItem(CHIAVE)),l=Array.isArray(j?.lista)?j.lista:[];
  return l.map(x=>{const b=lettera(x);return b&&{...b,arrivato:istante(x.arrivato),letto:istante(x.letto),dopo:dataVera(x.dopo)?x.dopo:''}}).filter(Boolean)}catch{return []}
}
export function salvaLista(lista){try{localStorage.setItem(CHIAVE,JSON.stringify({v:1,lista}));return true}catch{return false}}
const uguali=(a,b)=>['testo','disegno','quando','firma'].every(k=>a[k]===b[k]);
/**
 * Mette via le lettere appena arrivate: {lista, nuove, gia}. La stessa lettera non entra due volte (il codice). Se non è ancora stata aperta vale
 * l'ultima versione, così chi scrive può correggerla; se è già stata letta ed è cambiata, è una lettera nuova e quella di prima resta nel cassetto.
 */
export function mettiVia(lista,arrivate,adesso=new Date().toISOString()){
 const out=lista.map(b=>({...b})),nuove=[],gia=[];
 for(const a of arrivate){
  const sue=out.filter(b=>b.codice===a.codice||b.codice.startsWith(a.codice+'0')),stessa=sue.find(b=>uguali(a,b)),chiusa=sue.find(b=>!b.letto);
  if(stessa){if(a.letto&&!stessa.letto)stessa.letto=a.letto;(stessa.letto?gia:nuove).push(stessa.codice);continue}
  if(chiusa){Object.assign(chiusa,a,{codice:chiusa.codice,dopo:''});nuove.push(chiusa.codice);continue}
  let codice=a.codice;while(out.some(b=>b.codice===codice))codice+='0';
  out.push({...a,codice,arrivato:a.arrivato||adesso,letto:a.letto||'',dopo:''});nuove.push(codice);
 }
 // se un giorno fossero troppe se ne vanno le più vecchie già lette, mai una chiusa
 for(let via=out.length-TANTI;via>0;via--){const i=out.findIndex(b=>b.letto);if(i<0)break;out.splice(i,1)}
 return {lista:out,nuove,gia};
}
/** Quelle da aprire oggi, dalla prima che doveva arrivare. Chi ha una data aspetta il suo giorno; se quel giorno è passato arriva lo stesso. */
export const daAprire=(lista,oggi)=>lista.filter(b=>!b.letto&&(!b.quando||b.quando<=oggi)).sort((a,b)=>(a.quando||a.arrivato).localeCompare(b.quando||b.arrivato));
/** Quelle che papà può vedere nel cassetto: le lette e quelle da aprire, dalla più recente. Di quelle che devono ancora arrivare non si dice niente. */
export const nelCassetto=(lista,oggi)=>[...daAprire(lista,oggi).reverse(),...lista.filter(b=>b.letto).sort((a,b)=>b.letto.localeCompare(a.letto))];
/** Cambia una lettera già messa via (letta, rimandata). Rilegge la memoria prima di scrivere: l'app può essere aperta in due posti. */
export function segna(codice,cosa){const lista=leggiLista(),b=lista.find(x=>x.codice===codice);if(!b)return false;Object.assign(b,cosa);return salvaLista(lista)}
/** Il giorno scritto sulla lettera: quello in cui si apriva, altrimenti quello in cui è stata scritta o è arrivata. */
export const giornoDi=b=>b.quando||b.scritto||(b.arrivato||'').slice(0,10);
