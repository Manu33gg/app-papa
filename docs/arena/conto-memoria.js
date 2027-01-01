// Dove sta «Il tuo conto»: la memoria del telefono, i listini letti dal sito, l'ora giusta e la copia in un file. Il conto non va mai al sito né alle AI:
// da qui partono solo letture. I conti li fa conto-motore.js, le pagine conto.js.
import * as M from './conto-motore.js';

const CHIAVE='arena-conto',PRIMA='arena-conto-prima',BREVE='arena-conto-breve',VECCHI=20,TROPPO=3e6;
const testoBreve=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,n):'',giorno=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)?x:'',numero=x=>typeof x==='number'&&Number.isFinite(x);

// ---- la memoria del telefono
/** Com'è finito un conto vecchio, in poche righe. */
const vecchio=x=>x&&numero(x.valore)&&numero(x.pct)?{dal:giorno(x.dal),al:giorno(x.al),valore:x.valore,pct:x.pct,operazioni:numero(x.operazioni)?x.operazioni:0,battute:(Array.isArray(x.battute)?x.battute:[]).slice(0,6).map(n=>testoBreve(n,20)).filter(Boolean)}:null;
const vecchi=x=>(Array.isArray(x)?x:[]).map(vecchio).filter(Boolean).slice(0,VECCHI);
/** Da un testo salvato: {conto, vecchi, frase} oppure {guaio: 'nuovo'|'rotto'}. */
function capisci(testo){
 let j;try{j=JSON.parse(testo)}catch{return {guaio:'rotto'}}
 if(!j||typeof j!=='object'||typeof j.v!=='number')return {guaio:'rotto'};if(j.v>M.VERSIONE)return {guaio:'nuovo'};
 const conto=j.conto?M.rileggi(j.conto):null;if(j.conto&&!conto)return {guaio:'rotto'};
 return {conto,vecchi:vecchi(j.vecchi),frase:giorno(j.frase)};
}
const prendi=k=>{try{return localStorage.getItem(k)}catch{return null}},vuoto=()=>({conto:null,vecchi:[],frase:'',guaio:''});
let scorta=null,testo=null,pronta=null;       // la scorta: se il telefono non lascia salvare, il conto vale finché l'app resta aperta
/** {conto, vecchi, frase, guaio}. «guaio»: 'nuovo' (salvato da un'app più nuova: non si tocca), 'ripreso' (quello salvato era rovinato, questo è di un giorno prima),
 *  'perso' (rovinati tutti e due). Si rilegge solo se è cambiato, anche da un'altra finestra. */
export function leggi(){
 if(scorta)return scorta;
 const ora=prendi(CHIAVE);if(pronta&&ora===testo)return pronta;
 let s=vuoto();
 if(ora!==null){
  const x=capisci(ora);if(!x.guaio)s={...s,...x};
  else if(x.guaio==='nuovo')s.guaio='nuovo';
  else{const p=prendi(PRIMA),y=p===null?{guaio:'rotto'}:capisci(p);s=y.guaio?{...s,guaio:'perso'}:{...s,...y,guaio:'ripreso'}}
 }
 testo=ora;return pronta=s;
}
/** Salva. Quando cambia seduta la versione di prima resta da parte: se un giorno quella buona si rovina, si riparte da lì. Falso se il telefono non lascia salvare. */
export function salva(s){
 if(s.guaio==='nuovo')return false;
 const nuovo=JSON.stringify({v:M.VERSIONE,conto:s.conto,vecchi:s.vecchi.slice(0,VECCHI),...(s.frase?{frase:s.frase}:{})}),adesso={conto:s.conto,vecchi:s.vecchi,frase:s.frase||'',guaio:''};
 const metti=()=>localStorage.setItem(CHIAVE,nuovo);
 try{
  const c=prendi(CHIAVE),x=c===null?null:capisci(c);
  if(x?.conto&&x.conto.fatto!==s.conto?.fatto)try{localStorage.setItem(PRIMA,c)}catch{}
  try{metti()}catch{localStorage.removeItem(PRIMA);metti()}      // memoria piena: la copia di prima è la cosa meno importante
  testo=nuovo;pronta=adesso;scorta=null;return true;
 }catch{scorta=adesso;return false}
}
/** Due righe per la pagina «Oggi»: quanto valeva il conto l'ultima volta che è stato aperto. Così lì non serve caricare il motore. */
export function segnaBreve(x){try{if(x)localStorage.setItem(BREVE,JSON.stringify(x));else localStorage.removeItem(BREVE)}catch{}}

// ---- l'ora: se quella del telefono è sbagliata vale quella del sito
let scarto=0,certo=false;
/** Legge l'ora dalla risposta del sito: «Date» o, dentro le APK che non lo vedono, la scadenza meno la durata. La risposta può essere rimasta ferma per strada
 *  («Age»; dalla scadenza non si sa quanto: si dà un'ora di margine). L'ora vera sta fra `da` e `a`, e l'orologio del telefono si corregge solo se ne è fuori di più di due minuti:
 *  tirarlo indietro per sbaglio darebbe a un ordine un prezzo già visto. */
export function sentiOra(risposta,adesso=Date.now()){
 const h=n=>risposta.headers?.get(n)||'';if(h('X-Arena-Copia')==='1')return;
 const dura=Number(/max-age=(\d+)/.exec(h('Cache-Control'))?.[1]||NaN)*1000,data=Date.parse(h('Date')),da=Number.isFinite(data)?data:Date.parse(h('Expires'))-dura;if(!Number.isFinite(da))return;
 const a=da+(Number.isFinite(data)?(Number(h('Age'))||0)*1000:Math.max(dura,36e5));scarto=adesso<da-12e4?da-adesso:adesso>a+12e4?a-adesso:0;certo=true;
}
/** Che ore sono davvero, per quanto se ne sa: mai prima dell'ultima pubblicazione dei dati. {t, certa, scarto} */
export const oraVera=(pubblicati='',adesso=Date.now())=>({t:Math.max(adesso+scarto,Date.parse(pubblicati)||0),certa:certo,scarto});
export const scordaOra=()=>{scarto=0;certo=false};

// ---- i listini
const finiti=new Map();         // i mesi passati non cambiano più: si leggono una volta sola per ogni apertura dell'app
/** Quali mesi servono: da quello prima dell'ultima seduta fissata in poi; per un conto nuovo gli ultimi due, per vedere com'è andato ogni titolo. */
export function mesiCheServono(mesi,conto){
 const buoni=[...new Set((Array.isArray(mesi)?mesi:[]).filter(m=>typeof m==='string'&&/^\d{4}-\d\d$/.test(m)))].sort(),dal=conto?.fatto?conto.fatto.slice(0,7):'9999',primo=buoni.filter(m=>m<=dal).length-1;
 return buoni.slice(Math.max(0,Math.min(primo-1,buoni.length-2)));
}
/** Legge i listini di quei mesi dal primo indirizzo che risponde (quello dei dati, poi la copia dentro l'app). Un mese che non arriva manca e basta: se ne accorge il motore. */
export async function leggiListini(mesi,indirizzi,scarica=fetch){
 const uno=async(mese,ultimo)=>{
  if(!ultimo&&finiti.has(mese))return finiti.get(mese);
  for(const da of indirizzi)try{
   const u=new URL('listino-'+mese+'.json',da);if(ultimo)u.searchParams.set('_',Date.now().toString());
   const r=await scarica(u,{cache:ultimo?'no-store':'no-cache',signal:AbortSignal.timeout?.(12000)});if(!r.ok)continue;
   if(da===indirizzi[0])sentiOra(r);const j=await r.json();if(!M.listinoBuono(j)||j.mese!==mese)continue;
   if(!ultimo)finiti.set(mese,j);return j;
  }catch{}
  return null;
 };
 return (await Promise.all(mesi.map((m,i)=>uno(m,i===mesi.length-1)))).filter(Boolean);
}

// ---- la copia in un file, per cambiare telefono
export const TIPO='copia-conto-arena';
/** Il contenuto del file: il conto di adesso e i conti di prima. */
export const componi=(s,adesso=new Date())=>({tipo:TIPO,versione:M.VERSIONE,app:'Arena AI',creata:adesso.toISOString(),conto:s.conto,vecchi:s.vecchi});
/** Rilegge un file: {copia: {creata, conto, vecchi}} se va bene, {errore} con parole semplici se no. */
export function rileggiFile(t){
 const no='Questo file non è una copia del conto. Cerca quello che si chiama «arena-conto».';let j;
 if(typeof t!=='string'||t.length>TROPPO)return {errore:no};
 try{j=JSON.parse(t.replace(/^\uFEFF/,''))}catch{return {errore:no}}
 if(!j||typeof j!=='object'||j.tipo!==TIPO||typeof j.versione!=='number')return {errore:no};
 if(j.versione>M.VERSIONE)return {errore:'Questa copia è stata fatta con un’app più nuova. Aggiorna l’app e riprova.'};
 const conto=j.conto?M.rileggi(j.conto):null;if(j.conto&&!conto)return {errore:'Questa copia si è rovinata: il conto non si legge.'};
 const prima=vecchi(j.vecchi);if(!conto&&!prima.length)return {errore:'In questa copia non c’è niente da riprendere.'};
 return {copia:{creata:Number.isFinite(Date.parse(j.creata))?j.creata:'',conto,vecchi:prima}};
}
