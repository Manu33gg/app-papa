// «Tu contro le AI»: papà dice anche lui se le azioni dei testa a testa salgono o scendono. Può cambiare idea fino alle 9:00 di Roma del giorno
// previsto; la sera vede se ha indovinato e se ha fatto meglio delle AI. Per tutti conta solo il verso, e solo sulle azioni a cui ha risposto lui.
// Le risposte restano su questo telefono (localStorage, chiave «arena-tu»): non vanno né al sito né alle AI.
import {records,num,str,date,money,pct,articolo} from './dati.js';
import {h,link,button,svg,icona,details} from './ui.js';

const CHIAVE='arena-tu',GIORNI=400,DICE={su:'sale',giu:'scende'},DICEVA={su:'saliva',giu:'scendeva'};
const PERSONA='M8 7.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 21a7.5 7.5 0 0 1 15 0',MANDA='M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6';
const parola=n=>['zero','una','due','tre','quattro','cinque','sei','sette','otto'][n]??String(n);
const maiuscola=s=>s.charAt(0).toUpperCase()+s.slice(1),minuscola=s=>s.charAt(0).toLowerCase()+s.slice(1);
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1);
const inOrdine=players=>players.filter(p=>p.tipo==='ai').sort((a,b)=>a._label.localeCompare(b._label)),nomiAi=players=>inOrdine(players).map(p=>[p.id,p._label]);
const verso=v=>{const n=num(v);return n===null?'':n>=.05?'su':n<=-.05?'giu':'ferma'};      // la soglia delle AI (QUASI_FERMA in arena/previsioni.py)
const qui=()=>'questo '+(globalThis.matchMedia?.('(pointer: fine)').matches?'computer':'telefono');
const avvisa=testo=>document.dispatchEvent(new CustomEvent('arena:avviso',{detail:testo}));

// ---- il tempo: conta l'ora di Roma, anche se il telefono è in un altro paese
const GIORNO_ROMA=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}),ORA_ROMA=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',hour:'2-digit',hourCycle:'h23'});
/** Che giorno è a Roma: «2027-01-04». */
export function giornoRoma(t=Date.now()){
 const p=Object.fromEntries(GIORNO_ROMA.formatToParts(t).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
const giornoDopo=(per,n=1)=>new Date(Date.parse(per+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
/** Le 9:00 di Roma di quel giorno, in millisecondi: d'inverno sono le 8:00 di Greenwich, d'estate le 7:00. */
export function apertura(per){
 const t=Date.parse(per+'T09:00:00Z'),ora=Number(ORA_ROMA.format(t));
 return t-(ora-9)*36e5;
}
/** Le azioni di quella giornata: quelle con almeno una previsione delle AI, le stesse che si vedono in pagina. */
const azioni=g=>records(g?.duelli).filter(d=>records(g.fatte).some(v=>v.tipo==='ai'&&records(v.titoli).some(t=>t.simbolo===d.simbolo)));
/** Si può ancora rispondere? Fino alle 9:00, e comunque mai dopo che si è visto un prezzo di quel giorno. */
export const siGioca=(g,t=Date.now())=>!g?.finita&&azioni(g).length>0&&t<apertura(g.per)&&!records(g.duelli).some(d=>num(d.vero?.pct)!==null);
const giornoDetto=per=>{const oggi=giornoRoma();return per===oggi?'Oggi':per===giornoDopo(oggi,-1)?'Ieri':date(per,'long')};
const inBreve=g=>{const oggi=giornoRoma();return g.per===oggi?'oggi':g.per===giornoDopo(oggi)?'domani':str(g.quando,date(g.per,'long').toLowerCase())};
const laSera=g=>({oggi:'stasera',domani:'domani sera'}[inBreve(g)]||inBreve(g).split(' ')[0]+' sera');
/** «fino a lunedì alle 9:00»; se il telefono non è sull'ora italiana si dice che è l'ora di Roma. */
const oraDiRoma=g=>new Date(apertura(g.per)).getHours()===9?'':', ora di Roma';
const finoA=(g,conData=false)=>{const q=inBreve(g);return 'fino '+(q==='oggi'?'':'a '+(conData?q:q.split(' ')[0])+' ')+'alle 9:00'+oraDiRoma(g)};

// ---- la memoria del telefono
let scorta=null;                // se il telefono non lascia salvare, le risposte valgono finché l'app resta aperta
let testo=null,pronta=null;     // la memoria già letta e controllata: si rilegge solo se è cambiata (anche da un'altra finestra)
const haRisposto=x=>!!x&&Object.keys(x.risposte).length>0,coppia=x=>Array.isArray(x)&&x.length===2&&x.every(Number.isInteger);
const punteggi=x=>x&&coppia(x.tu)?Object.fromEntries(Object.entries(x).filter(([,v])=>coppia(v))):null;
/** {nome, giorni: {giorno: {risposte: {azione: 'su'|'giu'}, esito: {tu: [giuste, contate], claude: […]}}}, prima, meglio, spiegato, invito}. */
export function leggi(){
 if(scorta)return scorta;
 let ora=null,j=null;try{ora=localStorage.getItem(CHIAVE)}catch{}
 if(pronta&&ora===testo)return pronta;
 try{j=JSON.parse(ora)}catch{}
 const s={v:1,nome:str(j?.nome,'').slice(0,18),giorni:{},prima:punteggi(j?.prima)||{},meglio:coppia(j?.meglio?.conto)?j.meglio:null,spiegato:str(j?.spiegato,''),invito:str(j?.invito,'')};
 for(const [per,x] of Object.entries(j?.giorni||{})){
  if(!/^\d{4}-\d\d-\d\d$/.test(per)||!x||typeof x!=='object')continue;
  const esito=punteggi(x.esito);s.giorni[per]={risposte:Object.fromEntries(Object.entries(x.risposte||{}).filter(([,v])=>v==='su'||v==='giu')),...(esito?{esito}:{})};
 }
 testo=ora;return pronta=s;
}
/** Salva; oltre le 400 giornate le più vecchie restano solo nel conto totale. Risponde falso se il telefono non lascia salvare. */
export function salva(s){
 for(const per of Object.keys(s.giorni).sort().slice(0,-GIORNI)){
  s.meglio=migliore({meglio:s.meglio,giorni:{[per]:s.giorni[per]}});somma(s.prima,s.giorni[per].esito);delete s.giorni[per];
 }
 try{const nuovo=JSON.stringify(s);localStorage.setItem(CHIAVE,nuovo);testo=nuovo;pronta=s;scorta=null;return true}catch{scorta=s;return false}
}
const somma=(tot,esito)=>{for(const [chi,[ok,n]] of Object.entries(esito||{})){const x=tot[chi]||(tot[chi]=[0,0]);x[0]+=ok;x[1]+=n}return tot};
/** Le giornate giocate e già giudicate, dalla più recente. */
const giudicate=s=>Object.keys(s.giorni).filter(per=>s.giorni[per].esito).sort().reverse();
/** Quante ne ha prese ognuno dall'inizio: {tu: [giuste, contate], claude: […]}. */
export const totale=s=>giudicate(s).reduce((t,per)=>somma(t,s.giorni[per].esito),somma({tu:[0,0]},s.prima));
/** Quanti giorni di gioco di fila: se quello ancora aperto manca non si perde niente, un giorno saltato interrompe. */
export function serie(s){let n=0;for(const per of Object.keys(s.giorni).sort().reverse()){if(!haRisposto(s.giorni[per]))break;n++}return n}
/** La giornata con più risposte giuste; a parità quella con meno sbagli, poi la più recente. */
export function migliore(s){
 let m=s.meglio;for(const per of giudicate(s)){const [ok,n]=s.giorni[per].esito.tu;if(ok&&(!m||ok>m.conto[0]||ok===m.conto[0]&&n<m.conto[1]))m={per,conto:[ok,n]}}
 return m;
}

// ---- chi ha indovinato
/** Una giornata: {tu: [giuste, contate], claude: […], …}, solo sulle azioni a cui ha risposto lui. Un'azione rimasta ferma o senza prezzo ufficiale
 *  non conta per nessuno, come per le AI (arena/previsioni.py). «perOra»: a borsa aperta, con i prezzi del momento. */
export function esitoDi(g,risposte,perOra=false){
 const out={tu:[0,0]},segna=(chi,giusta)=>{const x=out[chi]||(out[chi]=[0,0]);x[0]+=giusta?1:0;x[1]++};
 for(const d of azioni(g)){
  const mia=risposte[d.simbolo],vero=verso(d.vero?.pct);if(!mia||!DICE[vero]||!(d.vero.definitivo||perOra))continue;
  segna('tu',mia===vero);
  for(const v of records(g.fatte)){const t=v.tipo==='ai'&&records(v.titoli).find(x=>x.simbolo===d.simbolo);if(t)segna(v.giocatore,t.esito?t.esito.giusta:verso(t.variazione)===vero)}
 }
 return out;
}
/** Rimette a posto la memoria con i dati appena letti: gli esiti delle giornate giudicate e i giorni di gioco saltati (servono alla serie). */
export function registra(data){
 const s=leggi(),d=data.previsioni,primo=Object.keys(s.giorni).sort()[0];let nuovo=false;if(!primo)return s;
 for(const g of [...records(d?.giorni),...records(d?.attese)]){
  if(g.per<primo||!azioni(g).length||siGioca(g))continue;
  const mio=s.giorni[g.per];if(!mio){s.giorni[g.per]={risposte:{}};nuovo=true;continue}
  if(!g.finita||!haRisposto(mio))continue;
  const esito=esitoDi(g,mio.risposte);if(JSON.stringify(esito)!==JSON.stringify(mio.esito)){mio.esito=esito;nuovo=true}
 }
 if(nuovo)salva(s);return s;
}
/** Le AI contro di lui: chi ha indovinato di meno, uguale e di più. Si guarda la parte di giuste: un'AI assente su un'azione ne ha contate meno. */
export function confronta(esito,ai){
 const [ok,n]=esito.tu,out={battute:[],pari:[],meglio:[]};
 for(const [id,nome] of ai){const x=esito[id];if(!x?.[1])continue;const d=ok*x[1]-x[0]*n;out[d>0?'battute':d<0?'meglio':'pari'].push(nome)}
 return out;
}
/** Il risultato in una frase: «Hai battuto Grok e Gemini.»; per l'immagine, se lui ha scritto un nome, si parla di lui («… ha battuto Grok e Gemini.»). */
export function risultato(esito,ai,nome=''){
 const [ok,n]=esito.tu,{battute,pari,meglio}=confronta(esito,ai),tutte=battute.length+pari.length+meglio.length,ha=nome?nome+' ha':'Hai';
 if(!n)return 'Non conta: le azioni sono rimaste ferme o manca il prezzo.';
 if(ok===n&&n>3)return (nome?nome+' le ha':'Le hai')+' indovinate tutte!';
 if(!tutte)return (nome?nome+' ne ha':'Ne hai')+' indovinate '+ok+' su '+n+'.';
 if(battute.length===tutte&&tutte>1)return ha+' battuto tutte e '+parola(tutte)+' le AI!';
 if(battute.length)return ha+' battuto '+elenco(battute)+'.';
 if(pari.length===tutte)return 'Tutti alla pari: '+ok+' su '+n+'.';
 return pari.length?ha+' fatto come '+elenco(pari)+'.':'Le AI ne hanno indovinate di più.';
}
/** La seconda frase, più piccola: chi ha fatto meglio, o una parola gentile. */
export function seguito(esito,ai){
 const [ok,n]=esito.tu,{battute,pari,meglio}=confronta(esito,ai),tutte=battute.length+pari.length+meglio.length,sopra='Meglio di te '+(meglio.length===1?'solo ':'')+elenco(meglio)+'.';
 if(!n||!tutte)return '';
 if(ok===n&&n>3)return battute.length===tutte&&tutte>1?'Hai battuto tutte e '+parola(tutte)+' le AI.':battute.length?'Hai battuto '+elenco(battute)+'.':'E anche le AI: siete tutti alla pari.';
 if(battute.length)return battute.length===tutte?'Complimenti: '+ok+' su '+n+'.':meglio.length?sopra:'Nessuna ha fatto meglio di te.';
 return pari.length===tutte?'Nessuno è davanti, nessuno è dietro.':pari.length?sopra+' Alla prossima!':'Può capitare. Alla prossima!';
}

// ---- in pagina
const rifare=new WeakMap();     // elemento in pagina → la funzione che lo rimette a posto
const aggiorna=()=>document.querySelectorAll('.tu-riga,.tu-panel').forEach(e=>rifare.get(e)?.());
globalThis.document?.addEventListener('visibilitychange',()=>{if(!document.hidden)aggiorna()});
let sveglia=0;
/** Alle 9:00 le risposte si chiudono da sole, anche con la pagina aperta. */
function puntaSveglia(g){clearTimeout(sveglia);const manca=apertura(g.per)-Date.now();if(manca>0&&manca<2**31)sveglia=setTimeout(aggiorna,manca+300)}
const persona=()=>svg('prev-icon','0 0 24 24',PERSONA);

function tocca(box,g,d,v){
 if(!siGioca(g)){aggiorna();avvisa('Sono passate le 9:00: per questa giornata le risposte sono chiuse.');return}
 const s=leggi(),mio=s.giorni[g.per]||(s.giorni[g.per]={risposte:{}}),prima=azioni(g).filter(x=>mio.risposte[x.simbolo]).length;
 mio.risposte[d.simbolo]=v;const salvate=salva(s),dopo=azioni(g).filter(x=>mio.risposte[x.simbolo]).length;
 const y=box.getBoundingClientRect().top;aggiorna();      // il riquadro sopra può cambiare altezza: il tasto deve restare sotto il dito
 const salto=box.getBoundingClientRect().top-y;if(Math.abs(salto)>1)scrollBy({top:salto,behavior:'instant'});
 if(!salvate)avvisa(maiuscola(qui())+' non riesce a salvare: le risposte valgono finché l’app resta aperta.');
 else if(dopo>prima&&dopo===azioni(g).length)avvisa('Fatto, hai risposto a tutte! '+maiuscola(laSera(g))+' vedi chi ha indovinato di più.');
}
/** Dopo le 9:00: [icona, in evidenza, il resto]. */
function comeStaAndando(g,d,mia){
 const vero=verso(d.vero?.pct),ok=mia===vero,dicevi='Avevi detto che '+DICEVA[mia]+'.',dici='Hai detto che '+DICE[mia]+'.';
 if(g.finita)return !d.vero?.definitivo?['info','Per ora non conta: manca il prezzo ufficiale.',dicevi]:vero==='ferma'?['ferma','È rimasta ferma: non conta per nessuno.',dicevi]:ok?['si','Hai indovinato!',dicevi]:['no','Questa volta no.',dicevi];
 if(!vero)return [mia,dici,g.per===giornoRoma()?'Si vede stasera, a borsa chiusa.':'Il risultato arriva con il prossimo aggiornamento.'];
 return [mia,dici,vero==='ferma'?'Per ora è ferma.':ok?'Per ora hai ragione.':'Per ora '+DICE[vero]+'.'];
}
/** Nella scheda di un'azione: «E tu che dici?» con i due tasti; dopo le 9:00 la risposta data e, la sera, se ha indovinato. */
export function rispostaTu(g,d,nome,data){
 if(data.esempio)return null;
 const box=h('div','tu-riga');box.dataset.per=g.per;const domanda=h('p','tu-domanda'),nota=h('p','tu-nota'),tasti=h('div','tu-tasti');
 for(const v of ['su','giu']){const b=button(null,'tu-tasto is-'+v,()=>tocca(box,g,d,v));b.append(icona(v),h('span',null,maiuscola(DICE[v])));b.dataset.verso=v;tasti.append(b)}
 domanda.setAttribute('aria-live','polite');tasti.setAttribute('role','group');tasti.setAttribute('aria-label',nome+': sale o scende?');
 const fai=()=>{
  const mia=leggi().giorni[g.per]?.risposte[d.simbolo];
  if(siGioca(g)){
   domanda.textContent=mia?'Tu dici che '+DICE[mia]+'.':'E tu che dici?';nota.textContent=mia?'Puoi cambiare '+finoA(g)+'.':'';nota.hidden=!mia;
   for(const b of tasti.children)b.setAttribute('aria-pressed',String(b.dataset.verso===mia));
   box.classList.toggle('is-detta',!!mia);if(!box.firstChild)box.append(domanda,tasti,nota);return true;
  }
  if(!mia){box.remove();return false}
  const [segno,forte,resto]=comeStaAndando(g,d,mia);box.className='tu-riga is-chiusa is-'+segno;
  box.replaceChildren(h('span',segno==='si'?'prev-mark is-ok':segno==='no'?'prev-mark is-no':'tu-verso is-'+segno,icona(segno)),h('p',null,h('b',null,forte),' '+resto));return true;
 };
 rifare.set(box,fai);return fai()?box:null;
}

let mando=false;
async function manda(dati){
 if(mando)return;mando=true;avvisa('Preparo l’immagine…');
 try{await (await import('./tu-immagine.js')).mandaRisultato(dati,avvisa)}catch{avvisa('Impossibile preparare l’immagine. Riprova.')}finally{mando=false}
}
/** La tabella: lui e le AI, prima chi ha fatto meglio nell'ultima giornata; a parità lui sta davanti. */
function tabella(righe,ultimo){
 const t=h('table','tt-table tu-table');t.setAttribute('aria-label','Quante azioni ha indovinato ognuno');const tr=t.createTHead().insertRow(),body=t.createTBody(),parte=x=>x?.[1]?x[0]/x[1]:-1;
 for(const [x,c] of [[h('span','prev-sr','Chi'),''],[['Oggi','Ieri'].find(x=>x===giornoDetto(ultimo))||date(ultimo,'short'),'is-num'],['Dall’inizio','is-num']]){const th=h('th',c,x);th.scope='col';tr.append(th)}
 const primo=k=>Math.max(...righe.map(r=>parte(r[k])));
 for(const r of righe){
  const nome=h('span','tt-name',r.nome),riga=body.insertRow(),th=h('th',null,nome);nome.style.setProperty('--c',r.colore);th.scope='row';riga.className=r.tu?'is-tu':'';riga.append(th);
  for(const k of ['oggi','sempre'])riga.append(h('td','is-num'+(parte(r[k])===primo(k)&&parte(r[k])>0?' is-first':''),r[k]?.[1]?h('span',null,h('b',null,String(r[k][0])),h('small',null,' su '+r[k][1])):'—'));
 }
 return t;
}
function riempi(box,data,players,spiega){
 const s=registra(data),attese=records(data.previsioni?.attese).filter(g=>azioni(g).length),aperta=attese.find(g=>siGioca(g)),chiusa=attese.find(g=>!siGioca(g)&&haRisposto(s.giorni[g.per])),ultimo=giudicate(s)[0];
 const ai=inOrdine(players),nomi=nomiAi(players),risposteDate=g=>azioni(g).filter(d=>s.giorni[g.per]?.risposte[d.simbolo]).length,quante=n=>parola(n)+(n===1?' azione':' azioni');
 const testa=h('h2','panel-title',h('span','title-icon',persona()),h('span',null,'Tu contro le AI')),privato='Le tue risposte restano su '+qui()+'.';
 if(aperta)puntaSveglia(aperta);
 if(!Object.values(s.giorni).some(haRisposto)){
  if(!aperta||!spiega)return false;
  box.replaceChildren(testa,h('p','tu-lead','Sale o scende? Dillo anche tu.'),h('p','tu-seguito','I tasti «Sale» e «Scende» sono qui sotto, in ogni azione: '+laSera(aperta)+' vedi se hai indovinato più delle AI.'),h('p','tu-privato','Hai tempo '+finoA(aperta,true)+'. '+privato));return true;
 }
 // che cosa c'è in ballo: la giornata aperta e quella in corso
 const inBallo=[];
 if(chiusa){
  const [ok,n]=esitoDi(chiusa,s.giorni[chiusa.per].risposte,true).tu,vecchia=chiusa.per<giornoRoma();
  inBallo.push([n?(ultimo&&!vecchia?'Oggi, per ora, ne hai indovinate ':'Per ora ne hai indovinate ')+ok+' su '+n+'.':(ultimo?maiuscola(inBreve(chiusa))+' hai risposto a ':'Hai risposto a ')+quante(risposteDate(chiusa))+'.',vecchia?'Il risultato arriva con il prossimo aggiornamento.':n?'Si decide stasera, a borsa chiusa.':'Stasera vedi chi ha indovinato di più.']);
 }
 if(aperta){
  const n=risposteDate(aperta),tot=azioni(aperta).length;
  inBallo.push(n?['Per '+inBreve(aperta)+' hai risposto a '+(n===tot?'tutte e '+parola(tot)+' le azioni.':quante(n)+' su '+parola(tot)+'.'),ultimo?'':maiuscola(laSera(aperta))+' vedi se hai indovinato più delle AI.']:['Per '+inBreve(aperta)+' tocca a te: '+quante(tot)+', c’è tempo fino alle 9:00'+oraDiRoma(aperta)+'.','']);
 }
 if(!ultimo){
  if(!inBallo.length)inBallo.push(['Il primo risultato arriva con il prossimo aggiornamento.','']);
  box.replaceChildren(testa,...inBallo.flatMap(([a,b],i)=>i?[h('p','tu-seguito',a+' '+b)]:[h('p','tu-lead',a),b?h('p','tu-seguito',b):'']).filter(Boolean),h('p','tu-privato',privato));return true;
 }
 const esito=s.giorni[ultimo].esito,sempre=totale(s),quando=giornoDetto(ultimo),n=serie(s),top=migliore(s),conta=giudicate(s).length;
 const parte=x=>x?.[1]?x[0]/x[1]:-1,righe=[{tu:true,nome:'Tu',colore:'var(--accent-gold)',oggi:esito.tu,sempre:sempre.tu},...ai.map(p=>({nome:p._label,colore:p._line,oggi:esito[p.id],sempre:sempre[p.id]}))].sort((a,b)=>parte(b.oggi)-parte(a.oggi)||(b.tu?1:0)-(a.tu?1:0)||parte(b.sempre)-parte(a.sempre));
 const schede=()=>document.querySelector('.tu-riga.is-chiusa[data-per="'+ultimo+'"]')?.closest('.tt-panel');
 const passo=[n>1?['Giochi da ',h('b',null,n+' giorni di fila'),'. ']:null,top&&conta>1?['Il tuo giorno migliore: ',h('b',null,top.conto.join(' su ')),', '+date(top.per,'long').toLowerCase()+'.']:null].filter(Boolean);
 const aperto=box.querySelector('#tu-nome')?.open,campo=h('input');campo.type='text';campo.id='tuNome';campo.maxLength=18;campo.value=s.nome;campo.placeholder='Tu';campo.autocomplete='off';
 const nome=details('tu-nome','Il nome nell’immagine: '+(s.nome||'Tu'),h('label','tu-campo','Scrivi un nome, o lascia vuoto per «Tu»',campo));if(aperto)nome.open=true;
 campo.oninput=()=>{const x=leggi();x.nome=campo.value.trim();salva(x);nome.querySelector('summary').textContent='Il nome nell’immagine: '+(x.nome||'Tu')};
 const invia=button(null,'share-btn',()=>{const chi=leggi().nome;void manda({per:ultimo,nome:chi,frase:risultato(esito,nomi,chi),righe:righe.map(r=>({...r,nome:r.tu&&chi?chi:r.nome,colore:r.tu?'#f5b942':r.colore})),serie:n,meglio:conta>1?top:null})});invia.append(svg('prev-icon','0 0 24 24',MANDA),h('span',null,'Manda il risultato'));
 box.replaceChildren(testa,h('div','tu-corpo',
  h('div','tu-detto',h('p','tu-lead',quando+' '+minuscola(risultato(esito,nomi))),seguito(esito,nomi)?h('p','tu-seguito',seguito(esito,nomi)):null,schede()?button('Vedi azione per azione','link-btn',()=>schede()?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})):null),
  tabella(righe,ultimo),
  h('div','tu-manda',passo.length?h('p','tu-serie',passo):null,esito.tu[1]?[invia,nome]:null)),
  inBallo.length?h('div','tu-ballo',inBallo.map(([a,b])=>h('p',null,h('b',null,a),b?' '+b:null))):null,
  h('p','tu-privato','Per tutti conta solo se sale o scende, e solo sulle azioni a cui hai risposto tu. '+privato));
 return true;
}
let dallInvito=false;
/** Il riquadro sopra i testa a testa: quante ne ha indovinate lui e quante le AI. Finché non ha mai giocato spiega il gioco in una riga, e solo il primo
 *  giorno o quando arriva dall'invito di «Oggi»: poi, se non gioca, la pagina resta com'è. */
export function riquadroTu(data,players){
 if(data.esempio)return null;
 const s=leggi(),oggi=giornoRoma(),spiega=dallInvito||!s.spiegato||s.spiegato===oggi,box=h('section','panel prev-panel tu-panel'),arriva=dallInvito;dallInvito=false;
 // la porta del conto arriva dopo la prima risposta: prima sarebbe l'unico tasto del riquadro, e porterebbe chi vuole dire «sale o scende» a un altro gioco
 const disegna=()=>{const c=riempi(box,data,players,spiega),conto=c&&Object.values(leggi().giorni).some(haRisposto)&&rigaConto(data);if(conto)box.append(conto);return c};
 rifare.set(box,()=>{if(!disegna())box.remove()});
 if(!disegna())return null;
 if(spiega&&s.spiegato!==oggi&&!Object.values(s.giorni).some(haRisposto)){s.spiegato=oggi;salva(s)}
 if(arriva)requestAnimationFrame(()=>box.scrollIntoView({block:'start',behavior:'instant'}));
 return box;
}

/** La porta di «Il tuo conto» (conto.js): sotto la classifica della Sfida 30k e in fondo al riquadro qui sopra. Qui si leggono solo le due righe che il conto lascia
 *  scritte (conto-memoria.js): il resto si carica quando si apre. Niente se ai dati manca il listino dei prezzi, o se la sfida è un'altra. */
export function rigaConto(data,l=null){
 const listino=data.listino;if(data.esempio||!records(data.leghe).some(x=>x.id===listino?.sfida)||!listino.mesi?.length||l&&l.id!==listino.sfida)return null;
 let x=null;try{x=JSON.parse(localStorage.getItem('arena-conto-breve'))}catch{}
 const v=num(x?.valore),attesa=num(x?.attesa),n=num(x?.pct),fresco=x?.dati===data.aggiornato;       // se intanto sono arrivati prezzi nuovi, quella cifra è di quando l'ha aperto
 return link('#tuo-conto','tu-conto',persona(),h('span',null,h('b',null,v!==null?'Il tuo conto: '+money(v,'EUR'):attesa?'Il tuo conto':'Gioca anche tu'),
  h('small',null,v!==null&&n!==null?[h('span','num '+(n>=.005?'is-pos':n<=-.005?'is-neg':''),pct(n)),fresco?' '+articolo('dal',date(x.dal,'short'))+'. Fuori gara.':' l’ultima volta che l’hai aperto.']:attesa?(fresco?'L’ordine aspetta la borsa: il conto comincia da lì.':'Aprilo per vedere se l’ordine è partito.'):'Hai 30.000 € finti, come le AI: compri e vendi, e vedi chi va meglio.')),h('span','row-chevron','›'));
}

/** In «Oggi», dentro la fascia delle previsioni: com'è andata a lui nell'ultima giornata giudicata. Niente se quel giorno non ha giocato. */
export function tuInBreve(data,players){
 const g=records(data.previsioni?.giorni)[0],esito=!data.esempio&&g&&registra(data).giorni[g.per]?.esito;
 return esito?.tu[1]?h('span','prev-teaser-last',h('b',null,'Tu contro le AI: '),minuscola(risultato(esito,nomiAi(players)))):null;
}
let invitoDi='';        // il giorno in cui la fascia si è vista in questa visita a «Oggi»: cambiando pagina non torna fino a domani
globalThis.addEventListener?.('hashchange',()=>{invitoDi=''});
/** La fascia sottile di «Oggi»: c'è una giornata aperta e lui non ha ancora risposto. Una volta al giorno, e si può chiudere. Sta sotto la classifica, quindi vale
 *  come vista quando entra davvero nello schermo: se papà non è arrivato fin lì, la ritrova la volta dopo. */
export function invitoTu(data,players){
 if(data.esempio)return null;
 const s=registra(data),oggi=giornoRoma(),g=records(data.previsioni?.attese).find(g=>siGioca(g));
 if(!g||haRisposto(s.giorni[g.per])||s.invito===oggi&&invitoDi!==oggi)return null;
 const vista=()=>{invitoDi=oggi;const x=leggi();if(x.invito!==oggi){x.invito=oggi;salva(x)}};
 const ultimo=giudicate(s)[0],fresco=ultimo&&ultimo===oggi&&s.giorni[ultimo].esito.tu[1],quante=maiuscola(parola(azioni(g).length))+' azioni';
 const a=link('#previsioni','tu-invito-link',persona(),h('span',null,h('b',null,fresco?'Oggi '+minuscola(risultato(s.giorni[ultimo].esito,nomiAi(players))):'E tu che dici?'),' '+(fresco?maiuscola(inBreve(g))+' si rigioca.':quante+(inBreve(g)==='oggi'?', c’è tempo fino alle 9:00'+oraDiRoma(g)+'.':': sale o scende?'))),h('span','row-chevron','›'));
 a.onclick=()=>{vista();dallInvito=true};
 const box=h('div','tu-invito',a);box.setAttribute('role','region');box.setAttribute('aria-label','Invito a giocare');const chiudi=button(null,'tu-chiudi',()=>{vista();invitoDi='';box.remove()});chiudi.append(icona('no'));chiudi.setAttribute('aria-label','Chiudi l’invito');box.append(chiudi);
 const occhio=new IntersectionObserver(v=>{if(v.some(x=>x.isIntersecting)){occhio.disconnect();vista()}},{threshold:.6});occhio.observe(box);return box;
}
