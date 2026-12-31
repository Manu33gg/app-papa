// La pagina «Giri»: il diario della gara, giro per giro. Chi ha giocato, chi è rimasto fermo, chi mancava e perché;
// toccando un giro si apre il suo verbale con la strategia e gli ordini di ogni AI.
import {records,list,str,date,format,num,money,perSoldi} from './dati.js';
import {h,link,panel,pageTitle,empty,who,swatch,tag,facts,details,actionTag,trustMeter,shortSymbol,accountHref} from './ui.js';
import {countdown} from './pagine.js';
import {source,fixture} from './sorgente.js';
import {mesiPrima,nomeMese} from './archivio.js';
import {prossimiMesi} from './appuntamenti.js';
import {regola,tenuti,tiene} from './promesse.js';

const ESITI={ordini:'ha giocato',ferma:'ferma',assente:'assente',violazione:'violazione'};
const verbali=new Map();
async function verbale(id){
 if(verbali.has(id))return verbali.get(id);
 const p=(async()=>{
  if(fixture)throw Error('esempio');
  const u=new URL('giri/'+encodeURIComponent(id)+'/verbale.json',source);
  const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error(String(r.status));const j=await r.json();if(!j?.verbale)throw Error('vuoto');return j;
 })();
 verbali.set(id,p);p.catch(()=>verbali.delete(id));return p;
}
function misura(o,ccy){
 if(o.modo==='tutto')return 'tutto';
 if(o.modo==='importo'&&num(o.valore)!==null)return money(o.valore,ccy);
 if(num(o.valore)!==null)return format(o.valore,3)+(num(o.valore)===1?' titolo':' titoli');
 return '';
}
/** La sfida era già cominciata a quel giro? («Chi fa più soldi» è nata il 30 dicembre 2026, le altre due l'8.) */
export const giaInGara=(g,l)=>records(g.giocatori).some(x=>x.ordini&&typeof x.ordini==='object'&&l.id in x.ordini);
function detailBody(box,g,v,l,players,data){
 box.replaceChildren();
 const leghe=v?.verbale?.leghe||{},per=leghe[l.id]||{},nomi=Object.fromEntries(players.map(p=>[p.id,p]));
 const ids=[...new Set([...records(g.giocatori).map(x=>x.giocatore),...Object.keys(per)])].filter(id=>id!=='indice'&&inSfida({giocatore:id},players,data));
 for(const id of ids){
  const x=per[id],p=nomi[id],sintesi=records(g.giocatori).find(y=>y.giocatore===id);
  const card=h('article','round-player');
  card.append(h('div','round-player-head',p?link(accountHref(p),'who-link',who(p)):h('b',null,str(sintesi?.nome,id)),trustMeter(x?.fiducia,x?.probabilita)));
  if(!x){card.append(h('p','muted',sintesi?.esito==='assente'?'Assente'+(sintesi.motivo?': '+sintesi.motivo:'.'):'Nessuna risposta per questa sfida.'));box.append(card);continue}
  if(str(x.strategia,''))card.append(h('p','story',x.strategia));
  const ordini=records(x.ordini);
  if(ordini.length){const ul=h('ul','round-orders');for(const o of ordini)ul.append(h('li',null,h('div','round-order-top',actionTag(o.azione),h('b',null,shortSymbol(o.simbolo)),h('span','muted',str(o.nome,'')),h('span','num',misura(o,l.valuta))),str(o.motivo,'')?h('p','order-motivo',o.motivo):null,regola(o.esco_se)?h('p','order-motivo',regola(o.esco_se)+'.'):null));card.append(ul)}
  else if(x.ferma)card.append(h('p','muted',perSoldi(l)?'Resta ferma: nessuna mossa la convinceva.':'Resta ferma: nessuna mossa le sembrava migliore dell’indice.'));
  for(const s of tenuti(x.tengo))card.append(h('p','order-motivo',tiene(s,shortSymbol(s.simbolo))));
  for(const s of records(x.scartati))card.append(h('p','note is-warn','Ordine scartato dal programma: '+str(s.motivo,'motivo non indicato')+'.'));
  box.append(card);
 }
 if(!ids.length)box.append(empty('Nessuna decisione registrata per questa sfida.'));
 const base=new URL('giri/'+encodeURIComponent(g.id)+'/',source),docs=h('p','file-links');
 for(const [t,f] of [['Verbale','verbale.json'],['Foglio comune','foglio.md'],['Buste','buste.json']]){const a=link(new URL(f,base).href,'file',t+' ↗');a.target='_blank';a.rel='noopener';docs.append(a)}
 if(!fixture)box.append(docs);
}

/** Chi c'entra con questa sfida: chi ha un conto qui, e le AI non ancora iscritte. La Squadra, per esempio, in «Chi fa più soldi» non c'è. */
const inSfida=(x,players,data)=>players.some(y=>y.id===x.giocatore)||!records(data.leghe).some(s=>records(s.giocatori).some(y=>y.id===x.giocatore&&y.tipo!=='ai'));
/** La cronaca di un giro in una frase: «Gemini manda 3 ordini; Claude, GPT e Grok restano ferme; GPT era assente.» */
function story(g,l,players,data){
 if(!giaInGara(g,l))return 'Questa sfida non era ancora cominciata.';
 const name=x=>players.find(y=>y.id===x.giocatore)?._label||str(x.nome,x.giocatore),ais=records(g.giocatori).filter(x=>{const p=players.find(y=>y.id===x.giocatore);return p?p.tipo==='ai':inSfida(x,players,data)});
 const played=ais.filter(x=>x.esito==='ordini'&&num(x.ordini?.[l.id])>0),still=ais.filter(x=>(x.esito==='ferma'||(x.esito==='ordini'&&!num(x.ordini?.[l.id])))),away=ais.filter(x=>x.esito==='assente');
 const join=xs=>xs.map(name).join(', ').replace(/, ([^,]*)$/,' e $1');
 const bits=[];
 for(const x of played){const n=num(x.ordini[l.id]);bits.push(name(x)+' manda '+n+(n===1?' ordine':' ordini'))}
 if(still.length)bits.push(join(still)+(still.length===1?' resta ferma':' restano ferme'));
 if(away.length)bits.push(join(away)+(away.length===1?' era assente':' erano assenti'));
 const t=bits.join('; ');return t?t.charAt(0).toUpperCase()+t.slice(1)+'.':'';
}

export function rounds(view,l,players,data){
 const cal=data.calendario||{},giri=records(data.giri),orari=[...new Set(giri.map(g=>g.orario).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 view.append(pageTitle('I giri','Il diario della gara',(orari.length>1?'Nei giorni di borsa i giri sono alle '+orari.join(', ').replace(/, ([^,]*)$/,' e $1')+'. ':'')+'A ogni giro tutte le AI ricevono lo stesso foglio di mercato e scelgono se giocare o restare ferme. Gli ordini dei giri a borsa aperta si eseguono al prezzo di chiusura di quel giorno; quelli del giro della sera, all’apertura del giorno dopo.'));
 const cd=countdown(data.prossimo_giro_t);
 const next=h('section','next-round',h('span','next-kicker','Prossimo giro'),h('strong',null,str(data.prossimo_giro,'da definire')),cd?h('span','next-when',cd):null);
 // l'app riceve solo gli ultimi giri (gli altri un mese alla volta, qui sotto): i conteggi sono di tutta la gara, il diario comincia dal giro più vecchio che c'è
 const svolti=num(cal.giri)??giri.length,primo=svolti>giri.length&&giri.length?giri.map(g=>str(g.data,g.id.slice(0,10))).sort()[0]:'';
 const tutti=records(cal.giri_saltati),giornate=records(cal.saltati),skipped=tutti.filter(s=>str(s.data,'')>=primo),days=giornate.filter(s=>str(s.data,'')>=primo);
 next.append(facts([['Giri svolti',format(svolti,0)],['Dal',date(cal.dal,'day')],['Giri saltati',format((num(cal.giri_saltati_totali)??tutti.length)+(num(cal.senza_giro)??giornate.length),0)]],'facts compact'));
 view.append(next);
 if(!giri.length&&!skipped.length){view.append(empty('Il diario comincia con il primo giro.'));return}
 // tutto per giorno, dal più recente: giri fatti e giri saltati
 const key=e=>e.day+' '+e.at.padStart(5,'0'),gia=new Set();let box=null,current='';
 const aggiungi=(giri,skipped,days,dopo)=>{
 const events=[...giri.map(g=>({kind:'giro',day:str(g.data,g.id.slice(0,10)),at:str(g.orario,'99:99'),g})),
  ...skipped.map(s=>({kind:'saltato',day:s.data,at:str(s.orario,'00:00'),s})),...days.map(s=>({kind:'giorno',day:s.data,at:'00:00',s}))].filter(e=>!gia.has(e.kind+key(e)));
 events.sort((a,b)=>key(b).localeCompare(key(a)));
 for(const e of events){gia.add(e.kind+key(e));
  if(e.day!==current){current=e.day;box=panel(date(e.day,'long'));box.classList.add('round-day');dopo?dopo.before(box):view.append(box)}
  if(e.kind!=='giro'){box.append(h('div','round-skip',h('span','round-time',e.kind==='giorno'?'Tutto il giorno':e.at),h('p',null,(e.kind==='giorno'?'Nessun giro: ':'Giro saltato: ')+str(e.s.motivo,'motivo non registrato')+'. I conti seguono solo i prezzi.')));continue}
  const g=e.g,chips=h('span','round-chips');
  for(const x of records(g.giocatori)){
   if(!inSfida(x,players,data))continue;
   const p=players.find(y=>y.id===x.giocatore),n=num(x.ordini?.[l.id])||0,altrove=Object.entries(x.ordini||{}).some(([k,v])=>k!==l.id&&v>0);
   const text=x.esito==='ordini'?(n?n+(n===1?' ordine':' ordini'):altrove?'solo nelle altre sfide':'ferma'):ESITI[x.esito]||x.esito;
   chips.append(h('span','round-chip is-'+(x.esito==='ordini'&&!n?'ferma':x.esito),p?swatch(p):null,h('span',null,(p?p._label:str(x.nome,x.giocatore))+' · '+text)));
  }
  const summary=h('span','round-summary',h('span','round-time',str(g.orario,'sera')),h('span','round-title','Giro '+format(g.numero,0)+(g.fascia==='giorno'?' · a borsa aperta':' · della sera')),h('span','round-story',story(g,l,players,data)),chips);
  const det=details('giro-'+g.id,summary),body=h('div','round-body',h('p','muted','Apro il verbale…'));det.append(body);
  det.addEventListener('toggle',()=>{if(!det.open||det.dataset.caricato)return;det.dataset.caricato='1';
   verbale(g.id).then(v=>detailBody(body,g,v,l,players,data)).catch(()=>{delete det.dataset.caricato;body.replaceChildren(h('p','muted',fixture?'Nell’esempio i verbali non ci sono.':'Verbale non disponibile adesso: riprova con la rete.'))})});
  box.append(det);
 }};
 aggiungi(giri,skipped,days);
 // i giri più vecchi, un mese alla volta: qui sopra ci sono solo i più recenti
 const inPagina=m=>giri.filter(g=>str(g.data,'').startsWith(m)).length,mesi=list(data.archivio?.giri).map(([m,n])=>[m,n-inPagina(m)]).filter(([,n])=>n>0),aMeta=mesi.length&&inPagina(mesi[0][0])?nomeMese(mesi[0][0]):'';
 const prima=mesiPrima(mesi,'giri',(m,n)=>'Mostra '+(m===aMeta?'gli altri giri di ':'i giri di ')+m+' ('+n+')',j=>aggiungi(records(j.giri),records(j.giri_saltati),records(j.saltati),prima[0]));
 view.append(...prima);
 if(primo&&!prima.length)view.append(h('p','note','Qui ci sono gli ultimi '+format(giri.length,0)+' giri su '+format(svolti,0)+'.'));      // dati di prima dell'archivio per mese
 const date_=prossimiMesi(data);if(date_)view.append(date_);
}
