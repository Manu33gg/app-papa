// «Al bar» in grande (#bar), sopra l'app e a tutto schermo: la scena, lo scontrino e una vignetta per ogni battuta, tutte insieme. Qui niente si muove e niente ha fretta:
// si legge con calma, anche con il testo grande. Si carica solo quando papà la apre.
import {h,button} from '../ui.js';
import {leggiSerata,caricaDisegno,dipingi,scontrino,mandaImmagine,segno,sera,FORMATI,CREDITI} from './riquadro.js';

let stile=null;
const caricaStile=()=>stile||=new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./grande.css',import.meta.url).href;l.onload=ok;l.onerror=()=>{stile=null;ok()};document.head.append(l)});

/** Il mezzo busto di una: 300×300 punti, disegnati grandi quanto serve. */
function busto(m,c,parla,verso){
 const tela=h('canvas','bg-busto');tela.setAttribute('aria-hidden','true');
 tela.disegna=()=>{const w=tela.clientWidth;if(!w)return;const n=Math.round(w*Math.min(3,Math.max(1,window.devicePixelRatio||1)));if(tela.width===n&&tela.dataset.fatto)return;tela.width=tela.height=n;tela.dataset.fatto='1';
  const g=tela.getContext('2d');g.setTransform(n/300,0,0,n/300,n/2,n/2);m?.personaggio(g,c.id,{umore:c.umore,parla,verso})};
 return tela;
}
const perche=c=>h('p','bg-perche',h('b',null,c.stato+'.'),c.perche?' '+c.perche.charAt(0).toUpperCase()+c.perche.slice(1)+'.':null);

/** Apre la pagina. Restituisce {chiudi(), aggiorna(data)}, oppure null se nei dati la serata non c'è. */
export async function apriBar({data,players,suChiudi=()=>{},dico=()=>{}}){
 const s=leggiSerata(data,players);if(!s)return null;
 const [m]=await Promise.all([caricaDisegno().catch(()=>null),caricaStile()]);
 const manda=button(null,'share-btn',()=>mandaImmagine(s,manda,dico)),chiudi=button(null,'bg-chiudi',()=>suChiudi()),titolo=h('h1','bg-titolo','Al bar');titolo.id='barTitolo';titolo.tabIndex=-1;
 manda.append(segno('manda'),h('span',null,'Manda'));manda.setAttribute('aria-label','Manda le battute del bar come immagine');chiudi.append(segno('chiudi'),h('span',null,'Chiudi'));chiudi.setAttribute('aria-label','Chiudi il bar');
 const tela=h('canvas','bg-scena'),busti=[],parlano=new Set(s.battute.map(b=>b.id)),zitte=Object.values(s.chi).filter(c=>!parlano.has(c.id));
 tela.setAttribute('role','img');tela.setAttribute('aria-label','Il bar disegnato: le quattro AI attorno al tavolino e la Scimmia dietro al bancone.');
 const vignette=h('ol','bg-vignette',s.battute.map((b,i)=>{const t=busto(m,b,true,i%2?-1:1);busti.push(t);const v=h('li','bg-vignetta'+(i%2?' is-destra':''),t,h('div','bg-parole',h('div','bg-fumetto',h('b','bar-chi',b.nome),h('p','bar-detto',b.testo)),perche(b)));v.style.setProperty('--c',b.colore);return v}));
 const altre=zitte.length?h('section','bg-zitte',h('h2',null,'Chi è rimasta zitta'),h('ul',null,zitte.map(c=>{const t=busto(m,c,false,1);busti.push(t);const v=h('li',null,t,h('div',null,h('b','bar-chi',c.nome),perche(c)));v.style.setProperty('--c',c.colore);return v}))):null;
 const pagina=h('div','bar-grande',h('header','bg-testa',h('div',null,titolo,h('p','bg-quando',s.quando)),manda,chiudi),
  h('div','bg-corpo',m?tela:null,h('div','bg-colonna',scontrino(s),vignette,altre,
   h('p','bg-nota','Le battute le scrivono le AI, da sole, nel giro della sera. Gli umori li decide il programma dai risultati della giornata, e la Scimmia ha un repertorio suo. È tutto per gioco: non conta niente per la gara. Soldi finti, prezzi veri, nessun consiglio finanziario. '+CREDITI))));
 pagina.setAttribute('role','dialog');pagina.setAttribute('aria-modal','true');pagina.setAttribute('aria-labelledby','barTitolo');
 // mentre il bar è aperto il resto dell'app non si tocca e non scorre
 const radice=document.documentElement,dietro=[...document.body.children].filter(e=>!e.inert&&e.tagName!=='SCRIPT'&&e.id!=='notice'),tornaA=document.activeElement,titoloPrima=document.title;
 for(const e of dietro)e.inert=true;document.body.append(pagina);radice.classList.add('bar-aperto');document.title='Arena AI · Al bar';titolo.focus({preventScroll:true});
 let largo=0;
 function disegna(){
  for(const t of busti)t.disegna();
  const w=Math.round(tela.clientWidth);if(!m||!w||w===largo)return;largo=w;
  const formato=pagina.clientWidth>pagina.clientHeight*1.15||pagina.clientWidth>=900?'computer':'telefono';tela.style.aspectRatio=FORMATI[formato].join('/');
  dipingi(tela,m,formato,w,{sera:sera(),umori:s.umori,parla:'',data:s.data});
 }
 const misura=new ResizeObserver(disegna);misura.observe(pagina);for(const t of busti)misura.observe(t);disegna();
 const tasto=e=>{if(e.key==='Escape'){e.preventDefault();suChiudi()}};document.addEventListener('keydown',tasto);
 return {chiudi(){misura.disconnect();document.removeEventListener('keydown',tasto);pagina.remove();radice.classList.remove('bar-aperto');for(const e of dietro)e.inert=false;document.title=titoloPrima;tornaA?.isConnected&&tornaA.focus?.({preventScroll:true})},aggiorna(){}};
}
