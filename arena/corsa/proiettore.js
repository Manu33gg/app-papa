// Il proiettore: mette in scena una corsa dentro un riquadro. Sceglie fra il 3D e il disegno piatto, tiene il passo del telefono e appoggia sopra
// la scena i nomi e i numeri come testo vero. Lo usano la pagina della corsa e la TV.
import {format} from '../dati.js';
import {h} from '../ui.js';
import {perScena,coronaAl} from './dati_corsa.js';
import {disponi} from './etichette.js';
import {creaScena as creaPiatta} from './piatta.js';

const NS='http://www.w3.org/2000/svg',LENTO=40,LENTISSIMO=95;       // millisecondi per fotogramma
export const AUTORE='GPT';                                         // chi ha disegnato la scena in 3D (corsa/scena.js): lo si scrive in piccolo sotto la scena
/** Fin dove arriva una concorrente sopra il suo centro, corona compresa, in raggi. Serve solo se la scena non dice da sé «alto» e «raggio»:
    è l'unico numero da toccare se si cambia la scena e i nomi finiscono troppo su o troppo giù. */
const CORONA=1.95;
const raggioStimato=(W,H,tv)=>Math.min(W*.049,H*(tv?.048:.036));
/** C'è un 3D che va davvero? Quello finto, fatto dal processore, è troppo lento: meglio il disegno piatto. */
export function ha3D(){
 try{const g=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true});if(!g)return false;const e=g.getExtension('WEBGL_lose_context');if(e)e.loseContext();return true}catch{return false}
}
/* Le due scene (3D e piatta) lasciano vuoto l'ultimo 15% in basso: lì sotto ci sono solo acqua e buio, e la pagina ci fa passare sopra i testi
   (il palco è più alto della sua finestra: 1.178 in corsa.css, e lo stesso conto in tv.css). Una scena nuova deve fare altrettanto. */
/** Il numero accanto al nome: il guadagno in percentuale, o i soldi sul conto dove l'indice non conta. */
export function valoreDi(corsa,c,i,cifre=1){
 if(c.euro[i]===null)return '—';
 return corsa.livello==='inizio'?format(Math.round(c.euro[i]),0)+' €':format(c.valori[i],cifre,true,cifre)+'%';
}
export function valoreAcqua(corsa,i,cifre=1){return corsa.livello==='inizio'?format(corsa.capitale,0)+' €':format(corsa.acqua[i],cifre,true,cifre)+'%'}

/**
 * palco: il riquadro (position: relative). opzioni: {calma, contrasto, tv}. carica3d(): promessa di {THREE, creaScena}. disegno: 'auto', '3d', 'piatto'.
 * margini(): {alto, basso} — lo spazio in cima e in fondo alla scena già occupato da altri testi, in pixel.
 * suTipo(tipo): si parte in '3d' o in 'piatto', o si è dovuti passare dall'uno all'altro a corsa iniziata.
 */
export function creaProiettore({palco,corsa,opzioni={},carica3d=null,disegno='auto',margini=()=>({}),densitaMinima=1,suTipo=()=>{}}){
 const dati=perScena(corsa.dati),nomi=h('div','corsa-nomi'),fili=document.createElementNS(NS,'svg'),etichette=new Map();
 fili.setAttribute('class','corsa-fili');nomi.setAttribute('aria-hidden','true');fili.setAttribute('aria-hidden','true');
 let scena=null,tela=null,tipo='',W=0,H=0,densita=1,chiuso=false,giorno=-1,ultimo=null,colonna=null,cambio=0,media=0,contati=0,misurate=false,acqua=null,largaRiga=0,forma='';
 for(const c of corsa.conti){
  const filo=document.createElementNS(NS,'path'),valore=h('b','num'),e=h('div','corsa-nome'+(c.tipo==='ai'?'':' is-ref'),h('span',null,c.nome),valore);
  e.style.setProperty('--c',c.colore);filo.setAttribute('stroke',c.colore);fili.append(filo);nomi.append(e);etichette.set(c.id,{c,e,filo,valore,w:0,h:0,x:null,y:null,opaca:null});
 }
 const pelo=h('div','corsa-pelo',corsa.livello==='indice'?'Indice':'Inizio');pelo.hidden=true;nomi.append(pelo);
 palco.append(fili,nomi);

 function monta(crea,THREE,quale){
  smonta();tela=document.createElement('canvas');tela.className='corsa-tela';tela.setAttribute('aria-hidden','true');palco.prepend(tela);
  tela.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!chiuso)piatto()});
  tipo=quale;scena=crea({THREE,canvas:tela,dati,opzioni});densita=Math.min(2,Math.max(1,window.devicePixelRatio||1));media=0;contati=0;
  misura(true);
 }
 function smonta(){const s=scena;scena=null;try{s?.distruggi()}catch{/* la scena era già rotta */}tela?.remove();tela=null}
 function detto(){palco.dataset.disegno=tipo;suTipo(tipo)}
 function piatto(){monta(creaPiatta,null,'piatto');detto();if(ultimo)disegna(...ultimo)}
 /** Prepara la scena: il 3D se si può, altrimenti (o se si rompe) il disegno piatto. */
 async function prepara(){
  if(carica3d&&disegno!=='piatto'&&(disegno==='3d'||ha3D())){
   try{const {THREE,creaScena}=await carica3d();if(chiuso)return;monta(creaScena,THREE,'3d');scena.disegna(0,0);detto();return}
   catch(e){console.warn('Il 3D non parte, uso il disegno piatto:',e)}
  }
  if(!chiuso)piatto();
 }
 /** Dà la misura alla scena. Sotto densità 1 (TV e telefoni lenti) si disegna più piccolo e il browser ingrandisce: costa meno e si vede quasi uguale. */
 const taglio=()=>Math.min(1,densita);
 function taglia(){scena.ridimensiona(W*taglio(),H*taglio(),Math.max(1,densita))}
 const dove=t=>{const f=taglio(),p=scena.posizioni(t);return f===1?p:p.map(q=>({...q,x:q.x/f,y:q.y/f,...(q.alto===undefined?{}:{alto:q.alto/f}),...(q.raggio===undefined?{}:{raggio:q.raggio/f})}))};
 /** Rilegge la misura del riquadro; se è cambiata ridimensiona la scena. */
 function misura(forza=false){
  const w=palco.clientWidth,hh=palco.clientHeight;if(!scena||w<2||hh<2||(!forza&&w===W&&hh===H))return;
  W=w;H=hh;taglia();acqua=livello();fili.setAttribute('viewBox','0 0 '+W+' '+H);colonna=null;forma='';for(const v of etichette.values())v.x=null;misurate=false;
 }
 /** A che altezza dello schermo sta il pelo dell'acqua. Se la scena non lo dice lo si ricava dalle concorrenti, che stanno tutte alla loro altezza
     vera: l'altezza che corrisponde a scarto zero. Se i conti non tornano (scene con il pelo inclinato o che si muove) si lascia perdere. */
 function livello(){
  if(typeof scena.acqua==='function')return scena.acqua().y/taglio();
  const retta=i=>{const p=dove(i).map(q=>{const c=dati.corridori.find(c=>c.id===q.id);return {g:c.valori[i]-(dati.livello==='indice'?dati.acqua[i]:0),y:q.y}}),n=p.length,mg=p.reduce((s,a)=>s+a.g,0)/n,my=p.reduce((s,a)=>s+a.y,0)/n,k=p.reduce((s,a)=>s+(a.g-mg)*(a.y-my),0)/p.reduce((s,a)=>s+(a.g-mg)**2,0),y=my-k*mg;return k<0&&p.every(a=>Math.abs(a.y-y-k*a.g)<3)?y:null};
  try{const giorni=corsa.fatti.map((f,i)=>[f.largo?.punti||0,i]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1]),y=giorni.map(retta);return y.every(v=>v!==null&&Math.abs(v-y[0])<3)?y[0]:null}catch{return null}
 }
 /** Che forma dare ai nomi: di solito il nome sopra e il numero sotto. Se la scena è bassa (telefono di traverso o molto piccolo) nome e numero in
     fila, quando ci stanno in una corsia; altrimenti soltanto il nome, che i numeri coprirebbero la corsa. Si decide a ogni cambio di misura. */
 function scegliForma(spazio){
  const v=[...etichette.values()].filter(v=>!v.e.hidden),alta=Math.max(...v.map(v=>v.h)),corsia=W*.91/dati.corridori.length;if(!v.length||!alta)return;
  forma=spazio>=alta*4.4?'due':Math.max(...v.map(v=>v.e.firstChild.offsetWidth+v.valore.offsetWidth))+26<=corsia?'riga':'nome';
  nomi.classList.toggle('is-riga',forma==='riga');nomi.classList.toggle('is-corta',forma==='nome');if(forma!=='due')misurate=false;
 }
 /** Il cartellino «Indice» sul pelo dell'acqua, dove non corre nessuna: al bordo o, se lì non c'è posto, fra due corsie. Altrimenti non si mette. */
 function mettiPelo(vive){
  pelo.hidden=acqua===null||!vive.length;if(pelo.hidden)return;
  const largo=pelo.offsetWidth,bordo=opzioni.tv?W*.05:8,fila=vive.map(p=>({da:p.x-p.v.w/2,a:p.x+p.v.w/2})).sort((a,b)=>a.da-b.da),posti=[[bordo,fila[0].da],...fila.slice(1).map((f,i)=>[fila[i].a,f.da])],k=posti.findIndex(([da,a],i)=>a-da>=largo+(i?12:8));
  pelo.hidden=k<0;if(k>=0){const [da,a]=posti[k];pelo.style.left=(k?(da+a-largo)/2:da).toFixed(1)+'px';pelo.style.top=acqua.toFixed(1)+'px'}
 }
 /** Nomi e numeri di quel giorno. Il testo si cambia solo quando cambia il giorno. */
 function mostraGiorno(i){
  if(i===giorno)return;giorno=i;misurate=false;const corona=coronaAl(corsa,i);
  for(const {c,e,valore} of etichette.values()){valore.textContent=valoreDi(corsa,c,i);e.hidden=c.euro[i]===null;e.classList.toggle('is-prima',corona===c);e.classList.toggle('is-sotto',c.valori[i]!==null&&c.valori[i]-corsa.acqua[i]<-.005)}
 }
 /** Disegna un fotogramma. t: giorni con la virgola; s: secondi, per le piccole animazioni; dt: secondi dal fotogramma prima (0 = salta al posto giusto). */
 function disegna(t,s,dt=0){
  ultimo=[t,s];if(!scena)return;
  try{scena.disegna(t,s)}catch(e){if(tipo==='3d'){console.warn('Il 3D si è fermato, uso il disegno piatto:',e);piatto();return}throw e}
  mettiNomi(t,dt);
 }
 function mettiNomi(t,dt){
  let punti;try{punti=dove(t)}catch{punti=[]}
  const i=Math.min(corsa.giorni.length-1,Math.max(0,Math.round(t)));mostraGiorno(i);
  const {alto=4,basso=4}=margini(),rimisurate=!misurate,rimisura=()=>{for(const v of etichette.values()){v.w=v.e.offsetWidth;v.h=v.e.offsetHeight}largaRiga=parseFloat(getComputedStyle(nomi.firstChild).fontSize)*(corsa.livello==='inizio'?9.6:8.8);misurate=true};
  if(!forma&&colonna===false){nomi.classList.remove('is-riga','is-corta');rimisura();scegliForma(H-alto-basso)}
  if(!misurate)rimisura();
  const stima=raggioStimato(W,H,opzioni.tv);
  const vive=punti.map(p=>{const raggio=p.raggio>0?p.raggio:stima;return {...p,raggio,alto:Number.isFinite(p.alto)?p.alto:p.y-CORONA*raggio,v:etichette.get(p.id)}}).filter(p=>p.v&&!p.v.e.hidden&&Number.isFinite(p.x)&&Number.isFinite(p.y));
  if(rimisurate)mettiPelo(vive);
  const posto=disponi(vive.map(p=>({id:p.id,x:p.x,y:p.y,alto:p.alto,raggio:p.raggio,w:p.v.w,h:p.v.h})),{W,H,alto,basso,colonna,largoColonna:largaRiga,stacco:opzioni.tv?8:4});
  // da colonna a «sopra ognuna» si passa solo se dura: niente nomi che saltano avanti e indietro
  // (la forma dei nomi cambia con il modo: la prima volta si rimisura e si rifà subito, così partono già dal posto giusto)
  const daCapo=colonna===null;if(daCapo||(posto.colonna!==colonna&&(cambio+=dt||1)>.5)){colonna=posto.colonna;cambio=0;nomi.classList.toggle('is-sopra',!colonna);misurate=false}else if(posto.colonna===colonna)cambio=0;
  if(daCapo){mettiNomi(t,0);return}
  const k=dt?1-Math.exp(-dt*13):1;
  for(const q of posto.posti){
   const v=etichette.get(q.id),p=vive.find(p=>p.id===q.id);if(v.x===null||!dt){v.x=q.x;v.y=q.y}else{v.x+=(q.x-v.x)*k;v.y+=(q.y-v.y)*k}
   v.e.style.transform='translate3d('+v.x.toFixed(1)+'px,'+v.y.toFixed(1)+'px,0)';
   const o=p.visibile===false?.35:1;if(o!==v.opaca){v.opaca=o;v.e.style.opacity=o}
   v.filo.setAttribute('d',filo(p,v));
  }
  for(const v of etichette.values())if(v.e.hidden||!vive.some(p=>p.v===v))v.filo.setAttribute('d','');
 }
 /** Il filo sottile fra la concorrente e il suo nome, quando il nome si è dovuto spostare. */
 function filo(p,v){
  const cx=Math.max(v.x+4,Math.min(v.x+v.w-4,p.x)),cy=Math.max(v.y,Math.min(v.y+v.h,p.y)),sopra=cy<p.alto,da=sopra?{x:p.x,y:p.alto}:{x:p.x+Math.sign(cx-p.x)*p.raggio*1.15,y:p.y},l=Math.hypot(cx-da.x,cy-da.y);
  return l<9||(!sopra&&cx>p.x-p.raggio&&cx<p.x+p.raggio)?'':'M'+da.x.toFixed(1)+' '+da.y.toFixed(1)+'L'+cx.toFixed(1)+' '+cy.toFixed(1);
 }
 /** Il passo del telefono: se i fotogrammi sono lenti si abbassa la densità; se il 3D non ce la fa nemmeno così, si passa al disegno piatto. */
 function tempo(ms){
  if(!scena||ms<=0||ms>1000)return;media=media?media+(ms-media)*.12:ms;if(++contati<18||media<=LENTO)return;
  if(tipo==='3d'&&disegno!=='3d'&&media>LENTISSIMO*(densita>densitaMinima+.01?2:1)){console.warn('3D troppo lento ('+Math.round(media)+' ms), uso il disegno piatto.');piatto()}
  else if(densita>densitaMinima+.01){densita=Math.max(densitaMinima,densita*.75);taglia();media=0;contati=0}
 }
 function distruggi(){chiuso=true;smonta();fili.remove();nomi.remove()}
 return {prepara,misura,disegna,tempo,distruggi,rimisura(){misurate=false},get tipo(){return tipo},get densita(){return densita},get pronto(){return !!scena}};
}
