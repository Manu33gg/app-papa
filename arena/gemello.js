// «Se rifacciamo la stessa domanda?»: una sera a settimana, a gara chiusa, ogni AI riceve una seconda volta la stessa identica domanda, in una chat nuova.
// La seconda risposta è fuori gara: serve a vedere quanto c'è di scelta e quanto di caso. I numeri li calcola il programma (arena/gemello.py) e stanno in
// data/arena/gemelli.json. Questo file e i suoi dati si caricano solo quando si apre «Mesi»; finché non c'è una prova vera il riquadro non compare.
import {records,list,num,str,format,money,date} from './dati.js';
import {h,svg,icona,details,link,signOf} from './ui.js';
import {source,localURL,fixture} from './sorgente.js';

const DUE_FOGLI='M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2M12.7 12.6a1.8 1.8 0 1 1 2.6 1.6c-.6.3-.8.7-.8 1.2M14.5 18h.01';
const n0=v=>format(v,0),NUMERI=['','','due','tre','quattro','cinque','sei'],somma=(x,f)=>x.reduce((a,y)=>a+f(y),0);
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1);
const nomeAi=p=>{const e=h('span','tt-name',p._label);e.style.setProperty('--c',p._line);return e};

// ---- i dati: si rileggono quando cambiano i conti; senza rete valgono gli ultimi letti, poi la copia che sta dentro l'app
let ultimi=null,chiave=null,attesa=null;
async function prendi(){
 for(const da of ultimi||source.href===localURL.href?[source]:[source,localURL])try{const r=await fetch(new URL('gemelli.json',da),{cache:'no-cache',signal:AbortSignal.timeout(12000)}),j=r.ok?await r.json():null;if(j?.versione===2)return j}catch{}
 return ultimi;
}
function leggi(data){
 const k=str(data?.aggiornato,'');
 if(!attesa||chiave!==k){chiave=k;attesa=prendi().then(f=>{if(!f)attesa=null;return ultimi=f})}      // se non c'era niente, alla prossima si riprova
 return attesa;
}
/** Le prove della gara in corso, dalla più vecchia: vuoto se i dati mancano, sono di un'altra gara o nell'ultima prova nessuna ha risposto due volte. */
export function proveDi(f,data){const s=f?.versione===2&&f.inizio===data?.inizio?records(f.settimane):[];return s.length&&Object.keys(s.at(-1).ai||{}).length&&f.scelte?s:[]}

/** Riempie il posto lasciato vuoto nella pagina «Mesi». */
export async function riempi(posto,l,players,data){
 if(fixture)return;
 const metti=f=>{const s=proveDi(f,data);if(!s.length||!posto.isConnected)return;posto.replaceChildren(riquadro(f,s,l,players));posto.hidden=false};
 const prima=ultimi;if(prima)metti(prima);
 const f=await leggi(data);if(f&&f!==prima)metti(f);
}

// ---- le scelte: le mosse di quella sfida (anche restare ferma è una scelta) e i titoli su cui l'AI punta per il giorno dopo
export const verso=v=>v>=.05?'su':v<=-.05?'giu':'ferma';
/** Quante scelte tornano: {uguali, prima, seconda, quota}. La quota va da 0 a 100: di tutte le scelte delle due risposte, quante stanno in tutte e due. */
export function conta(x,lid){
 const s=x?.sfide?.[lid]||{stesse:0,prima:0,seconda:0},d=list(x?.dritte),uguali=(num(s.stesse)||0)+(num(d[0])||0),prima=(num(s.prima)||0)+(num(d[1])||0),seconda=(num(s.seconda)||0)+(num(d[2])||0);
 return {uguali,prima,seconda,quota:prima+seconda?200*uguali/(prima+seconda):0};
}
/** Mette in fila due elenchi: [uguali, solo la prima volta, solo la seconda]. */
export function abbina(due,chi){
 const [a,b]=[list(due?.[0]),list(due?.[1])],ka=new Set(a.map(chi)),kb=new Set(b.map(chi));
 return [a.filter(x=>kb.has(chi(x))),a.filter(x=>!kb.has(chi(x))),b.filter(x=>!ka.has(chi(x)))];
}
/** «ha rifatto 4 scelte su 5»: quello che viene dopo il nome. */
export function haRifatto({uguali:k,prima:n,seconda:m}){
 if(k===n)return (n===1?'ha rifatto la stessa scelta':'ha rifatto le stesse '+n0(n)+' scelte')+(m>n?' e ne ha aggiunt'+(m-n===1?'a 1':'e '+n0(m-n)):'');
 if(!k)return n===1?'ha cambiato la sua scelta':'ha cambiato tutte e '+n0(n)+' le scelte';
 return 'ha rifatto '+n0(k)+(k===1?' scelta su ':' scelte su ')+n0(n);
}
const PAROLE={su:'sale',giu:'scende',ferma:'resta fermo'};

/** Una riga del disegno: la scelta con il suo punto a sinistra (prima volta) e a destra (seconda), uniti se è la stessa. Le scelte diverse stanno di fronte, senza linea. */
function riga(a,b,scrivi){
 const voce=(x,quando,cls)=>{if(!x)return null;const [testo,parlato]=scrivi(x),e=h('span','gem-voce '+cls,testo);e.setAttribute('role','img');e.setAttribute('aria-label',parlato+': '+quando);return e},punto=pieno=>{const e=h('i','gem-punto'+(pieno?' is-pieno':''));e.setAttribute('aria-hidden','true');return e};
 return a===b?h('div','gem-riga is-uguale',punto(true),voce(a,'tutte e due le volte','is-tutte'),punto(true)):h('div','gem-riga',punto(!!a),voce(a,'solo la prima volta','is-prima'),voce(b,'solo la seconda volta','is-seconda'),punto(!!b));
}
function righe(due,chi,scrivi){
 const [uguali,prima,seconda]=abbina(due,chi),out=uguali.map(x=>riga(x,x,scrivi));
 for(let i=0;i<Math.max(prima.length,seconda.length);i++)out.push(riga(prima[i],seconda[i],scrivi));
 return out;
}
function carta(f,x,scelte,l,p){
 const c=conta(x,l.id),titolo=k=>str(f.nomi?.[k],String(k).replace(/\.MI$/,'')).replace(/ per (\d)/g,' per\u00a0$1');
 const mossa=([azione,k])=>azione==='ferma'?[h('b',null,'Resta ferma'),'Resta ferma']:azione==='errore'?['Ordini non validi','Ordini non validi']:[[h('b',null,azione==='compra'?'Compra':'Vende'),' '+titolo(k)],(azione==='compra'?'Compra ':'Vende ')+titolo(k)];
 const dritta=([k,v])=>{const [prima,...resto]=titolo(k).split(' ');return [[h('span','insieme',h('span','gem-verso is-'+verso(v),icona(verso(v))),' '+prima),resto.length?' '+resto.join(' '):null],titolo(k)+' '+PAROLE[verso(v)]]};      // la freccia resta attaccata al nome
 const box=h('div','gem-carta',h('h3',null,nomeAi(p),' ',haRifatto(c)));box.style.setProperty('--c',p._line);
 const mosse=righe(scelte?.sfide?.[l.id],m=>m[0]+m[1],mossa),dritte=righe(scelte?.dritte,d=>d[0]+verso(d[1]),dritta),punta='Titoli su cui punta';
 const disegno=h('div','gem-disegno',h('div','gem-volte',h('span',null,'prima volta'),h('span',null,mosse.length?str(l.nome):punta),h('span',null,'seconda')),mosse,mosse.length&&dritte.length?h('p','gem-gruppo',punta):null,dritte);
 disegno.setAttribute('role','group');disegno.setAttribute('aria-label',p._label+', le scelte delle due volte');box.append(disegno);
 return box;
}

// ---- i numeri dell'ultima prova: quanto si somigliano i due conti e quanto cambia la fiducia
function tabella(teste,righe_){
 const t=h('table','tt-table fort-tabella gem-tabella'),tr=t.createTHead().insertRow(),body=t.createTBody();
 teste.forEach((x,i)=>{const th=h('th',i?'is-num':'',x);th.scope='col';tr.append(th)});
 for(const [p,nota,...altre] of righe_){const r=body.insertRow(),th=h('th',null,nomeAi(p),nota?h('small',null,nota):null);th.scope='row';r.append(th,...altre.map(v=>h('td','is-num',v)))}
 return t;
}
function conti(f,x,l,chi){
 const fid=v=>num(v)===null?'—':n0(v)+(num(f.scala)===100?'%':''),righe_=chi.map(p=>({p,v:x.ai[p.id].sfide?.[l.id]})).filter(y=>num(y.v?.conto)!==null);if(!righe_.length)return null;
 return h('div','gem-parte',h('h3',null,'Che cosa cambierebbe nel conto?'),h('p','hint','Se quella sera si fosse eseguita l’altra risposta: quanti euro su 100 sarebbero rimasti negli stessi titoli. Accanto, la fiducia che l’AI ha dichiarato la prima e la seconda volta'+(num(f.scala)===100?'.':', da 1 a 5.')),
  tabella(['AI','Uguali su 100','Fiducia'],righe_.map(({p,v})=>[p,null,h('b',null,n0(v.conto)),list(v.fiducia)[0]===list(v.fiducia)[1]?fid(list(v.fiducia)[0]):fid(list(v.fiducia)[0])+' → '+fid(list(v.fiducia)[1])])));
}

// ---- con chi va più d'accordo: le previsioni uguali per tutte (dieci mercati e sei testa a testa), con sé stessa e con l'altra AI più vicina
/** {su, sue, altre: [id…], quante}: in tutte le settimane, quante volte su 100 ha detto lo stesso verso con sé stessa e con le AI che le somigliano di più, sulle stesse domande. */
export function accordo(prove,id){
 const con={};for(const s of prove)for(const [z,x] of Object.entries(s.ai?.[id]?.con||{})){const y=con[z]??=[0,0,0];list(x).forEach((v,i)=>y[i]+=num(v)||0)}
 const quote=Object.entries(con).filter(([,x])=>x[2]).map(([z,[q,k,n]])=>({z,n,q:Math.round(q/n*100),k:Math.round(k/n*100)})),quante=Math.max(-1,...quote.map(x=>x.q)),prime=quote.filter(x=>x.q===quante);
 return prime.length?{su:prime[0].n,sue:prime[0].k,quante,altre:prime.map(x=>x.z)}:null;
}
const nomiDi=(ids,players)=>elenco(ids.map(id=>str(players.find(p=>p.id===id)?._label,id)));
/** La notizia, quando c'è: chi va d'accordo con un'altra AI più che con sé stessa. */
function sorpresa(s,chi,players){
 const x=chi.map(p=>({p,a:accordo(s,p.id)})).filter(y=>y.a&&y.a.quante>y.a.sue),quando=s.length===1?'quella sera ':'';if(!x.length)return '';
 return x.length===1?'Sulle previsioni uguali per tutte '+quando+x[0].p._label+' è andata d’accordo con '+nomiDi(x[0].a.altre,players)+' più che con sé stessa.':'Sulle previsioni uguali per tutte '+quando+elenco(x.map(y=>y.p._label))+' sono andate d’accordo con un’altra AI più che con sé stesse.';
}
function conChi(s,chi,players){
 const righe_=chi.map(p=>({p,a:accordo(s,p.id)})).filter(x=>x.a);if(!righe_.length)return null;
 const box=h('div','gem-accordi');
 for(const {p,a} of righe_){
  const barra=(nome,n,colore)=>{const e=h('div','gem-barra',h('span',null,nome),h('i'),h('b','num',n0(n)+'%'));e.style.setProperty('--c',colore);e.style.setProperty('--n',n+'%');return e};
  const e=h('div','gem-accordo',nomeAi(p),barra('con sé stessa',a.sue,p._line),barra('con '+nomiDi(a.altre,players),a.quante,a.altre.length===1&&players.find(x=>x.id===a.altre[0])?._line||'#99aaa6'));
  e.setAttribute('role','img');e.setAttribute('aria-label',p._label+': stesso verso '+n0(a.sue)+' volte su 100 con sé stessa, '+n0(a.quante)+' con '+nomiDi(a.altre,players));box.append(e);
 }
 return h('div','gem-parte',h('h3',null,'Con chi va più d’accordo?'),
  h('p','hint','Quante volte ha detto lo stesso verso, su '+n0(Math.max(...righe_.map(x=>x.a.su)))+' previsioni uguali per tutte: la seconda volta, e insieme all’AI che le somiglia di più.'),box);
}

// ---- i soldi: cinque giornate di borsa dopo, quanto si sarebbero allontanati i due conti
const giudicate=(f,l,chi)=>chi.map(p=>({p,v:f.somme?.[l.id]?.[p.id]})).filter(x=>num(x.v?.settimane)>0);
/** «In cinque giornate di borsa, fra una risposta e l’altra ballano in media 55 € su questo conto.» Vuota finché nessuna prova è giudicata. */
function quantoPesa(f,l,chi){
 const x=giudicate(f,l,chi);if(!x.length)return '';
 const euro=somma(x,y=>y.v.euro)/x.length;
 return euro<.005?'Finora con l’una o con l’altra i conti sarebbero uguali.':'In cinque giornate di borsa, fra una risposta e l’altra ballano in media '+(euro<10?money(euro,l.valuta):n0(euro)+' '+(l.valuta==='EUR'?'€':str(l.valuta,'')))+' su questo conto.';
}
function soldi(f,s,l,chi){
 const x=giudicate(f,l,chi),fino=s.at(-1).fino_a,parte=(...y)=>h('div','gem-parte',h('h3',null,'E i soldi?'),...y);
 if(!x.length)return parte(h('p','hint','Quale delle due avrebbe reso di più si vede dopo cinque giornate di borsa'+(fino?', '+date(fino,'long').toLowerCase():'')+'. Non dirà quale risposta era giusta: serve a misurare quanto pesa il caso.'));
 const n=Math.max(...x.map(y=>y.v.settimane)),valore=v=>h('b',signOf(v),format(v,1,true,1)+'%');
 return parte(h('p','hint','Il guadagno in cinque giornate di borsa senza più toccare il conto, '+(n===1?'nella prima settimana giudicata; la distanza è in punti.':'sommando '+n0(n)+' settimane; la distanza è in punti, in media a settimana.')+' È il peso del caso: non dice quale risposta era giusta.'),
  tabella(['AI','Prima','Seconda'],x.map(({p,v})=>[p,'distanza '+format(v.scarto,2,false,2),valore(v.prima),valore(v.seconda)])));
}

/** Settimana per settimana: una colonnina per prova, alta quanto le scelte che sono tornate. Solo con almeno tre settimane. */
function settimane(s,l,chi){
 if(s.length<3)return null;
 const viste=s.slice(-26),box=h('div','gem-settimane'),una=viste.map(x=>date(x.data,'short'));
 for(const p of chi){
  const v=viste.map(x=>x.ai?.[p.id]?conta(x.ai[p.id],l.id).quota:null),note=v.filter(x=>x!==null);if(!note.length)continue;
  const media=Math.round(somma(note,x=>x)/note.length),riga_=h('div','gem-settimana',h('div','fort-riga-testa',nomeAi(p),h('span',null,'in media ',h('b',null,n0(media)))),h('div','gem-colonne',v.map(x=>{const e=h('i',x===null?'is-vuota':'');if(x!==null)e.style.setProperty('--v',Math.max(3,x).toFixed(0)+'%');return e})));
  riga_.style.setProperty('--c',p._line);riga_.setAttribute('role','img');riga_.setAttribute('aria-label',p._label+', scelte rifatte ogni settimana, su 100: '+v.map((x,i)=>una[i]+' '+(x===null?'manca':n0(x))).join(', '));box.append(riga_);
 }
 box.append(h('div','fort-riga-testa gem-date',h('span',null,una[0]),h('span',null,una.at(-1))));box.style.setProperty('--quante',viste.length);
 return h('div','gem-parte',h('h3',null,'Settimana per settimana'),h('p','hint','Quante scelte sono tornate uguali ogni volta: colonna piena, o 100, vuol dire due risposte uguali.'),box);
}

function metodo(f,s){
 const x=s.at(-1),file=(t,u)=>{const a=link(new URL(u,source).href,'file',t+' ↗');a.target='_blank';a.rel='noopener';return a},id=encodeURIComponent(str(x.id,''));
 return h('div','gem-parte',h('h3',null,'Come abbiamo fatto i conti'),h('ul','steps',
  h('li',null,'La seconda domanda parte quando le buste della gara sono già chiuse'+(num(x.minuti)?', questa volta '+n0(x.minuti)+' minuti dopo':'')+'. È lo stesso foglio, parola per parola, in una chat nuova. In mezzo può uscire qualche notizia: le AI cercano anche sul web.'),
  h('li',null,'Una scelta è comprare o vendere un titolo, restare ferma, o puntare su un titolo per il giorno dopo. È la stessa se tornano il titolo e il verso, anche se cambiano i soldi.'),
  h('li',null,'Le previsioni uguali per tutte sono dieci mercati e sei testa a testa: conta se dice che salgono, scendono o restano fermi.'),
  h('li',null,'Per i soldi il programma parte dal conto di quella sera, esegue l’una o l’altra risposta con i costi della gara e poi non tocca più niente per '+(NUMERI[f.sedute]||n0(f.sedute))+' giornate di borsa.'),
  h('li',null,'Chi non risponde la seconda volta manca e basta. La seconda risposta non si esegue mai e non prende il posto della prima, nemmeno se sembra migliore.')),
  h('div','file-links',file('Risposte della prima volta','giri/'+id+'/buste.json'),file('Risposte della seconda','gemelli/'+id+'.json')));
}

/** «Lunedì 4 gennaio le quattro AI hanno rifatto 14 scelte su 29.» e che cosa vuol dire. */
export function risposta(settimana,lid){
 const c=Object.values(settimana.ai||{}).map(x=>conta(x,lid)),k=somma(c,x=>x.uguali),n=somma(c,x=>x.prima),altre=n-k,quando=date(settimana.data,'long');
 return [quando+(c.length===1?' una AI ha rifatto ':' le '+(NUMERI[c.length]||n0(c.length))+' AI hanno rifatto ')+n0(k)+(k===1?' scelta su ':' scelte su ')+n0(n)+'.',
  !altre?'Stessa domanda, stesse scelte.':altre===1?'Una è cambiata, e la domanda era la stessa.':'Le altre '+n0(altre)+' sono cambiate, e la domanda era la stessa.'];
}

function riquadro(f,s,l,players){
 const x=s.at(-1),chi=players.filter(p=>x.ai[p.id]).map(p=>({p,q:conta(x.ai[p.id],l.id).quota})).sort((a,b)=>b.q-a.q).map(y=>y.p),[frase,poi]=risposta(x,l.id),manca=Object.entries(x.mancano||{});
 const box=h('section','panel gem-panel',h('div','panel-header',h('div','panel-head-text',h('h2','panel-title',h('span','title-icon',svg('prev-icon','0 0 24 24',DUE_FOGLI)),h('span',null,'Se rifacciamo la stessa domanda?')),
  h('p','panel-sub','Una sera a settimana, a gara chiusa, ogni AI riceve di nuovo la stessa identica domanda, in una chat nuova. La seconda risposta non conta: serve a vedere quanto c’è di scelta e quanto di caso.'))),
  h('p','prev-lead is-small',h('span',null,frase),h('span',null,poi)),
  h('p','hint','Ogni riga è una scelta: i due punti sono uniti quando è tornata uguale.'),
  h('div','gem-carte',chi.map(p=>carta(f,x.ai[p.id],f.scelte[p.id],l,p))));
 if(manca.length)box.append(h('p','hint',manca.map(([id,perche])=>str(players.find(p=>p.id===id)?._label,id)+' la seconda volta manca: '+str(perche).replace(/'/g,'’')+'.').join(' ')));
 const note=[sorpresa(s,chi,players),quantoPesa(f,l,chi),s.length===1?'È una sera sola: per capire se è un’abitudine servono settimane.':s.length===2?'Sono due sere sole: per capire se è un’abitudine servono settimane.':''].filter(Boolean);
 if(note.length)box.append(h('p','note',note.join(' ')));
 const fondo=details('gem-tutto','Per chi vuole tutti i numeri',h('div','gem-parti',conti(f,x,l,chi),conChi(s,chi,players),soldi(f,s,l,chi),metodo(f,s)));
 box.append(...[settimane(s,l,chi),fondo].filter(Boolean));
 return box;
}
