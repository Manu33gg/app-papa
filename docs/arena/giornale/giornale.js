// La pagina del giornale (#giornale, oppure #giornale/2026-12): legge il numero, prepara il foglio e i tasti «Stampa» e «Manda», mostra i numeri vecchi.
// Si scarica solo quando qualcuno la apre: la chiama edicola.js.
import {records,str,date} from '../dati.js';
import {h,link,button,panel,svg} from '../ui.js';
import {source,localURL,fixture} from '../sorgente.js';
import {foglio,disegnaTutto} from './foglio.js';

const LARGO='(min-width: 1000px)',STILI=[['carta.css','all'],['colonna.css','screen and (max-width: 999.98px)'],['a4.css','print, '+LARGO],['pagina.css','all']];
const SEGNI={stampa:'M7 9V3h10v6M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M7 14h10v7H7Z',manda:'M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6'};
const segno=n=>svg('prev-icon','0 0 24 24',SEGNI[n],{'stroke-width':2.2});
export const inApk=()=>!!(window.Android&&typeof Android.shareImage==='function');
let stili=null;
/** I fogli di stile arrivano con il giornale. L'A4 vale sugli schermi larghi e sempre in stampa, anche dal telefono. */
const caricaStili=()=>stili||=Promise.all(STILI.map(([f,media])=>new Promise((ok,no)=>{const l=document.createElement('link');l.rel='stylesheet';l.media=media;l.href=new URL('./'+f,import.meta.url).href;l.onload=ok;l.onerror=()=>{stili=null;no(Error(f))};document.head.append(l)})));

/** Un file di data/arena/giornale/: quello pubblicato e, se manca la rete, quello che l'app ha dentro. */
async function leggi(nome){
 for(const base of fixture?[]:source.href===localURL.href?[source]:[source,localURL])try{const r=await fetch(new URL('giornale/'+nome+'.json',base),{cache:'no-cache'}),j=r.ok?await r.json():null;if(j?.versione===2)return j}catch{/* si prova l'altro */}
 return null;
}
const aperti=new Map();        // i fogli già pronti: quando arrivano dati nuovi la pagina non lampeggia

/** Riempie `posto` con il numero di quel mese (vuoto: l'ultimo uscito). `ultimo`: quello che dice arena.json. */
export async function apri(posto,mese,ultimo,dico){
 const [indice]=await Promise.all([leggi('indice'),caricaStili()]),numeri=records(indice?.numeri),quale=/^\d{4}-\d{2}$/.test(mese)?mese:str(numeri[0]?.mese,str(ultimo?.mese,''));
 const n=aperti.get(quale)?.n||(quale?await leggi(quale):null);
 if(!n)throw Error('manca');
 const f=aperti.get(quale)?.f||foglio(n);if(!aperti.has(quale)){aperti.set(quale,{n,f});await disegnaTutto(f)}
 if(!posto.isConnected)return;
 const manda=button(null,'share-btn',()=>mandaImmagine(n,f,manda,dico)),stampa=button(null,'share-btn',()=>print());manda.append(segno('manda'),h('span',null,'Manda'));stampa.append(segno('stampa'),h('span',null,'Stampa'));
 manda.setAttribute('aria-label','Manda la prima pagina come immagine');stampa.setAttribute('aria-label','Stampa la prima pagina su un foglio A4');
 const altri=numeri.length>1?panel('Tutti i numeri'):null;
 if(altri){altri.classList.add('gz-altri');altri.append(h('ul','gz-numeri',numeri.map(x=>{const a=link('#giornale/'+x.mese,null,h('span',null,date(x.mese,'month')+' · numero '+x.numero),h('b',null,x.titolo));if(x.mese===quale)a.setAttribute('aria-current','page');return h('li',null,a)})))}
 const tavolo=h('div','gz-tavolo',f);
 posto.replaceChildren(h('div','gz-barra',link('#mesi','back','‹ Mesi'),h('div','gz-tasti',inApk()?null:stampa,manda)),tavolo,...(altri?[altri]:[]));
 misura(tavolo,f);
}
/** Sul PC il foglio si ingrandisce con il testo scelto nell'app, finché sta nella finestra. */
let occhio=null;
function misura(tavolo,f){
 const fai=()=>{if(!f.isConnected){occhio?.disconnect();return}const testo=parseFloat(getComputedStyle(document.documentElement).fontSize)||18;f.style.setProperty('--gz-zoom',Math.min(tavolo.clientWidth/794,testo*.0705).toFixed(3))};
 occhio?.disconnect();occhio=new ResizeObserver(fai);occhio.observe(tavolo);occhio.observe(document.querySelector('.brand-title')||tavolo);fai();
}
async function mandaImmagine(n,f,tasto,dico){
 if(tasto.disabled)return;tasto.disabled=true;dico('Preparo l’immagine della prima pagina…');
 try{const {mandaFoglio}=await import('./immagine.js');await mandaFoglio(n,f,dico)}catch{dico('L’immagine non è riuscita. Riprova'+(inApk()?'.':', oppure usa «Stampa».'))}finally{tasto.disabled=false}
}
