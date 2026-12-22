// «Previsioni»: a ogni giro ogni AI dice di quanto si muoveranno nella prossima giornata di borsa dieci mercati uguali per tutte e i titoli
// di Piazza Affari che sceglie lei; la sera di quel giorno si vede chi ha indovinato. Numeri e giudizi arrivano già fatti dal programma
// della gara (arena/previsioni.py).
// Il disegno è di ChatGPT, scelto tra quelli di ChatGPT, Gemini e Grok (23/12/2026); dati, frasi e adattamento all'app sono di Claude.
import {records,num,str,format,date,nice} from './dati.js';
import {h,link,button,panel,empty,swatch,details,shortSymbol} from './ui.js';

const NS='http://www.w3.org/2000/svg';
const ICONE={
 banca:'M2.5 8 12 3l9.5 5v1H2.5ZM5 11v7m4.7-7v7m4.6-7v7M19 11v7M3.5 18h17M2 21h20',
 mondo:'M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0M7.7 12a4.3 9.5 0 1 0 8.6 0a4.3 9.5 0 1 0-8.6 0M2.5 12h19M4.6 6.5c4.9 2 9.9 2 14.8 0M4.6 17.5c4.9-2 9.9-2 14.8 0',
 su:'M5 19 19 5M6 5h13v13',giu:'m5 5 14 14M6 19h13V6',ferma:'M3 12h18m-6-6 6 6-6 6',
 si:'m4 12 5 5L20 6',no:'m6 6 12 12M18 6 6 18',
 calendario:'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM7 3v4m10-4v4M3 10h18M7 14h2m4 0h3m-9 3h2',
 storia:'M3 11a9 9 0 1 1 2.4 7M3 4v7h7M12 7v5l3.5 2',
 coppa:'M6.5 3h11v5a5.5 5.5 0 0 1-11 0ZM12 14v4m-5 3h10m-8-3h6v3H9ZM6.5 5H3v2a5 5 0 0 0 5 5m9.5-7H21v2a5 5 0 0 1-5 5',
 info:'M2.5 12a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0M12 11v6m0-10h.01',
 testa:'M9 3h6a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5h-1l-4 3v-3H9a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM8.5 9h7M8.5 12.5h4.5'};
const ALLORO='M18 38C4 34 1 20 8 9M26 38c14-4 17-18 10-29M7 15 5 9m2 6 4-5M5 22l-4-5m4 5 5-5M7 29l-5-3m5 3 3-6M12 35l-6-1m6 1 1-6m24-14 2-6m-2 6-4-5m6 12 4-5m-4 5-5-5m3 12 5-3m-5 3-3-6m-2 12 6-1m-6 1-1-6';
function svg(cls,box,d,extra={}){const s=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path');s.setAttribute('viewBox',box);s.setAttribute('class',cls);s.setAttribute('aria-hidden','true');p.setAttribute('d',d);
 for(const [k,v] of Object.entries(extra))(k==='preserveAspectRatio'?s:p).setAttribute(k,v);s.append(p);return s}
const icona=nome=>svg('prev-icon','0 0 24 24',ICONE[nome]);

const PAROLE=['nessuna','una','due','tre','quattro','cinque','sei','sette','otto'];
const parola=n=>PAROLE[n]??format(n,0);
const maiuscola=s=>s.charAt(0).toUpperCase()+s.slice(1),minuscola=s=>s.charAt(0).toLowerCase()+s.slice(1);
const LUOGHI={
 milano:{nome:'Milano',su:'su Milano',breve:'Milano',a:'a Milano',icona:'banca',ferme:'quasi ferma',era:'è',sale:'salita',scende:'scesa',rimasta:'rimasta quasi ferma',fatto:'la Borsa ha fatto'},
 mondo:{nome:'le borse del mondo',su:'sulle borse del mondo',breve:'Mondo',a:'per le borse del mondo',icona:'mondo',ferme:'quasi ferme',era:'sono',sale:'salite',scende:'scese',rimasta:'rimaste quasi ferme',fatto:'hanno fatto'}};
const luogo=m=>LUOGHI[m.id]||{...LUOGHI.milano,nome:str(m.nome),su:'su '+str(m.nome),breve:str(m.breve,str(m.nome)),a:'per '+str(m.nome)};
const PRIMI=['milano','mondo'],grandi=mercati=>mercati.filter(m=>PRIMI.includes(m.id));      // i due mercati in grande, con il grafico
const detti=(g,mercati)=>mercati.filter(m=>records(g.fatte).some(v=>num(v[m.id])!==null));       // i mercati previsti quel giorno
const versoDi=v=>{const n=num(v);return n===null?'':n>=.05?'su':n<=-.05?'giu':'ferma'};
const CLASSE={su:'is-pos',giu:'is-neg',ferma:'is-flat'},DETTO={su:'sale',giu:'scende',ferma:'resta ferma'};
const SCALE=[.5,.75,1,1.25,1.5,2,2.5,3,4,5,7.5,10];
/** «+0,3%»: sempre con il segno; zero senza segno. */
export const quanto=(v,cifre=1)=>{const n=num(v);if(n===null)return '—';const t=format(Math.abs(n),cifre,false,cifre);return (Number(t.replace(',','.'))===0?'':n>0?'+':'−')+t+'%'};
const conPerc=t=>{const e=h('span',null,t.replace('%',''),h('span','prev-perc','%'));return e};
const isoGiorno=(piu=0)=>{const d=new Date();d.setDate(d.getDate()+piu);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
/** «per oggi, », «per domani, » oppure «per »: davanti a «mercoledì 23 dicembre». */
const quandoE=g=>g.per===isoGiorno()?'per oggi, ':g.per===isoGiorno(1)?'per domani, ':'per ';
export const perQuando=g=>quandoE(g)+g.quando;

// ---- le frasi: elenchi di pezzi, con il verso (su, giu) su quelli da colorare
const nodi=pezzi=>pezzi.map(p=>p.k?h('span',CLASSE[p.k],p.t):p.t);
/** Che cosa pensano le AI di una borsa, in una frase. */
export function pensano(c,m){
 const n=num(c?.ai)||0,l=luogo(m);if(!n)return [];
 for(const [k,t] of [['su','in salita'],['giu','in discesa'],['ferma',l.ferme]]){
  const q=num(c[k])||0;if(q<=n/2)continue;
  return [{t:(q===n?(n===1?'L’unica AI che ha risposto vede ':n===2?'Tutte e due le AI vedono ':'Tutte e '+parola(n)+' le AI vedono '):maiuscola(parola(q))+' AI su '+parola(n)+' vedono ')+l.nome+' '},{t,k},{t:'.'}];
 }
 const p=[['su','su'],['giu','giù'],['ferma','ferma']].filter(([k])=>num(c[k])>0).map(([k,t])=>({t:parola(c[k])+' '+t,k}));
 return [{t:maiuscola(l.su)+' sono divise: '},...p.flatMap((x,i)=>i?[{t:i===p.length-1?' e ':', '},x]:[x]),{t:'.'}];
}
/** «Milano è salita dello 0,6%, le borse del mondo sono scese dello 0,4%.» */
export function andata(g,mercati){
 const out=[];
 for(const m of mercati){const v=num(g.veri?.[m.id]?.pct),l=luogo(m),k=versoDi(v);if(v===null)continue;
  const t=format(Math.abs(v),1,false,1),art=/^(1|8|11),/.test(t)?'dell’':t.startsWith('0,')?'dello ':'del ';
  out.push({t:(out.length?', '+l.nome:maiuscola(l.nome))+' '},{t:l.era+' '+(k==='ferma'?l.rimasta:(k==='su'?l.sale:l.scende)+' '+art+t+'%'),k})}
 return out.length?[...out,{t:'.'}]:[];
}
/** Quante ne ha prese un'AI quel giorno: [giuste, giudicate], mercati e titoli insieme. */
function prese(v){const e=[...Object.values(v.esito||{}),...records(v.titoli).map(t=>t.esito).filter(Boolean)];return [e.filter(x=>x.giusta).length,e.length]}
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1);
/** «La più brava è stata Grok: 14 su 21.»: chi ci ha preso di più quel giorno, fra le AI. */
export function chiHaIndovinato(g){
 const ai=records(g.fatte).filter(v=>v.tipo==='ai'&&prese(v)[1]).map(v=>({v,ok:prese(v)[0],tot:prese(v)[1],q:prese(v)[0]/prese(v)[1]}));if(!ai.length)return [];
 const max=Math.max(...ai.map(x=>x.q)),prime=ai.filter(x=>x.q===max),min=Math.min(...ai.map(x=>x.q)),ultime=ai.filter(x=>x.q===min),su=x=>x.ok+' su '+x.tot;
 if(max===0)return ['Questa volta hanno sbagliato tutte.'];
 if(prime.length===ai.length)return ['Sono finite tutte alla pari: '+su(prime[0])+'.'];
 return [prime.length===1?'La più brava è stata '+prime[0].v.nome+': '+su(prime[0])+'.':'Le più brave sono state '+elenco(prime.map(x=>x.v.nome))+': '+elenco([...new Set(prime.map(su))])+'.',
  ultime.length===1?'Ultima '+ultime[0].v.nome+', '+su(ultime[0])+'.':''].filter(Boolean);
}

const giocatore=(v,players)=>players.find(p=>p.id===v.giocatore)||{_line:'#99aaa6',_label:v.nome};
const chi=(v,players)=>{const p=giocatore(v,players);return h('span','who',swatch(p),h('span',null,p._label||v.nome))};
const numero=(v,cifre=1)=>{const k=versoDi(v);return h('span','prev-number '+(CLASSE[k]||''),icona(k||'ferma'),quanto(v,cifre))};
const segno=ok=>h('span','prev-mark '+(ok?'is-ok':'is-no'),icona(ok?'si':'no'),h('span','prev-sr',ok?'indovinato':'sbagliato'));
const titoloPanel=(nome,ico)=>h('h2','panel-title prev-title',h('span','prev-heading-icon',icona(ico)),h('span',null,nome));

/** Dove scrivere i nomi sopra l'asse: vicino al loro punto, ma mai uno sull'altro. Posizioni in % della larghezza. */
export function etichette(punti,basso=11.5,alto=88.5,passo=25){
 const n=punti.length;if(!n)return [];const g=Math.min(passo,(alto-basso)/Math.max(1,n-1)),a=[...punti],b=[...punti];
 for(let i=1;i<n;i++)a[i]=Math.max(a[i],a[i-1]+g);for(let i=n-2;i>=0;i--)b[i]=Math.min(b[i],b[i+1]-g);
 const l=a.map((x,i)=>(x+b[i])/2);
 l[0]=Math.max(l[0],basso);for(let i=1;i<n;i++)l[i]=Math.max(l[i],l[i-1]+g);
 l[n-1]=Math.min(l[n-1],alto);for(let i=n-2;i>=0;i--)l[i]=Math.min(l[i],l[i+1]-g);
 return l;
}
/** Una borsa: l'asse da «scende» a «sale», un punto per AI con il suo nome sopra, e il rombo d'oro del risultato vero. */
function grafico(g,m,players,alle){
 const l=luogo(m),vere=g.veri?.[m.id],vera=num(vere?.pct),c=g.consenso?.[m.id]||{};
 const righe=records(g.fatte).filter(v=>v.tipo==='ai'&&num(v[m.id])!==null).sort((a,b)=>num(a[m.id])-num(b[m.id]));
 const max=Math.max(...righe.map(v=>Math.abs(num(v[m.id]))),vera===null?0:Math.abs(vera)),tetto=SCALE.find(x=>x>=max*1.08)||max*1.1,dove=v=>50+v/tetto*50;
 const testa=h('figcaption','prev-chart-header',h('h3','prev-market',icona(l.icona),str(m.nome)));
 testa.append(vera===null?h('span','prev-votes',...[['su',c.su],['giu',c.giu],['ferma',c.ferma]].filter(([,n])=>n).map(([k,n])=>h('span',CLASSE[k],icona(k),String(n))))
  :h('span','prev-actual',h('i','prev-diamond'),vere.definitivo?'Vero':alle?'Alle '+alle:'Adesso',h('b',null,quanto(vera,2))));
 const plot=h('div','prev-plot',h('div','prev-axis')),punti=righe.map(v=>dove(num(v[m.id]))),nomi=etichette(punti);
 righe.forEach((v,i)=>{
  const p=giocatore(v,players),da=nomi[i],a=punti[i],pin=h('div','prev-pin',h('span','prev-pin-label',h('span','prev-pin-name',p._label||v.nome),h('span','prev-pin-value',quanto(v[m.id]))));
  const curva=svg('prev-connector','0 0 100 30',a>=da?'M0 0C0 15 100 15 100 30':'M100 0C100 15 0 15 0 30',{preserveAspectRatio:'none','vector-effect':'non-scaling-stroke'});
  pin.style.setProperty('--label',da.toFixed(2)+'%');pin.style.setProperty('--at',a.toFixed(2)+'%');pin.style.setProperty('--c',p._line||'#99aaa6');
  curva.style.left=Math.min(da,a).toFixed(2)+'%';curva.style.width='max(1px, '+Math.abs(da-a).toFixed(2)+'%)';const sotto=punti.slice(i+1).filter(x=>Math.abs(x-a)<1.6).length,punto=h('i','prev-point');if(sotto){punto.style.width=punto.style.height=(14+sotto*7)+'px'}pin.append(curva,punto);plot.append(pin)});
 if(vera!==null){const r=h('i','prev-real');r.style.left=dove(vera).toFixed(2)+'%';plot.append(r)}
 plot.append(h('div','prev-axis-labels',h('span','is-neg',icona('giu'),'Scende'),h('span','prev-zero','0%'),h('span','is-pos','Sale',icona('su'))));
 plot.setAttribute('role','img');
 plot.setAttribute('aria-label',str(m.nome)+'. '+righe.map(v=>(giocatore(v,players)._label||v.nome)+': '+DETTO[versoDi(v[m.id])]+(versoDi(v[m.id])==='ferma'?'':', '+quanto(v[m.id]))).join('; ')+(vera===null?'.':'. '+(vere.definitivo?'Risultato vero: ':'Adesso: ')+quanto(vera,2)+'.'));
 return h('figure','prev-chart',testa,plot);
}
const grafici=(g,mercati,players,alle,cls='')=>h('div','prev-charts '+cls,mercati.map(m=>grafico(g,m,players,alle)));

function fiducia(v){const n=num(v);if(!(n>=1&&n<=5))return null;return h('span','prev-confidence',...[1,2,3,4,5].map(i=>h('i',i<=n?'on':'')),h('span','prev-sr','fiducia '+format(n,0)+' su 5'))}
/** Tutti i mercati, una riga per mercato e una colonna per AI. Prima: verde su, rosso giù. Dopo: il risultato vero e la spunta di chi ha indovinato. */
function tabellone(g,mercati,players){
 const chiesti=detti(g,mercati),fatte=records(g.fatte),giudicata=!!g.finita,vivo=!giudicata&&chiesti.some(m=>num(g.veri?.[m.id]?.pct)!==null);
 const t=h('table','prev-board-table'+(giudicata?' is-judged':vivo?' is-live':'')),tr=t.createTHead().insertRow(),body=t.createTBody(),testa=(cls,...x)=>{const th=h('th',cls,...x);th.scope='col';tr.append(th)};
 testa('',h('span',null,'Mercato'));if(giudicata||vivo)testa('prev-col-vero',giudicata?'Vero':'Adesso');for(const v of fatte)testa(v.tipo==='ai'?'':'is-ref',chi(v,players));
 for(const m of chiesti){
  const r=body.insertRow(),x=num(g.veri?.[m.id]?.pct),th=h('th',null,h('b',null,luogo(m).breve),h('small','prev-sigla',str(m.sigla,'')),(giudicata||vivo)&&x!==null?h('small','prev-vero-sotto',(giudicata?'vero ':'adesso ')+quanto(x)):null);th.scope='row';th.title=str(m.indice,'');r.append(th);
  if(giudicata||vivo)r.append(h('td','prev-col-vero '+(CLASSE[versoDi(x)]||''),quanto(x)));
  for(const v of fatte){
   const n=num(v[m.id]),k=versoDi(n),e=v.esito?.[m.id],td=h('td',v.tipo==='ai'?'':'is-ref');if(n===null){td.append('—');r.append(td);continue}
   const cella=h('span','prev-cell '+(giudicata?'':CLASSE[k]||''),conPerc(quanto(n)));if(!giudicata)cella.style.setProperty('--forza',(k==='ferma'?.05:.12+Math.min(1,Math.abs(n)/1.5)*.42).toFixed(2));
   if(e)cella.append(segno(e.giusta));td.append(cella);r.append(td)}
 }
 const box=h('div','prev-board-scroll',t);box.tabIndex=0;box.setAttribute('role','region');box.setAttribute('aria-label','Tutti i mercati, AI per AI');return box;
}
/** I titoli che quell'AI ha in conto, in una delle due sfide. */
function inConto(id,data){const out=new Set();for(const l of records(data?.leghe))for(const p of records(l.giocatori))if(p.id===id)for(const x of records(p.posizioni))out.add(x.simbolo);return out}
/** Un titolo previsto: quanto, quale, perché; dopo, se ha indovinato e quanto ha fatto davvero. */
function titolo(t,suoi,data){
 const nome=nice(t.simbolo,data,t.simbolo),vero=num(t.vero?.pct);
 return h('li','prev-pick',h('span','prev-pick-num',numero(t.variazione)),h('div','prev-pick-main',h('p','prev-pick-name',h('b',null,nome),h('small',null,[nome===shortSymbol(t.simbolo)?'':shortSymbol(t.simbolo),suoi?.has(t.simbolo)?'in conto':''].filter(Boolean).join(' · ')),t.esito?segno(t.esito.giusta):null),
  vero===null?null:h('p','prev-pick-vero',(t.vero.definitivo?'Ha fatto ':'Adesso ')+quanto(vero,2)+(t.vero.definitivo&&!t.esito?': rimasto fermo, non conta':'')),str(t.perche,'')?h('p','prev-pick-why',t.perche):null));
}
/** L'elenco dei titoli, compatto; il tasto mostra anche il perché di ognuno. */
function listaTitoli(titoli,suoi,data){
 const ul=h('ul','prev-picks',titoli.map(t=>titolo(t,suoi,data)));if(!titoli.some(t=>str(t.perche,'')))return ul;
 const tasto=button('Leggi il perché di ogni titolo','show-more-btn prev-why-btn',()=>{const aperto=ul.classList.toggle('is-open');tasto.textContent=aperto?'Nascondi i perché':'Leggi il perché di ogni titolo';tasto.setAttribute('aria-expanded',String(aperto))});tasto.setAttribute('aria-expanded','false');
 return h('div',null,ul,tasto);
}
/** Una scheda per AI: quanto si fida, perché la pensa così e i titoli che ha scelto lei. */
function schede(g,players,data){
 const righe=records(g.fatte).filter(v=>v.tipo==='ai');if(!righe.length)return null;
 return h('div','prev-cards',righe.map(v=>{
  const p=giocatore(v,players),titoli=records(v.titoli),f=fiducia(v.fiducia),card=h('article','prev-card',h('div','prev-card-head',h('h3',null,chi(v,players)),f?h('span','prev-trust','Fiducia',f):null),str(v.perche,'')?h('p','prev-why',v.perche):null);
  if(titoli.length)card.append(h('p','prev-card-sub','I titoli che ha scelto'),listaTitoli(titoli,inConto(v.giocatore,data),data));
  card.style.setProperty('--c',p._line||'#99aaa6');return card}));
}
/** I titoli previsti da più di un'AI: accordi e scontri. */
function inPiu(g,players,data){
 const m=new Map();for(const v of records(g.fatte))if(v.tipo==='ai')for(const t of records(v.titoli)){if(!m.has(t.simbolo))m.set(t.simbolo,[]);m.get(t.simbolo).push({v,t})}
 const scontro=x=>new Set(x.map(y=>versoDi(y.t.variazione))).size>1?1:0,righe=[...m].filter(([,x])=>x.length>1).sort((a,b)=>b[1].length-a[1].length||scontro(b[1])-scontro(a[1])||a[0].localeCompare(b[0]));if(!righe.length)return null;
 return h('ul','prev-common',righe.slice(0,10).map(([s,x])=>h('li',null,h('span','prev-common-name',h('b',null,nice(s,data,s)),h('small',null,scontro(x)?'non sono d’accordo':'tutte '+(versoDi(x[0].t.variazione)==='su'?'in su':versoDi(x[0].t.variazione)==='giu'?'in giù':'ferme'))),
  h('span','prev-common-vals',x.map(({v,t})=>{const p=giocatore(v,players),e=h('span','prev-common-val '+(CLASSE[versoDi(t.variazione)]||''),swatch(p),h('span','prev-sr',(p._label||v.nome)+' '),quanto(t.variazione));e.title=p._label||v.nome;return e})))));
}
/** «Tutte d'accordo»: i mercati, oltre ai due grandi, dove tutte le AI dicono lo stesso verso. */
function accordo(g,mercati){
 const pari=detti(g,mercati).filter(m=>!PRIMI.includes(m.id)).map(m=>[m,g.consenso?.[m.id]]).filter(([,c])=>c&&c.ai>1&&(c.su===c.ai||c.giu===c.ai));if(!pari.length)return null;
 return h('p','prev-agree',h('span',null,'Tutte d’accordo:'),pari.map(([m,c])=>h('span','prev-chip '+(c.su?'is-pos':'is-neg'),icona(c.su?'su':'giu'),luogo(m).breve)));
}

const aperta=(g,mercati)=>mercati.some(m=>num(g.veri?.[m.id]?.pct)!==null);
const notaAperta=alle=>'La borsa è ancora aperta: il rombo d’oro è il movimento '+(alle?'delle '+alle:'di adesso')+'. Chi ha indovinato si vede stasera, a borsa chiusa.';
/** Il riquadro grande: le previsioni per il prossimo giorno di borsa. */
function prossima(g,mercati,players,alle){
 const box=h('section','panel prev-panel prev-hero'),cielo=h('img','prev-sky');cielo.src='notte-milano.svg';cielo.alt='';cielo.width=600;cielo.height=218;
 const t=h('h1','prev-hero-title',icona('calendario'),h('span',null,maiuscola('previsioni '+quandoE(g)),h('span','prev-date',g.quando)));t.tabIndex=-1;
 box.append(cielo,t,h('p','prev-lead',grandi(mercati).map(m=>h('span',null,nodi(pensano(g.consenso?.[m.id],m))))));
 const pari=accordo(g,mercati);if(pari)box.append(pari);
 if(aperta(g,mercati))box.append(h('p','note prev-live',notaAperta(alle)));
 box.append(grafici(g,grandi(mercati),players,alle));
 if(detti(g,mercati).length>2)box.append(h('h2','prev-h','Tutti i mercati'),h('p','hint','Di quanto si muoveranno, secondo ognuna. Verde sale, rosso scende.'),tabellone(g,mercati,players));
 return box;
}
function unaPerUna(g,players,data){
 const box=h('section','panel prev-panel',titoloPanel('Una per una','testa'),h('p','panel-sub prev-sub','Perché la pensano così e i titoli di Piazza Affari che ha scelto ognuna: quelli che ha in conto, che sta guardando o da cui si aspetta il movimento più grosso. La previsione non le obbliga a comprare o vendere.'),schede(g,players,data)),c=inPiu(g,players,data);
 if(c)box.append(h('h2','prev-h','I titoli previsti da più di una'),c);return box;
}
/** La giornata in corso, quando le AI hanno già dato anche la previsione per quella dopo. */
function diOggi(g,mercati,players,alle){
 const box=h('section','panel prev-panel',titoloPanel('Oggi, per ora: '+g.quando,'storia'),
  h('p','panel-sub prev-sub',aperta(g,mercati)?notaAperta(alle):'È quello che le AI avevano detto per oggi. Chi ha indovinato si vede stasera, a borsa chiusa.'),grafici(g,grandi(mercati),players,alle));
 if(detti(g,mercati).length>2)box.append(h('div','prev-gap'),tabellone(g,mercati,players));return box;
}
function comeEAndata(g,mercati,players,data){
 const box=h('section','panel prev-panel prev-andata',titoloPanel('Com’è andata '+g.quando,'storia'),h('p','panel-sub prev-sub','Ha indovinato chi ha previsto il verso giusto, anche se la percentuale era diversa.'),
  h('p','prev-lead is-small',h('span',null,nodi(andata(g,grandi(mercati)))),h('span',null,chiHaIndovinato(g).join(' '))),grafici(g,grandi(mercati),players,'','is-stacked'),
  h('p','prev-legend',h('span',null,segno(true),'Indovinato'),h('span',null,segno(false),'Sbagliato')),tabellone(g,mercati,players));
 const conTitoli=records(g.fatte).filter(v=>records(v.titoli).length);
 if(conTitoli.length)box.append(h('h2','prev-h','I titoli scelti da ognuna'),...conTitoli.map(v=>{const e=records(v.titoli).map(t=>t.esito).filter(Boolean),d=details('prev-titoli-'+g.per+'-'+v.giocatore,'',listaTitoli(records(v.titoli),null,data));
  d.querySelector('summary').replaceChildren(h('span','prev-sum',chi(v,players),h('b','num',e.filter(x=>x.giusta).length+' su '+e.length)));return d}));
 return box;
}
function classifica(d,mercati,players){
 const giorni=num(d.giorni_totali)||0,ol=h('ol','prev-board');
 records(d.classifica).forEach((v,i)=>{
  const p=giocatore(v,players),tot=num(v.giudicate)||0,ok=num(v.giuste)||0,bar=h('div','prev-bar'),err=num(v.errore_medio);bar.style.setProperty('--ok',(tot?ok/tot*100:0).toFixed(1)+'%');bar.setAttribute('aria-hidden','true');
  const li=h('li','prev-rank'+(v.tipo==='ai'?'':' is-ref'),h('span','prev-position',i<3?svg('prev-laurel','0 0 44 44',ALLORO):null,h('span',null,String(i+1))),
   h('div','prev-rank-main',h('div','prev-rank-head',h('span','prev-rank-name',chi(v,players),v.tipo==='casuale'?h('small',null,'(a caso)'):v.tipo==='squadra'?h('small',null,'(la media)'):null),h('span','prev-score',h('strong',null,format(ok,0)),' su '+format(tot,0))),bar,
    h('p','prev-error',h('span',null,'Mercati '+format(v.mercati?.giuste??ok,0)+' su '+format(v.mercati?.giudicate??tot,0)+(num(v.titoli?.giudicate)?' · titoli '+format(v.titoli.giuste,0)+' su '+format(v.titoli.giudicate,0):'')),err===null?null:h('span',null,'errore medio ',h('b',null,format(err,1,false,1))))));
  li.style.setProperty('--c',p._line||'#99aaa6');ol.append(li);
 });
 // la spiegazione, con un esempio vero preso dall'ultima giornata
 const g=records(d.giorni)[0],m=mercati[0],v=records(g?.fatte).find(x=>x.tipo==='ai'&&x.esito?.[m.id]),e=v?.esito[m.id],spiega=h('div',null,h('h3',null,'Che cosa vuol dire errore medio?'),h('p',null,'È la distanza media, in punti, tra la previsione e il risultato vero dei mercati: più è piccola, meglio è.'));
 if(e)spiega.append(h('p',null,'Per esempio, '+g.quando+' '+v.nome+' aveva previsto ',h('strong',null,quanto(v[m.id])),' '+luogo(m).a+' e '+luogo(m).fatto+' ',h('strong',null,quanto(g.veri[m.id].pct,2)),': '+(e.giusta?'ha indovinato il verso':'non ha indovinato il verso')+' e ha sbagliato di ',h('strong',null,format(e.errore,2,false,2)+' punti'),'.'));
 spiega.append(h('p',null,'Tirando a caso se ne indovina circa la metà: lo mostra la Scimmia.'+(giorni<20?' '+(giorni===1?'Finora è stata giudicata una sola giornata':'Finora sono state giudicate '+format(giorni,0)+' giornate')+': poche per dire chi è davvero più brava.':'')));
 return h('section','panel prev-panel',titoloPanel('Chi ci azzecca di più','coppa'),h('p','panel-sub prev-sub','Quante volte hanno indovinato il verso, tra mercati e titoli scelti. Conta la percentuale; a parità viene prima chi sbaglia di meno.'),ol,h('div','prev-explainer',icona('info'),spiega));
}
/** Tutte le giornate giudicate: una riga per giorno, con quante ne ha prese ogni AI. */
function storico(d,mercati,players){
 const giorni=records(d.giorni);if(giorni.length<2)return null;
 const visti=[];for(const g of giorni)for(const v of records(g.fatte))if(!visti.some(x=>x.giocatore===v.giocatore))visti.push(v);
 const t=h('table','prev-history'),tr=t.createTHead().insertRow(),body=t.createTBody();
 for(const x of ['Giorno',...grandi(mercati).map(m=>luogo(m).breve),...visti.map(v=>chi(v,players))]){const th=h('th',null,x);th.scope='col';tr.append(th)}
 for(const g of giorni){const r=body.insertRow(),th=h('th',null,date(g.per,'short'));th.scope='row';r.append(th);
  for(const m of grandi(mercati))r.append(h('td',null,numero(g.veri?.[m.id]?.pct)));
  for(const x of visti){const v=records(g.fatte).find(y=>y.giocatore===x.giocatore),[ok,tot]=v?prese(v):[0,0];r.append(h('td','num',tot?ok+' su '+tot:'—'))}}
 const wrap=h('div','heatmap-scroll',t);wrap.tabIndex=0;
 return details('prev-storico','Tutte le giornate ('+giorni.length+')',h('p','hint','Quante previsioni giuste ha fatto ognuna, giorno per giorno.'),wrap);
}

/** La pagina «Previsioni». */
export function forecasts(view,l,players,data){
 const d=data.previsioni,mercati=records(d?.mercati),attese=[...records(d?.attese)].reverse(),giorni=records(d?.giorni),alle=str(l?.provvisorio?.alle,'');
 if(!mercati.length||!(attese.length+giorni.length)){const t=h('h1','panel-title','Previsioni');t.tabIndex=-1;view.append(h('section','panel',t,empty('Le previsioni compaiono dopo il prossimo giro.')));return}
 attese.forEach((g,i)=>view.append(i?diOggi(g,mercati,players,alle):prossima(g,mercati,players,alle)));
 if(giorni.length){
  view.append(h('div','duo',comeEAndata(giorni[0],mercati,players,data),classifica(d,mercati,players)));
 }else view.append(h('section','panel prev-panel',titoloPanel('Chi ci azzecca di più','coppa'),h('p','story','Il primo giudizio arriva la sera di '+attese.at(-1).quando+', a borsa chiusa. Da allora qui si vede chi ha indovinato e, giorno dopo giorno, chi ci azzecca di più.')));
 if(attese.length)view.append(unaPerUna(attese[0],players,data));
 const s=storico(d,mercati,players);if(s)view.append(s);
 const barra=h('nav','jump-bar');barra.setAttribute('aria-label','Vai a una parte della pagina');
 for(const [nome,sel] of [['Tutti i mercati','.prev-hero .prev-board-table'],['Com’è andata','.prev-andata'],['Chi ci azzecca di più','.prev-board'],['Una per una','.prev-cards'],['Titoli in comune','.prev-common']]){
  const dove=view.querySelector(sel);if(!dove)continue;const meta=dove.classList.contains('prev-board-table')||dove.classList.contains('prev-common')?dove.closest('.prev-board-scroll')?.previousElementSibling?.previousElementSibling||dove.previousElementSibling:dove.closest('.panel');
  barra.append(button(nome,'jump-btn',()=>meta.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})))}
 if(barra.children.length>1)view.querySelector('.prev-panel')?.after(barra);
 view.append(h('p','prev-foot','Le previsioni sono un gioco a parte: non toccano i conti e non sono consigli su che cosa comprare.'));
}

/** La fascia della pagina «Oggi»: che cosa dicono per il prossimo giorno di borsa e com'è andata l'ultima volta. */
export function forecastTeaser(data){
 const d=data.previsioni,mercati=records(d?.mercati),g=records(d?.attese).at(-1),ieri=records(d?.giorni)[0];if(!mercati.length||!(g||ieri))return null;
 const a=link('#previsioni','prev-teaser'),frasi=g?grandi(mercati).map(m=>h('span',null,nodi(pensano(g.consenso?.[m.id],m)))):[h('span',null,nodi(andata(ieri,grandi(mercati))))];
 const altri=g?detti(g,mercati).length-2:0,titoli=g?new Set(records(g.fatte).filter(v=>v.tipo==='ai').flatMap(v=>records(v.titoli).map(t=>t.simbolo))).size:0;
 a.append(h('span','prev-teaser-text',h('span','prev-teaser-title',icona('calendario'),h('span',null,g?'Previsioni '+perQuando(g):'Com’è andata '+ieri.quando)),h('span','prev-teaser-lead',frasi),
  altri>0?h('span','prev-teaser-last','E dentro altri '+altri+' mercati'+(titoli?' e '+titoli+' titoli di Piazza Affari':'')+', AI per AI.'):null,
  ieri&&g?h('span','prev-teaser-last',maiuscola(ieri.quando)+': '+minuscola(chiHaIndovinato(ieri)[0]||'')):null),h('span','row-chevron','›'));
 return a;
}

/** Nella scheda di un'AI: le sue previsioni di adesso e com'è andata finora. */
export function forecastOf(p,data){
 const d=data?.previsioni,mercati=records(d?.mercati),mia=g=>records(g?.fatte).find(v=>v.giocatore===p.id);if(p._index||!mercati.length)return null;
 const attese=records(d.attese).filter(mia),giorni=records(d.giorni).filter(mia),r=records(d.classifica).find(v=>v.giocatore===p.id);if(!attese.length&&!giorni.length)return null;
 const box=panel('Le sue previsioni',p.tipo==='squadra'?'La media di quello che dicono le AI.':p.tipo==='casuale'?'Tira a caso: serve da confronto con la fortuna.':'Un gioco a parte, che non tocca il conto e non la obbliga a comprare o vendere.',link('#previsioni','link-btn','Vedi tutte'));
 if(r)box.append(h('p','story','Finora ha indovinato il verso ',h('b',null,format(r.giuste,0)+(num(r.giuste)===1?' volta su ':' volte su ')+format(r.giudicate,0)),num(r.errore_medio)===null?'.':' e sui mercati ha sbagliato in media di '+format(r.errore_medio,1,false,1)+' punti.'));
 for(const [i,g] of [...attese].reverse().entries()){const v=mia(g),titoli=records(v.titoli);
  const lista=titoli.length?details('',(titoli.length===1?'Il titolo':'I '+titoli.length+' titoli')+(p.tipo==='casuale'?(titoli.length===1?' pescato a caso':' pescati a caso'):' che ha scelto'),listaTitoli(titoli,inConto(p.id,data),data)):null;if(lista&&!i)lista.open=true;
  box.append(h('div','prev-mine',h('p','prev-mine-when',maiuscola(perQuando(g))),str(v.perche,'')?h('p','story','«'+v.perche+'»'):null,
   h('div','prev-mine-vals',detti(g,mercati).filter(m=>num(v[m.id])!==null).map(m=>h('span','prev-mine-val',h('small',null,luogo(m).breve),numero(v[m.id])))),
   lista))}
 if(giorni.length)box.append(h('ul','hit-list',giorni.slice(0,5).map(g=>{const [ok,tot]=prese(mia(g));return h('li','hit',h('span','hit-name',h('b',null,maiuscola(g.quando))),h('span','num strong',ok+' giuste su '+tot))})));
 return box;
}
