// Gli appuntamenti che possono muovere la borsa: il riquadro «Questa settimana» della pagina Oggi, l'elenco dei mesi dopo in fondo ai Giri e,
// nella scheda di un conto, la riga sui dividendi. Le date le prepara il programma della gara (arena/appuntamenti.py); qui si sceglie solo che cosa
// mostrare oggi, perché l'app si apre anche nei giorni in cui non arrivano dati nuovi.
import {records,str,num,format,date,money,nice} from './dati.js';
import {h,button,panel,details,titolo} from './ui.js';
import {source,localURL,fixture} from './sorgente.js';

/** Il giorno di oggi a Roma («2027-01-04»), anche se il telefono è in un altro fuso. */
export const oggiRoma=(t=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(t);
const piu=(iso,n)=>new Date(Date.parse(iso+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
const valide=x=>records(x).filter(v=>/^\d{4}-\d{2}-\d{2}$/.test(v.data)&&str(v.cosa,''));
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1);
/** «Oggi, alle 14:30», «Domani», «Lunedì 18 gennaio»; dentro l'elenco di un mese basta «Lunedì 18». */
function quando(v,oggi,nelMese=false){
 const d=date(v.data,'long').replace(/ 1 /,' 1° ');
 return (v.data===oggi?'Oggi':v.data===piu(oggi,1)?'Domani':nelMese?d.replace(/ \S+$/,''):d)+(str(v.ora,'')?', alle\u00a0'+v.ora:'');
}
/** Che cosa mostrare oggi, al massimo quattro voci: quello che resta di questa settimana e, se c'è posto, la prossima. Se sono troppe restano le più
 *  importanti. È lo stesso conto di «scegli» in arena/appuntamenti.py: le prove controllano che diano la stessa risposta per tutto l'anno. */
export function scegli(voci,oggi,massimo=4){
 const giorno=(new Date(oggi+'T12:00:00Z').getUTCDay()+6)%7,fine=piu(oggi,6-giorno),dopo=piu(oggi,13-giorno),utili=voci.filter(v=>v.data>=oggi);
 const migliori=(x,quante)=>x.map((v,i)=>({v,i})).sort((a,b)=>(num(b.v.peso)||0)-(num(a.v.peso)||0)||a.i-b.i).slice(0,quante).sort((a,b)=>a.i-b.i).map(y=>y.v);
 const questa=migliori(utili.filter(v=>v.data<=fine),massimo);
 return {questa,prossima:migliori(utili.filter(v=>v.data>fine&&v.data<=dopo),massimo-questa.length),poi:utili.find(v=>v.data>dopo)};
}
const lista=(voci,oggi,nelMese=false)=>h('ul','agenda'+(nelMese?' is-mese':''),voci.map(v=>h('li','agenda-voce'+(v.data===oggi?' is-oggi':''),
 h('span','agenda-quando',quando(v,oggi,nelMese)),h('b',null,v.cosa),nelMese?null:h('span','agenda-perche',str(v.perche,'')))));

let vaiAiMesi=false;     // «Le date dei prossimi mesi» porta in fondo alla pagina Giri, con l'elenco già aperto
/** Il riquadro della pagina «Oggi». Senza appuntamenti nei dati non c'è. */
export function settimana(data){
 const oggi=oggiRoma(),{questa,prossima,poi}=scegli(valide(data?.appuntamenti),oggi);if(!questa.length&&!prossima.length&&!poi)return null;
 const box=panel(questa.length||!prossima.length?'Questa settimana':'La prossima settimana','Che cosa può muovere la borsa, e perché.');box.classList.add('agenda-panel');
 if(questa.length)box.append(lista(questa,oggi));
 if(prossima.length)box.append(...(questa.length?[h('h3',null,'La prossima settimana')]:[]),lista(prossima,oggi));
 if(!questa.length&&!prossima.length)box.append(h('p','story','Settimana tranquilla: nessun appuntamento importante. Il prossimo è questo.'),lista([poi],oggi));
 box.append(button('Le date dei prossimi mesi','show-more-btn',()=>{vaiAiMesi=true;location.hash='#giri'}));
 return box;
}

let lungo=null;
/** L'elenco di tutto l'anno: si scarica una volta sola, quando qualcuno lo apre. */
const carica=()=>lungo||(lungo=(async()=>{
 for(const base of fixture?[]:[source,localURL])try{const r=await fetch(new URL('appuntamenti.json',base),{cache:'no-store'}),j=r.ok?await r.json():null;if(j?.versione===2&&valide(j.appuntamenti).length)return valide(j.appuntamenti)}catch{}
 throw Error('elenco non disponibile');
})().catch(e=>{lungo=null;throw e}));
const aperti=new Map();     // i mesi che chi legge ha aperto o chiuso: restano così anche quando arrivano dati nuovi
function mesi(box,voci,oggi,nota){
 const per=new Map();for(const v of voci)if(v.data>=oggi){const k=v.data.slice(0,7);if(!per.has(k))per.set(k,[]);per.get(k).push(v)}
 box.replaceChildren(...(nota?[h('p','note',nota)]:[]),...[...per].map(([k,x],i)=>{const d=details('mese-'+k,date(k,'month')+' · '+x.length+(x.length===1?' data':' date'),lista(x,oggi,true));d.open=aperti.get(k)??!i;d.addEventListener('toggle',()=>aperti.set(k,d.open));return d}));
}
/** In fondo alla pagina «Giri». Senza rete restano i due mesi che l'app ha già. */
export function prossimiMesi(data){
 const vicini=valide(data?.appuntamenti),oggi=oggiRoma();if(!vicini.some(v=>v.data>=oggi))return null;
 const corpo=h('div'),det=h('details','panel more agenda-mesi',h('summary',null,titolo('Le date dei prossimi mesi')),
  h('p','panel-sub','Solo date già annunciate: possono ancora cambiare. Le più vicine sono anche nel foglio delle AI, uguali per tutte.'),corpo);det.id='appuntamenti';
 det.addEventListener('toggle',()=>{if(!det.open||det.dataset.caricato)return;det.dataset.caricato='1';mesi(corpo,vicini,oggi);
  carica().then(x=>mesi(corpo,x,oggi)).catch(()=>{delete det.dataset.caricato;mesi(corpo,vicini,oggi,'Per ora ci sono solo i prossimi due mesi: con la rete si vede tutto l’anno.')})});
 if(vaiAiMesi){vaiAiMesi=false;det.open=true;setTimeout(()=>{det.scrollIntoView({block:'start',behavior:'instant'});det.querySelector('summary').focus({preventScroll:true})})}
 return det;
}

/** Nella scheda di un conto: i dividendi in arrivo entro sette giorni sui titoli che ha e quelli incassati negli ultimi quattro.
 *  Il giorno dello stacco il prezzo scende: senza questa riga sembra una perdita. */
export function dividendi(p,data,ccy){
 const oggi=oggiRoma(),suoi=new Set(records(p.posizioni).map(x=>x.simbolo)),righe=[];
 const presi=records(p.movimenti).filter(m=>m.tipo==='dividendo'&&num(m.netto)>0&&m.data<=oggi&&m.data>=piu(oggi,-4)),frase=(d,resto)=>righe.push(h('p','note agenda-nota',quando({data:d},oggi)+' '+resto));
 for(const v of valide(data?.appuntamenti)){if(v.tipo!=='stacco'||v.data<oggi||v.data>piu(oggi,7))continue;
  const t=records(v.titoli).filter(x=>suoi.has(x.simbolo)&&!presi.some(m=>m.simbolo===x.simbolo&&m.data===v.data));if(!t.length)continue;
  const quanto=x=>num(x.importo)===null?'':format(x.importo,4)+(x.valuta==='EUR'?' €':x.valuta==='USD'?' dollari':' '+str(x.valuta,''));
  frase(v.data,(t.length===1?t[0].nome+' stacca il dividendo'+(quanto(t[0])?': '+quanto(t[0])+' per azione':''):elenco(t.map(x=>x.nome+(quanto(x)?' ('+quanto(x)+' per azione)':'')))+' staccano il dividendo')+'. '+str(v.perche,''))}
 for(const m of presi)frase(m.data,nice(m.simbolo,data,m.nome)+' ha staccato il dividendo: '+money(m.netto,ccy)+' netti sono già sul conto. Per questo il titolo vale un po’ meno, ma non è una perdita.');
 return righe;
}
