// Il riquadro «La corsa» nella pagina «Oggi»: un'anteprima leggera (il disegno piatto, fermo sull'ultimo giorno), il tasto per far partire la corsa e
// i tre passi per guardarla in TV. Il disegno arriva solo quando il riquadro sta per entrare nello schermo: l'app si apre come prima.
import {records,date,num,articolo} from '../dati.js';
import {h,link,button,panel,details,svg} from '../ui.js';

const AVVIA='M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2Z';
/** L'indirizzo della pagina per la TV: accanto a questa, oppure sul sito da cui l'app legge i dati (dentro l'APK questa pagina non ha un indirizzo da dare). */
export function indirizzoTv(){
 const dentro=!!(window.Android&&typeof Android.shareImage==='function'),base=String(window.APP_CONFIG?.datiArena||'').trim();
 try{if((dentro||!/^https?:$/.test(location.protocol))&&/^https?:/.test(base))return new URL('arena/tv/',base.replace(/\/?$/,'/')).href}catch{/* indirizzo scritto male: vale quello di qui */}
 return new URL('./tv/',location.href.split(/[?#]/)[0]).href;
}
function guardaInTv(){
 const url=indirizzoTv(),corto=url.replace(/^https?:\/\//,'').replace(/\/$/,''),esito=h('span','tv-esito');esito.setAttribute('role','status');
 const copia=button('Copia l’indirizzo','show-more-btn tv-copia',async()=>{
  try{await navigator.clipboard.writeText(url);esito.textContent='Copiato.'}
  catch{const t=h('textarea');t.value=url;t.style.cssText='position:fixed;opacity:0';document.body.append(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{/* niente copia: resta scritto sopra */}t.remove();esito.textContent=ok?'Copiato.':'Non riesco a copiarlo: è scritto qui sopra.'}
  setTimeout(()=>esito.textContent='',4000)});
 const apri=link(url,'primary tv-apri','Apri la pagina della TV');apri.target='_blank';apri.rel='noopener';
 return details('guarda-tv',[svg('prev-icon','0 0 24 24','M3 5h18v12H3ZM8 21h8M12 17v4'),h('span','tv-titolo','Guarda in TV')],
  h('ol','steps tv-passi',
   h('li',null,h('b',null,'Apri la pagina della TV'),' con il tasto qui sotto e gira il telefono di lato.'),
   h('li',null,h('b',null,'Fai scendere la tendina in alto'),' e tocca «Trasmetti» (sui Samsung si chiama «Smart View»).'),
   h('li',null,h('b',null,'Scegli la tua TV.'),' Poi non si tocca più niente: la pagina va avanti da sola.')),
  apri,h('p','hint tv-altro','TV e telefono devono usare lo stesso Wi-Fi. Se la TV ha Internet si può fare senza telefono: apri il suo browser e scrivi questo indirizzo.'),h('p','tv-indirizzo',corto),h('div','inline',copia,esito),
  h('p','hint','Dal computer: apri lo stesso indirizzo in Chrome, poi i tre puntini in alto a destra e «Trasmetti».'));
}

/** Il riquadro. Restituisce null se quella sfida non ha ancora neanche un giorno. */
export function racePanel(l,players,data){
 const giorni=new Set(records(players).flatMap(p=>Array.isArray(p.curva)?p.curva.filter(x=>Array.isArray(x)&&num(x[1])!==null).map(x=>x[0]):[])),primo=[...giorni].sort()[0];if(!primo)return null;
 const solo=giorni.size<2,dal=articolo('dal',date(primo,'long').split(' ').slice(1).join(' ')),box=panel('La corsa',solo?'Tutte ai blocchi di partenza: dal secondo giorno di borsa qui si rivede la gara.':(l.obiettivo==='soldi'
  ?'Tutta la gara '+dal+' a oggi. Chi sta sopra l’acqua guadagna, chi sta sotto perde.':'Tutta la gara '+dal+' a oggi. Chi sta sopra l’acqua batte il mercato.'));
 box.classList.add('corsa-panel');
 const tela=h('canvas','corsa-anteprima'),porta=link('#corsa','corsa-porta',tela,h('span','primary corsa-via',svg('prev-icon','0 0 24 24',AVVIA),h('span',null,solo?'Guarda la partenza':'Fai partire la corsa')));tela.setAttribute('aria-hidden','true');
 box.append(porta,guardaInTv());
 let fatto=0;
 async function disegna(){
  const w=Math.round(porta.clientWidth);if(!porta.isConnected||w<2||w===fatto)return;fatto=w;
  try{
   const [{preparaCorsa,perScena},{creaScena}]=await Promise.all([import('./dati_corsa.js'),import('./piatta.js')]),c=preparaCorsa(l,players,data.nomi);if(!c||!porta.isConnected)return;
   const s=creaScena({canvas:tela,dati:perScena(c.dati),opzioni:{calma:true,contrasto:document.documentElement.dataset.contrast==='high',piede:74}});
   s.ridimensiona(w,Math.round(porta.clientHeight),Math.min(2,window.devicePixelRatio||1));s.disegna(c.giorni.length-1,0);tela.classList.add('is-pronta');
  }catch{/* senza anteprima resta il tasto, che è quello che conta */}
 }
 // si disegna quando sta per comparire, e di nuovo se cambia la larghezza
 const guarda=new IntersectionObserver(v=>{if(v.some(x=>x.isIntersecting)){guarda.disconnect();new ResizeObserver(()=>{void disegna()}).observe(porta)}},{rootMargin:'400px'});guarda.observe(porta);
 return box;
}
