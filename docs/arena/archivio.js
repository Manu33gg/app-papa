// I mesi passati. arena.json ha solo quello che si vede appena si apre una pagina; il resto (giri, movimenti, previsioni) sta in un file per mese,
// data/arena/mesi/AAAA-MM-….json, scritto dal programma della gara (arena/mesi.py) e scaricato solo quando si tocca il tasto.
import {source,fixture} from './sorgente.js';
import {date,format} from './dati.js';
import {h,button} from './ui.js';

const presi=new Map();
/** Il file di un mese, per esempio mese('2027-03','giri'). Resta in memoria finché non arrivano dati nuovi. */
export function mese(quale,che){
 const nome=quale+'-'+che;if(presi.has(nome))return presi.get(nome);
 const p=(async()=>{if(fixture)throw Error('esempio');const r=await fetch(new URL('mesi/'+nome+'.json',source),{cache:'no-cache'});if(!r.ok)throw Error(String(r.status));
  const j=await r.json();if(j?.mese!==quale)throw Error('vuoto');return j})();
 presi.set(nome,p);p.catch(()=>presi.delete(nome));return p;
}
/** Con i dati nuovi anche il mese in corso può essere cambiato: si rilegge alla prossima apertura. */
export const dimentica=()=>presi.clear();
export const nomeMese=m=>date(m,'month').toLowerCase();
const RETE='Per leggere i mesi passati serve la rete. Riprova fra poco.';

/** Il tasto che aggiunge un mese alla volta, dal più recente. `mesi`: [['2027-03',84],…]; `testo(mese, quanti)`: che cosa c'è scritto sul tasto;
 *  `mostra(file, mese)`: disegna il mese letto; `subito()`, se c'è, mostra al primo tocco quello che l'app ha già. Finiti i mesi il tasto sparisce.
 *  Restituisce i pezzi da mettere nella pagina: [tasto, nota], oppure niente se non c'è altro da mostrare. */
export function mesiPrima(mesi,che,testo,mostra,subito){
 const resto=(Array.isArray(mesi)?mesi:[]).filter(x=>Array.isArray(x)&&/^\d{4}-\d{2}$/.test(x[0]));if(!resto.length||fixture)return [];
 const nota=h('p','note');nota.hidden=true;nota.setAttribute('role','status');
 const scrivi=()=>{tasto.textContent=testo(nomeMese(resto[0][0]),format(resto[0][1],0))};
 const tasto=button('','show-more-btn',async()=>{
  if(tasto.getAttribute('aria-busy'))return;tasto.setAttribute('aria-busy','true');nota.hidden=true;subito?.();
  try{const [m]=resto[0],j=await mese(m,che);if(!tasto.isConnected)return;mostra(j,m);resto.shift();if(resto.length)scrivi();else tasto.remove()}
  catch{nota.textContent=RETE;nota.hidden=false}finally{tasto.removeAttribute('aria-busy')}
 });
 scrivi();return [tasto,nota];
}
