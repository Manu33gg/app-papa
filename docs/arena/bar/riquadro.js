// «Al bar», nella pagina «Oggi»: la sera, dopo la chiusura, le quattro AI si punzecchiano con una battuta a testa e la Scimmia serve il caffè.
// Le battute le scrivono loro nel giro della sera; umori, chi offre e le parole della Scimmia li decide il programma (arena/bar.py). Se nei dati non c'è, il riquadro non compare.
// I fumetti sono testo vero e arrivano uno alla volta, da soli o toccando; con le animazioni spente si leggono tutti insieme. Il disegno arriva solo quando il riquadro
// sta per entrare nello schermo, così l'app si apre come prima.
import {records,str,num,date} from '../dati.js';
import {h,button,link,svg} from '../ui.js';
import {localGet,localSet} from '../sorgente.js';

/** Chi ha fatto il disegno: si cambia insieme al file disegno.js. */
export const CREDITI='Il bar l’ha disegnato Claude.';
/** Le tre misure per cui è fatto il disegno: telefono, immagine per WhatsApp, computer. Le proporzioni sono queste, la grandezza vera la decide lo schermo. */
export const FORMATI={telefono:[760,430],immagine:[1080,620],computer:[1200,420]};
const NOMI={claude:'Claude',gpt:'GPT',gemini:'Gemini',grok:'Grok',scimmia:'Scimmia'},COLORI={claude:'#D97757',gpt:'#10A37F',gemini:'#4C8DF6',grok:'#F472B6',scimmia:'#B08155'};
const UMORI={contento:'Contenta',orgoglioso:'Orgogliosa',serio:'Seria',imbronciato:'Imbronciata',sorpreso:'Sorpresa',assonnato:'Assonnata'};
export const SEGNI={tazza:'M4 9.5h12.5v4.8a5.2 5.2 0 0 1-5.2 5.2H9.2A5.2 5.2 0 0 1 4 14.3ZM16.5 11H18a2.6 2.6 0 0 1 0 5.2h-1.9M3 22h15M8 3.5c-1.1 1.1 1.1 2-.1 3.4M12.5 3.5c-1.1 1.1 1.1 2-.1 3.4',
 manda:'M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6',grande:'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',capo:'M4 4v6h6M4.6 15a8.2 8.2 0 1 0 1.6-8.4L4 10',avanti:'m9 5 7 7-7 7',chiudi:'m6 6 12 12M18 6 6 18'};
export const segno=(nome,cls='')=>svg('prev-icon '+cls,'0 0 24 24',SEGNI[nome]);
const GIORNO=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'});

/** La serata pronta da mostrare, oppure null: {giro, data, quando, battute:[{id,nome,colore,testo}], chi:{id:{nome,colore,umore,stato,perche}}, umori, offre}. */
export function leggiSerata(data,players=[]){
 const b=data?.bar;if(!b||typeof b!=='object')return null;
 const chi={};
 for(const id of Object.keys(NOMI)){const p=players.find(p=>p.id===id),u=b.umori?.[id],umore=UMORI[u?.umore]?u.umore:'serio';chi[id]={id,nome:str(p?._label,NOMI[id]),colore:/^#[0-9a-f]{6}$/i.test(p?._raw)?p._raw:COLORI[id],umore,stato:UMORI[umore],perche:str(u?.perche,'')}}
 const battute=records(b.battute).filter(x=>chi[x.chi]&&str(x.testo,'')).map(x=>({...chi[x.chi],testo:str(x.testo)}));
 if(!battute.length)return null;
 const o=b.offre,stasera=str(b.data,'')===GIORNO.format(new Date()),offre=o&&chi[o.chi]?{...chi[o.chi],testo:str(o.testo,''),caffe:num(o.caffe),euro:num(o.euro),verbo:stasera?'Stasera offre':'Ha offerto',prezzo:num(b.caffe)}:null;
 return {giro:str(b.giro,''),data:str(b.data,''),quando:date(b.data,'long'),battute,chi,umori:Object.fromEntries(Object.values(chi).map(c=>[c.id,c.umore])),offre};
}
/** La serata è ancora di attualità? Quella di oggi sempre; quella di ieri finché non comincia il primo giro. Allora in «Oggi» sta in alto, poi scende sotto la classifica. */
export function serataFresca(data,adesso=Date.now()){
 const sera=str(data?.bar?.data,''),oggi=GIORNO.format(adesso),ieri=new Date(Date.parse(oggi+'T12:00:00Z')-864e5).toISOString().slice(0,10),poi=Date.parse(data?.prossimo_giro_t||'');
 return sera>=oggi||sera===ieri&&!(poi<=adesso)&&!(str(data.giro?.id,'')>str(data.bar.giro,''));
}
/** «La Scimmia», ma «Gemini». */
export const conArticolo=c=>(c.id==='scimmia'?'la ':'')+c.nome;

// ---- il disegno
let modulo=null;
export const caricaDisegno=()=>modulo||=import('./disegno.js').catch(e=>{modulo=null;throw e});
const ALBA=[7.6,7.1,6.4,6.5,5.8,5.6,5.8,6.3,6.8,7.3,6.9,7.5],TRAMONTO=[16.9,17.5,18.1,19.6,20.2,20.6,20.5,20,19,18.2,16.6,16.4];
/** Di sera luce calda e finestra blu, di giorno luce chiara: conta l'ora di Roma, e a che ora fa buio in quel mese. */
export function sera(quando=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',month:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(quando).map(x=>[x.type,Number(x.value)])),ora=p.hour+p.minute/60;
 return ora<ALBA[p.month-1]||ora>=TRAMONTO[p.month-1];
}
/** Disegna la scena in un canvas largo `w` pixel dello schermo e dice dove sono le teste, nelle stesse misure. */
export function dipingi(tela,m,formato,w,opzioni){
 const [larghezza,altezza]=FORMATI[formato],k=w/larghezza,fitto=Math.min(3,Math.max(1,window.devicePixelRatio||1));
 tela.width=Math.round(w*fitto);tela.height=Math.round(w*altezza/larghezza*fitto);
 const g=tela.getContext('2d');g.setTransform(tela.width/larghezza,0,0,tela.height/altezza,0,0);m.scena(g,{larghezza,altezza,...opzioni});
 return teste(m,larghezza,altezza,k);
}
/** Il punto sopra ogni testa. Il disegno può darlo come funzione delle misure o come elenco fisso (per 760×430), con {x,y} o [x,y]. */
export function teste(m,larghezza,altezza,k=1){
 const fissa=typeof m.teste!=='function',t=fissa?m.teste||{}:m.teste({larghezza,altezza}),sx=k*(fissa?larghezza/760:1),sy=k*(fissa?altezza/430:1);
 return Object.fromEntries(Object.entries(t).map(([id,p])=>[id,Array.isArray(p)?{x:p[0]*sx,y:p[1]*sy}:{x:p.x*sx,y:p.y*sy}]));
}

// ---- lo scontrino: chi paga, e il guadagno in caffè
export function scontrino(s){
 const o=s.offre;if(!o)return null;
 const numero=o.caffe>1?h('span','bar-caffe',h('b',null,o.caffe.toLocaleString('it-IT',{useGrouping:'always'})),' caffè'):null;
 return h('p','bar-scontrino',h('span','bar-paga',o.verbo+' ',h('b',null,conArticolo(o))),numero,h('span','bar-conto',numero?o.testo.split(':')[0]:o.testo+'.'),numero?h('small',null,o.prezzo.toLocaleString('it-IT',{minimumFractionDigits:2})+' € l’uno'):null);
}

// ---- il palco: la scena e un fumetto alla volta
let vivo=null,punto={giro:'',i:0,finita:false};       // `punto`: dov'eravamo. Se si cambia sfida o arrivano dati nuovi non si ricomincia da capo
const leggibile=t=>1700+t.length*62;                   // quanto resta un fumetto prima del prossimo: chi legge piano deve arrivare in fondo

function palco(s,calma){
 vivo?.spegni();
 if(punto.giro!==s.giro)punto={giro:s.giro,i:0,finita:localGet('arena-bar')===s.giro};
 const n=s.battute.length,tela=h('canvas','bar-tela'),scena=button(null,'bar-scena'),fumetti=h('div','bar-fumetti'),nodi=[],righe=[],luci=[];
 tela.setAttribute('aria-hidden','true');scena.append(tela);
 scena.setAttribute('aria-label','Il bar disegnato. '+Object.values(s.chi).map(c=>c.nome+' '+c.stato.toLowerCase()+(c.perche?': '+c.perche:'')).join('. ')+'. Tocca per la battuta dopo.');
 for(const b of s.battute){const f=h('div','bar-fumetto',h('b','bar-chi',b.nome),h('span','bar-detto',b.testo),svg('bar-coda','0 0 44 60',''));f.style.setProperty('--c',b.colore);nodi.push(f);
  const r=h('li','bar-riga',h('b','bar-chi',b.nome),h('span','bar-detto',b.testo));r.style.setProperty('--c',b.colore);righe.push(r);luci.push(h('span','bar-luce'))}
 fumetti.append(...nodi);fumetti.setAttribute('aria-hidden','true');
 const ferme=calma||n<2,avanti=button(null,'show-more-btn bar-avanti',()=>tocca()),grande=link('#bar',ferme?'show-more-btn bar-avanti':'bar-grande-link',segno('grande'),ferme?h('span',null,'In grande'):null);grande.setAttribute('aria-label','Apri il bar in grande');grande.title='In grande';
 const box=h('div','bar-palco',fumetti,scena),elenco=h('ul','bar-elenco',righe),tasti=h('div','bar-tasti',ferme?null:h('span','bar-luci',luci),ferme?null:avanti,grande);
 luci[0]?.parentNode?.setAttribute('aria-hidden','true');

 let m=null,largo=0,capi={},quadri=null,bocca=0,timer=0,vista=false,auto=!calma&&!punto.finita;
 const adesso=()=>s.battute[punto.i];
 function quadro(aperta){                    // due disegni soli, bocca chiusa e bocca aperta, di chi parla in questo momento
  const b=adesso(),chiave=b.id+largo;if(quadri?.chiave!==chiave)quadri={chiave};
  if(!quadri[aperta]){const c=document.createElement('canvas');dipingi(c,m,'telefono',largo,{sera:sera(),umori:s.umori,parla:aperta?b.id:'',data:s.data});quadri[aperta]=c}
  const c=quadri[aperta];if(tela.width!==c.width||tela.height!==c.height){tela.width=c.width;tela.height=c.height}
  tela.getContext('2d').drawImage(c,0,0);
 }
 function parla(){
  clearInterval(bocca);if(!m||!largo)return;quadro(calma?0:1);if(calma)return;
  let giri=Math.min(26,Math.max(8,Math.round(adesso().testo.length/5)));bocca=setInterval(()=>{if(!box.isConnected||giri--<=0){clearInterval(bocca);if(box.isConnected)quadro(1);return}quadro(giri%2)},140);
 }
 function metti(){                           // ogni fumetto sta sopra la testa di chi parla, senza uscire dai bordi; la coda arriva fino a lei
  const W=fumetti.clientWidth;if(!W)return;
  const sotto=scena.offsetTop-(fumetti.offsetTop+fumetti.offsetHeight);
  s.battute.forEach((b,i)=>{const f=nodi[i],p=capi[b.id],w=f.offsetWidth,coda=f.lastChild;if(!p){coda.style.display='none';return}
   // la coda parte un po' verso il centro e si piega verso la testa, come nei fumetti
   const x=scena.offsetLeft+p.x-fumetti.offsetLeft,da=Math.max(0,Math.min(W-w,x-w/2)),verso=x-da-w/2,base=Math.max(34,Math.min(w-34,x-da-Math.sign(verso)*Math.min(26,Math.abs(verso)*.3))),lungo=Math.max(12,sotto+p.y-6),punta=x-da-base;
   f.style.setProperty('--da',da.toFixed(1)+'px');coda.style.display='';coda.style.left=(base-22).toFixed(1)+'px';coda.setAttribute('viewBox','0 0 44 '+lungo.toFixed(1));coda.style.height=lungo.toFixed(1)+'px';
   coda.firstChild.setAttribute('d',`M9 -2Q10 ${lungo*.5} ${22+punta} ${lungo}Q${26+punta*.3} ${lungo*.42} 34 -2Z`);
  });
 }
 function mostra(){
  nodi.forEach((f,i)=>f.classList.toggle('is-ora',i===punto.i));righe.forEach((r,i)=>r.classList.toggle('is-detta',calma||punto.finita||i<=punto.i));luci.forEach((l,i)=>{l.classList.toggle('is-ora',i===punto.i);l.classList.toggle('is-detta',punto.finita||i<punto.i)});
  const ultima=punto.i===n-1;avanti.replaceChildren(...(ultima?[segno('capo'),h('span',null,'Da capo')]:[h('span',null,'Avanti'),segno('avanti')]));
  if(ultima&&!punto.finita){punto.finita=true;localSet('arena-bar',s.giro);righe.forEach(r=>r.classList.add('is-detta'))}
  parla();
 }
 function dopo(){clearTimeout(timer);if(auto&&vista&&!document.hidden&&punto.i<n-1)timer=setTimeout(()=>{if(!box.isConnected)return;punto.i++;mostra();dopo()},leggibile(adesso().testo))}
 /** Toccando si va avanti da soli: da lì in poi comanda papà. Se si tocca qualcuno che ha una battuta, la ridice. */
 function tocca(i=(punto.i+1)%n){auto=false;clearTimeout(timer);punto.i=i;mostra()}
 scena.onclick=e=>{
  if(calma)return;const r=scena.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let i=-1,vicino=r.width*.075;
  if(e.detail)s.battute.forEach((b,k)=>{const p=capi[b.id],d=p?Math.hypot(x-p.x,(y-p.y-r.height*.12)*.7):1e9;if(d<vicino){vicino=d;i=k}});
  tocca(i>=0&&i!==punto.i?i:undefined);
 };
 async function disegna(){
  const w=Math.round(scena.clientWidth);if(!box.isConnected||w<2)return;
  try{m=await caricaDisegno()}catch{scena.classList.add('is-senza');return}
  if(!box.isConnected||w!==Math.round(scena.clientWidth))return;
  if(w!==largo){largo=w;quadri=null;capi=teste(m,...FORMATI.telefono,w/FORMATI.telefono[0]);quadro(calma?0:1);tela.classList.add('is-pronta')}
  metti();
 }
 const misura=new ResizeObserver(()=>{metti();void disegna()}),arriva=new IntersectionObserver(v=>{if(v.some(x=>x.isIntersecting)){arriva.disconnect();misura.observe(scena);misura.observe(fumetti)}},{rootMargin:'500px'});
 const guarda=new IntersectionObserver(v=>{vista=v.at(-1).intersectionRatio>.6;dopo()},{threshold:[0,.6,.9]}),torna=()=>dopo();
 arriva.observe(box);guarda.observe(scena);document.addEventListener('visibilitychange',torna);
 vivo={spegni(){clearTimeout(timer);clearInterval(bocca);misura.disconnect();arriva.disconnect();guarda.disconnect();document.removeEventListener('visibilitychange',torna)}};
 mostra();
 return {box,elenco,tasti};
}

/** Il riquadro di «Oggi». Restituisce null se la serata nei dati non c'è; se qualcosa non torna la pagina si apre lo stesso, senza. */
export function alBar(data,players,ctx={}){try{return riquadro(data,players,ctx)}catch{vivo?.spegni();vivo=null;return null}}
function riquadro(data,players,ctx){
 const s=leggiSerata(data,players);if(!s){vivo?.spegni();vivo=null;return null}
 const calma=matchMedia('(prefers-reduced-motion: reduce)').matches,{box,elenco,tasti}=palco(s,calma);
 const manda=button(null,'share-btn bar-manda',()=>mandaImmagine(s,manda,ctx.toast));manda.append(segno('manda'),h('span',null,'Manda'));manda.setAttribute('aria-label','Manda le battute del bar come immagine');
 const p=h('section','panel bar-panel',h('div','panel-header',h('div','panel-head-text',h('h2','panel-title',h('span','title-icon',segno('tazza')),h('span',null,'Al bar')),h('p','panel-sub',s.quando)),manda),
  h('div','bar-corpo',box,h('div','bar-lato',tasti,elenco,scontrino(s))));
 p.id='al-bar';p.classList.toggle('is-tutte',calma);return p;
}
/** L'immagine per WhatsApp: si prepara solo quando papà tocca. */
export async function mandaImmagine(s,tasto,dico=()=>{}){
 if(tasto.disabled)return;tasto.disabled=true;dico('Preparo l’immagine…');
 try{const {condividiBar}=await import('./immagine.js');await condividiBar(s,dico)}catch{dico('Impossibile preparare l’immagine. Riprova.')}finally{tasto.disabled=false}
}
