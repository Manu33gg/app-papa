// L'Arena sulla TV del salotto: gira da sola, senza toccare niente. Per ogni sfida la corsa, la classifica e le ultime mosse; poi le previsioni,
// i duelli e il prossimo giro; poi ricomincia. Frecce del telecomando: cambia pagina (destra e sinistra) o sfida (su e giù); OK o Invio: ferma.
// Si scrive qui e si compila per i browser delle TV con strumenti/costruisci_tv.sh: la pagina carica tv.min.js.
import {records,list,num,str,date,format,money,pct,roster,perSoldi,nice} from '../dati.js';
import {h,svg,button,swatch,signOf,icona} from '../ui.js';
import {preparaCorsa} from '../corsa/dati_corsa.js';
import {telecronaca,copione} from '../corsa/telecronaca.js';
import {creaProiettore,valoreDi,valoreAcqua,AUTORE} from '../corsa/proiettore.js';
import {creaClassifica} from '../corsa/classifica.js';
import {pensano,quanto,chiHaIndovinato} from '../previsioni.js';

const tv=document.getElementById('tv'),P=new URLSearchParams(location.search),calma=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const OGNI=5*60*1000,VECCHIA=4*60*60*1000;            // i dati si rileggono ogni cinque minuti; dopo quattro ore la pagina si ricarica, così prende le novità
const FRETTA=Math.max(1,Math.min(60,Number(P.get('fretta'))||1));   // solo per le prove: ?fretta=20 manda avanti il tempo venti volte più svelto
const limita=(x,a,b)=>Math.max(a,Math.min(b,x)),maiuscola=s=>s.charAt(0).toUpperCase()+s.slice(1),breve=(t,n)=>{t=String(t||'').trim();if(t.length<=n)return t;const x=t.slice(0,n),k=Math.max(x.lastIndexOf('. '),x.lastIndexOf('; '));return k>n*.45?x.slice(0,k+1):x.slice(0,x.lastIndexOf(' ')).replace(/[\s,;:.]+$/,'')+'…'};
let data=null,letti=0,errore=false,pagine=[],qui=0,fermo=false,attuale=null,resta=0,prima=0,nata=Date.now(),toccata=0;

// ---- i dati: quelli del sito, riletti da soli
const prova=/^[\w-]{1,70}$/.test(P.get('prova')||'')?'prove/'+P.get('prova'):'arena',INDIRIZZO=new URL('../../data/arena/'+prova+'.json',location.href.split(/[?#]/)[0]);
async function leggi(){
 try{const u=new URL(INDIRIZZO);u.searchParams.set('_',String(Date.now()));const r=await fetch(u.href,{cache:'no-store'});if(!r.ok)throw Error(r.status);const j=await r.json();if(!j||!Array.isArray(j.leghe))throw Error('dati');data=j;errore=false;letti=Date.now();return true}
 catch(e){errore=true;return false}
}

// ---- i mattoncini
const nomeDi=(p,cls='tv-nome')=>{const e=h('span',cls,h('i'),h('span',null,p._index?'Indice':p._label));e.style.setProperty('--c',p._index?'#cbd5e1':p._line);return e};
const testata=(sfida,titolo)=>h('header','tv-testa',h('div',null,h('p','tv-sfida',sfida),h('h1',null,titolo)));
const quandoDati=l=>l&&l.provvisorio?'Borsa aperta, valori delle '+str(l.provvisorio.alle,''):'Aggiornato '+date(data.aggiornato,'time');
/** Quanto manca, in parole: «tra 4 giorni». */
function manca(iso){
 const t=Date.parse(iso||'');if(!Number.isFinite(t))return '';const min=Math.round((t-Date.now())/6e4);if(min<=-90)return '';if(min<=5)return 'adesso';if(min<60)return 'tra '+min+' minuti';
 const ore=Math.round(min/60);if(ore<24)return 'tra '+ore+(ore===1?' ora':' ore');const g=Math.round(ore/24);return 'tra '+g+(g===1?' giorno':' giorni');
}

// ---- 1. la corsa, in 3D se la TV ce la fa
const V=typeof VERSIONE==='string'?VERSIONE:'';
const carica3d=async()=>{const [THREE,m]=await Promise.all([import('../lib/tre.min.js'),import('./scena.min.js')]);return {THREE,creaScena:m.creaScena}};
function paginaCorsa(l){
 const corsa=preparaCorsa(l,null,data.nomi);if(!corsa)return null;
 const n=corsa.giorni.length,secondi=limita(74/Math.max(1,n-1),.32,3.7),battute=telecronaca(corsa),righe=copione(battute,Math.ceil(3.6/secondi-.05));
 const palco=h('div','corsa-palco'),classifica=creaClassifica(corsa,{cifre:1,caselle:corsa.livello==='inizio'?3:4}),giorno=h('p','tv-data'),testo=h('p','tv-testo'),podio=h('p','tv-podio'),frase=h('div','tv-frase',giorno,podio,testo),filo=h('i'),livello=h('b'),acqua=h('p','tv-livello',h('span',null,'Il livello dell’acqua'),h('span',null,corsa.livello==='indice'?'è l’indice di borsa':'sono i soldi dell’inizio'),livello);
 const nodo=h('section','tv-pagina tv-corsa',palco,testata(corsa.nome,'La corsa'),h('div','tv-lato',classifica.nodo),h('p','tv-firma','Scena di '+AUTORE),frase,acqua,h('div','tv-strada',filo));
 classifica.svelta(secondi<.9);let proiettore=null,t=calma?n-1:0,attesa=2.6,battuta=-1,visto=-1,finita=false,ingombro=null,coda=0;
 const margini=()=>{if(!ingombro){const p=palco.getBoundingClientRect(),q=classifica.nodo.parentNode.getBoundingClientRect();ingombro={alto:Math.max(8,q.bottom-p.top+6),basso:Math.max(8,p.bottom-frase.getBoundingClientRect().top+8)}}return ingombro};
 function mostra(){
  const g=limita(Math.round(t),0,n-1);if(g!==visto){visto=g;classifica.mostra(g);livello.textContent=valoreAcqua(corsa,g)}
  filo.style.width=(n>1?t/(n-1)*100:0).toFixed(2)+'%';if(finita)return;const b=righe.filter(i=>i<=g).pop()||0;if(b!==battuta){battuta=b;giorno.textContent=date(battute[b].giorno,'long');testo.textContent=battute[b].testo;testo.classList.remove('is-nuova');void testo.offsetWidth;testo.classList.add('is-nuova')}
 }
 function fine(){
  finita=true;coda=n>1?9:14;const k=corsa.fatti[n-1];if(n>1)frase.classList.add('is-fine');giorno.textContent=n>1?'Il podio del '+date(corsa.giorni[n-1],'long').split(' ').slice(1).join(' '):date(corsa.giorni[0],'long');
  if(n>1){podio.replaceChildren(...k.gara.slice(0,3).map((r,i)=>h('span','tv-medaglia',h('b','is-'+(i+1),String(i+1)),h('span',null,r.c.nome))));testo.textContent=corsa.livello==='indice'?(k.sopra.length?'Sopra l’acqua: '+k.sopra.length+' su '+k.n+'.':'Per ora il mercato è davanti a tutte.'):'La prima ha '+valoreDi(corsa,k.primo.c,n-1)+'.'}else testo.textContent=battute[0].testo;
 }
 return {nome:'La corsa',nodo,durata:null,
  async entra(){proiettore=creaProiettore({palco,corsa,opzioni:{calma,contrasto:false,tv:true},carica3d,disegno:P.get('disegno')||'auto',margini,densitaMinima:.5,suTipo:tipo=>{nodo.dataset.disegno=tipo}});await proiettore.prepara()},
  /** Avanza di dt secondi; restituisce la parte già fatta, da 0 a 1 (1 = pagina finita). Ferma: si muovono solo le onde. */
  passo(dt,s,fermo){
   if(!proiettore||!proiettore.pronto)return 0;if(!fermo){proiettore.tempo(dt*1000/FRETTA);if(attesa>0)attesa-=dt;else if(t<n-1)t=Math.min(n-1,t+dt/secondi);else if(!finita)fine();else coda-=dt}
   mostra();proiettore.disegna(t,s,dt);return finita&&coda<=0?1:.92*(n>1?t/(n-1):.5);
  },
  misura(){ingombro=null;if(proiettore)proiettore.misura()},
  esce(){if(proiettore)proiettore.distruggi();proiettore=null}};
}

// ---- 2. la classifica in grande
function paginaClassifica(l){
 const players=roster(l),soldi=perSoldi(l);if(!players.length)return null;
 const prima=players.find(p=>p._posto===1),righe=players.slice(0,8).map(p=>{
  const n=num(p._gap),d=soldi&&prima?num(prima.valore)-num(p.valore):null;
  const scarto=p._index?h('span','tv-scarto is-ref','il traguardo'):soldi?h('span','tv-scarto is-ref',p._via?'alla partenza':p.tipo==='casuale'?'fuori gara':d<.005?'in testa':'a '+money(d,l.valuta)):n===null?h('span','tv-scarto is-ref','—')
   :h('span','tv-scarto '+(Math.abs(n)<.005?'is-ref':n>0?'is-pos':'is-neg'),Math.abs(n)<.005?'pari':(n>0?'▲ ':'▼ ')+format(Math.abs(n),2,false,2)+' punti');
  const r=h('li','tv-riga'+(p._index?' is-indice':p.tipo==='squadra'||p.tipo==='casuale'?' is-ref':''),h('b','tv-posto'+(p._posto&&!p._via&&p._posto<4?' is-'+p._posto:''),p._index?'≈':p._via?'=':p._posto?String(p._posto):'–'),nomeDi(p),h('span','tv-soldi',money(p.valore,l.valuta)),h('span','tv-resa '+signOf(p.rendimento_pct),pct(p.rendimento_pct)),scarto);
  r.style.setProperty('--c',p._index?'#cbd5e1':p._line);return r});
 const nodo=h('section','tv-pagina',testata(str(l.nome),'La classifica'),h('p','tv-frase-giorno',str(l.riassunto&&l.riassunto.frase,'')),h('ol','tv-tabella is-'+righe.length,righe),h('p','tv-nota',soldi?'Vince chi ha più soldi: l’indice non conta. La Scimmia gioca a caso, fuori gara.':'A destra, quanto sono davanti o dietro all’indice. La Scimmia gioca a caso, la Squadra è la media delle AI.'));
 return {nome:'La classifica',nodo,durata:20};
}

// ---- 3. le ultime mosse, con il motivo scritto dall'AI
function paginaMosse(l){
 const mosse=[];for(const p of roster(l))if(p.tipo==='ai')for(const m of records(p.movimenti))if((m.tipo==='compra'||m.tipo==='vendi')&&str(m.motivo,''))mosse.push({p,m,i:mosse.length});
 mosse.sort((a,b)=>(num(b.m.t)||0)-(num(a.m.t)||0)||str(b.m.giro,'').localeCompare(str(a.m.giro,''))||a.i-b.i);
 // le tre più recenti, se si può di AI diverse: così si sente la voce di più d'una
 const scelte=[];for(const x of mosse)if(scelte.length<3&&!scelte.some(y=>y.p.id===x.p.id))scelte.push(x);for(const x of mosse)if(scelte.length<3&&!scelte.includes(x))scelte.push(x);if(!scelte.length)return null;
 const nodo=h('section','tv-pagina',testata(str(l.nome),'Le ultime mosse'),h('ul','tv-mosse',scelte.map(({p,m})=>{const e=h('li','tv-mossa',h('div','tv-mossa-testa',nomeDi(p),h('b',m.tipo==='compra'?'tv-compra':'tv-vende',m.tipo==='compra'?'Compra':'Vende'),h('strong',null,nice(m.simbolo,data,m.nome)),h('span','tv-quanto',money(m.controvalore,m.valuta||l.valuta)),h('span','tv-giorno',date(m.data,'short'))),h('p',null,'«'+breve(m.motivo,170)+'»'));e.style.setProperty('--c',p._line);return e})));
 return {nome:'Le ultime mosse',nodo,durata:26};
}

// ---- 4. le previsioni, i duelli e com'è andata l'ultima volta
const versoDi=v=>v>=.05?'su':v<=-.05?'giu':'ferma',COLORE={su:'is-pos',giu:'is-neg',ferma:'is-flat'};
const giocatore=v=>{for(const l of records(data.leghe)){const p=roster(l).find(p=>p.id===v.giocatore);if(p)return p}return {_label:v.nome,_line:'#99aaa6'}};
const pezzi=x=>x.map(p=>p.k?h('span',COLORE[p.k],p.t.replace(/ /g,'\u00a0')):p.t);
const corsie=righe=>h('ul','tv-corsie',righe.map(({v,n})=>{const k=versoDi(n);return h('li',null,nomeDi(giocatore(v)),h('b',COLORE[k],icona(k),quanto(n)))}));
function paginaPrevisioni(){
 const d=data.previsioni,g=records(d&&d.attese).slice(-1)[0],mercati=records(d&&d.mercati).filter(m=>m.id==='milano'||m.id==='mondo');if(!g||!mercati.length)return null;
 const colonne=mercati.map(m=>{const righe=records(g.fatte).filter(v=>v.tipo==='ai'&&num(v[m.id])!==null).map(v=>({v,n:num(v[m.id])})).sort((a,b)=>b.n-a.n);return righe.length?h('article','tv-scheda',h('h2',null,m.id==='milano'?'Borsa di Milano':'Borse del mondo'),corsie(righe),h('p',null,pezzi(pensano((g.consenso||{})[m.id],m)))):null}).filter(Boolean);if(!colonne.length)return null;
 const ieri=records(d.giorni)[0];
 return {nome:'Le previsioni',durata:20,nodo:h('section','tv-pagina',testata('Che cosa dicono le AI','Previsioni per '+g.quando),h('div','tv-colonne is-due',colonne),h('p','tv-nota',ieri?maiuscola(ieri.quando)+': '+chiHaIndovinato(ieri).slice(0,1).map(x=>x.charAt(0).toLowerCase()+x.slice(1)).join(''):'Sono previsioni per gioco: non sono consigli.'))};
}
function paginaDuelli(){
 const g=records(data.previsioni&&data.previsioni.attese).slice(-1)[0];if(!g)return null;
 const duelli=records(g.duelli).map(d=>({d,righe:records(g.fatte).filter(v=>v.tipo==='ai').map(v=>({v,n:num((records(v.titoli).find(t=>t.simbolo===d.simbolo)||{}).variazione)})).filter(x=>x.n!==null).sort((a,b)=>b.n-a.n)})).filter(x=>x.righe.length>1).map(x=>({...x,largo:x.righe[0].n-x.righe[x.righe.length-1].n})).sort((a,b)=>b.largo-a.largo).slice(0,3);if(!duelli.length)return null;
 return {nome:'I duelli',durata:24,nodo:h('section','tv-pagina',testata('Testa a testa','I duelli di '+g.quando),h('div','tv-colonne is-'+['','uno','due','tre'][duelli.length],duelli.map(({d,righe})=>h('article','tv-scheda',h('h2',null,nice(d.simbolo,data,d.simbolo)),h('p','tv-notizia',breve(d.in_breve,120)),corsie(righe)))),h('p','tv-nota','Ogni duello lo vince chi va più vicina al movimento vero di quel giorno.'))};
}

// ---- 5. quando si gioca ancora
function paginaGiro(){
 const l=records(data.leghe)[0],fra=manca(data.prossimo_giro_t),apre=str(l&&l.prossima_esecuzione,'');
 return {nome:'Il prossimo giro',durata:14,nodo:h('section','tv-pagina tv-giro',testata('Arena AI','Il prossimo giro'),h('p','tv-grande',str(data.prossimo_giro,'Fra poco')),fra?h('p','tv-fra',maiuscola(fra)):null,
  h('p','tv-spiega','A ogni giro Claude, GPT, Gemini e Grok leggono lo stesso foglio di mercato e decidono se comprare, vendere o restare ferme.'),apre&&l&&!l.esecuzione_passata?h('p','tv-spiega','La borsa riapre '+apre.split(',')[0]+'.'):null,
  h('p','tv-nota','È una simulazione: soldi finti, prezzi veri di Borsa Italiana. Non è consulenza finanziaria, e pochi mesi di gara dicono poco.'))};
}

// ---- la regia: una pagina dopo l'altra
const LEGHE=()=>records(data.leghe);
/** L'elenco delle pagine di un giro completo. Ognuna si costruisce quando tocca a lei, con i dati di quel momento. */
function programma(){
 const out=[];LEGHE().forEach((l,i)=>{for(const f of [paginaCorsa,paginaClassifica,paginaMosse])out.push({crea:()=>LEGHE()[i]?f(LEGHE()[i]):null,sfida:i})});
 for(const f of [paginaPrevisioni,paginaDuelli,paginaGiro])out.push({crea:f,sfida:-1});return out;
}
const segni=h('ol','tv-segni'),stato=h('span','tv-stato'),ora=h('span','tv-ora'),aiuto=h('p','tv-aiuto'),vaiPrima=button(null,'tv-freccia is-prima',()=>cambia(-1)),vaiDopo=button(null,'tv-freccia is-dopo',()=>cambia(1));
vaiPrima.append(svg('prev-icon','0 0 24 24','m15 5-7 7 7 7'));vaiDopo.append(svg('prev-icon','0 0 24 24','m9 5 7 7-7 7'));vaiPrima.setAttribute('aria-label','Pagina prima');vaiDopo.setAttribute('aria-label','Pagina dopo');
const scena=h('main','tv-scena'),piede=h('footer','tv-piede',segni,aiuto,h('p','tv-dati',stato,ora));
function scriviPiede(){
 const l=pagine[qui]&&pagine[qui].sfida>=0?LEGHE()[pagine[qui].sfida]:null;stato.textContent=(errore?'Senza rete · ':'')+quandoDati(l);
 ora.textContent=new Intl.DateTimeFormat('it-IT',{hour:'2-digit',minute:'2-digit'}).format(new Date());aiuto.textContent=fermo?'In pausa · OK per ripartire':'◀ ▶ cambia pagina · OK ferma';tv.classList.toggle('is-fermo',fermo);
}
/** Mostra la pagina k (o la prima dopo di lei che ha qualcosa da dire). */
async function mostra(k,verso=1){
 const mia=++toccata;if(attuale){const via=attuale;attuale=null;via.nodo.classList.add('va-via');if(via.esce)via.esce();setTimeout(()=>via.nodo.remove(),420)}
 for(let giri=0;giri<pagine.length;giri++){
  qui=((k%pagine.length)+pagine.length)%pagine.length;let p=null;try{p=pagine[qui].crea()}catch(e){console.warn('Pagina saltata:',e)}
  if(p){
   scena.append(p.nodo);[...segni.children].forEach((e,i)=>{e.className=i===qui?'is-qui':i<qui?'is-fatta':'';e.firstChild.style.width=''});scriviPiede();resta=p.durata||0;
   try{if(p.entra)await p.entra()}catch(e){console.warn('Pagina saltata:',e);p.nodo.remove();if(mia!==toccata)return;k+=verso;continue}
   if(mia!==toccata){if(p.esce)p.esce();p.nodo.remove();return}
   attuale=p;p.nodo.classList.add('ci-sono');return;
  }
  k+=verso;
 }
}
function cambia(d){
 // alla fine del giro completo si rifà il programma: dati nuovi, sfide nuove
 if(qui+d>=pagine.length&&d>0){if(Date.now()-nata>VECCHIA&&!errore){location.reload();return}rifai()}void mostra(qui+d,d<0?-1:1);
}
function cambiaSfida(d){const adesso=pagine[qui].sfida<0?(d>0?-1:LEGHE().length):pagine[qui].sfida,poi=(adesso+d+LEGHE().length)%LEGHE().length;void mostra(pagine.findIndex(p=>p.sfida===poi))}
function rifai(){pagine=programma();segni.replaceChildren(...pagine.map((p,i)=>h('li',i&&p.sfida!==pagine[i-1].sfida?'':'',h('i'))))}
function ferma(si=!fermo){fermo=si;scriviPiede()}
function fotogramma(adesso){
 requestAnimationFrame(fotogramma);const dt=(prima?Math.min(.12,(adesso-prima)/1000):0)*FRETTA;prima=adesso;const p=attuale;if(!p||document.hidden)return;
 let fatto=0;if(p.passo)try{fatto=p.passo(dt,adesso/1000,fermo)}catch(e){console.warn('La corsa si è fermata:',e);fatto=1}
 else{if(!fermo)resta-=dt;fatto=1-Math.max(0,resta)/p.durata}
 const s=segni.children[qui];if(s)s.firstChild.style.width=(limita(fatto,0,1)*100).toFixed(1)+'%';if(fatto>=1&&!fermo)cambia(1);
}

// ---- il telecomando (e il dito, se la pagina è sul telefono che trasmette)
const TASTI={ArrowRight:'dopo',Right:'dopo',ArrowLeft:'prima',Left:'prima',ArrowUp:'su',Up:'su',ArrowDown:'giu',Down:'giu',Enter:'ok',' ':'ok',MediaPlayPause:'ok',PageDown:'dopo',PageUp:'prima',ChannelUp:'dopo',ChannelDown:'prima',37:'prima',38:'su',39:'dopo',40:'giu',13:'ok',32:'ok',415:'ok',19:'ok',10252:'ok',427:'dopo',428:'prima'};
document.addEventListener('keydown',e=>{
 const k=TASTI[e.key]||TASTI[e.keyCode];if(!k||!pagine.length||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();mostraComandi();
 if(k==='dopo')cambia(1);else if(k==='prima')cambia(-1);else if(k==='su')cambiaSfida(-1);else if(k==='giu')cambiaSfida(1);else ferma();
});
let spegni=0;function mostraComandi(){tv.classList.add('con-comandi');clearTimeout(spegni);spegni=setTimeout(()=>tv.classList.remove('con-comandi'),4000)}
document.addEventListener('mousemove',mostraComandi);
/** Al primo tocco lo schermo diventa intero e si mette di traverso (sul telefono e sul PC; sulle TV di solito lo è già). Dai tocchi dopo, si ferma e riparte. */
scena.addEventListener('click',()=>{
 mostraComandi();const r=document.documentElement;
 if(!document.fullscreenElement&&r.requestFullscreen&&!tv.dataset.intero){tv.dataset.intero='1';r.requestFullscreen().then(()=>{if(screen.orientation&&screen.orientation.lock)return screen.orientation.lock('landscape')}).catch(()=>{});return}
 ferma();
});

// ---- lo schermo non si deve spegnere
let sveglia=null;
async function tieniAcceso(){
 if(document.hidden)return;
 try{if(navigator.wakeLock){sveglia=await navigator.wakeLock.request('screen');sveglia.addEventListener('release',()=>sveglia=null);return}}catch(e){/* si prova con il filmato */}
 // le TV senza wakeLock restano accese finché va un filmato: uno invisibile di due pixel, fatto da un canvas
 if(tieniAcceso.film)return;try{const c=document.createElement('canvas');c.width=c.height=2;const g=c.getContext('2d'),v=document.createElement('video');v.muted=true;v.setAttribute('playsinline','');v.className='tv-sveglia';v.srcObject=c.captureStream(1);document.body.append(v);await v.play();tieniAcceso.film=setInterval(()=>{g.fillStyle='rgb('+Date.now()%255+',0,0)';g.fillRect(0,0,2,2)},1000)}catch(e){/* questa TV farà come vuole */}
}
document.addEventListener('visibilitychange',()=>{prima=0;if(!document.hidden&&!sveglia)void tieniAcceso()});
window.addEventListener('resize',()=>{if(attuale&&attuale.misura)attuale.misura()});

async function comincia(){
 if(!(await leggi())){document.getElementById('attesa').textContent='Non riesco a leggere i dati della gara. Riprovo fra poco.';setTimeout(comincia,15000);return}
 document.getElementById('attesa').remove();tv.append(scena,vaiPrima,vaiDopo,piede,h('p','tv-gira',svg('prev-icon','0 0 24 24','M4 8h16v8H4ZM8 20l-3-3m11 3 3-3'),h('span',null,'Gira il telefono di lato')));
 rifai();scriviPiede();setInterval(scriviPiede,15000);setInterval(()=>{void leggi().then(scriviPiede)},OGNI);void tieniAcceso();
 const da=P.get('pagina');await mostra(da?limita(Number(da)||0,0,pagine.length-1):0);if(P.has('ferma'))ferma(true);requestAnimationFrame(fotogramma);
}
window.arenaTv={versione:V,vai:k=>mostra(k),get pagine(){return pagine.length},get qui(){return qui}};
void comincia();
