// La pagina «Mercato»: i titoli che le AI possono comprare, quanto sono cambiati e chi li ha in conto;
// dove investe ogni conto; le parole della borsa spiegate semplici. Più il riquadro «La borsa di oggi» per la pagina Oggi.
import {records,str,num,date,format,money,pct,nice,quale,articolo} from './dati.js';
import {h,link,button,panel,pageTitle,empty,swatch,who,signOf,shortSymbol,CLASSI,AREE,areas,composition,allocBar,details,accountHref} from './ui.js';

const ORDINE=['azioni','etf_azioni','obbligazioni','oro','materie','monetario','cripto','leva','ribasso','altro'];
const titoli=(data,l)=>records(data.mercato?.titoli).filter(t=>t.ammesso?.[l.id]);
const pctCell=v=>h('span','chg '+signOf(v),num(v)===null?'—':pct(v));

/** Mini grafico dei prezzi delle ultime giornate di borsa. */
function trend(values,w=84,hh=26){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${hh}`);svg.setAttribute('class','trend');svg.setAttribute('aria-hidden','true');
 const v=(values||[]).map(num).filter(x=>x!==null);if(v.length<2)return svg;
 const lo=Math.min(...v),hi=Math.max(...v),span=hi-lo||1,up=v.at(-1)>=v[0];
 const line=document.createElementNS(ns,'polyline');line.setAttribute('points',v.map((x,i)=>(2+i/(v.length-1)*(w-4)).toFixed(1)+','+(2+(hi-x)/span*(hh-4)).toFixed(1)).join(' '));
 line.setAttribute('fill','none');line.setAttribute('stroke',up?'#2ee59d':'#ff6b6b');line.setAttribute('stroke-width','2');line.setAttribute('stroke-linejoin','round');line.setAttribute('stroke-linecap','round');svg.append(line);return svg;
}
function holders(t,l,players){
 const ids=Array.isArray(t.chi?.[l.id])?t.chi[l.id]:[];
 const box=h('span','holders');
 for(const id of ids){const p=players.find(x=>x.id===id);if(p)box.append(link(accountHref(p),'holder',swatch(p),h('span',null,p._label)))}
 return box;
}

/** «La borsa di oggi» per la pagina Oggi: indice, Borsa di Milano, titoli in salita, i migliori e i peggiori. */
export function marketToday(l,data){
 const all=titoli(data,l),m=data.mercato;if(!all.length)return null;
 const live=l.provvisorio&&l.provvisorio.data===m?.data,oggi=quale(m?.data)==='oggi'?' oggi':'';
 const box=panel(live?'La borsa di oggi, ancora aperta':'La borsa di '+(m?.data?date(m.data,'long').toLowerCase():'oggi'),
  live?'Prezzi di circa 20 minuti fa'+(l.provvisorio.alle?' (alle '+l.provvisorio.alle+')':'')+' per i titoli che le AI possono comprare: possono ancora cambiare.':'Com’è andata la giornata per i titoli che le AI possono comprare.',link('#mercato','share-btn','Tutti i titoli ›'));
 const bench=all.find(t=>t.indice),mib=records(m?.titoli).find(t=>/^FTSEMIB/.test(t.simbolo)),mov=all.filter(t=>num(t.oggi_pct)!==null);
 const up=mov.filter(t=>t.oggi_pct>0).length,giu=mov.filter(t=>t.oggi_pct<0).length;
 const stat=(label,value,sub)=>h('div','mini-kpi',h('span','mini-kpi-label',label),value,sub?h('span','mini-kpi-sub is-text',sub):null);
 box.append(h('div','market-stats',
  bench?stat('L’indice'+oggi,h('span','mini-kpi-value num '+signOf(bench.oggi_pct),pct(bench.oggi_pct)),'in una settimana '+pct(bench.settimana_pct)):null,
  mib?stat('Borsa di Milano'+oggi,h('span','mini-kpi-value num '+signOf(mib.oggi_pct),pct(mib.oggi_pct)),'indice FTSE MIB'):null,
  stat('Titoli in salita'+oggi,h('span','mini-kpi-value',up+' su '+mov.length),up===giu?'tanti su quanti giù':up>giu?'più su che giù':'più giù che su')));
 const normal=mov.filter(t=>t.classe!=='leva'&&t.classe!=='ribasso').sort((a,b)=>b.oggi_pct-a.oggi_pct);
 const row=t=>h('li','mover',h('span','mover-name',h('b',null,nice(t.simbolo,data,t.nome)),h('small',null,shortSymbol(t.simbolo))),trend(t.corsa,64,22),pctCell(t.oggi_pct));
 if(normal.length>=6)box.append(h('div','movers',h('div',null,h('h3',null,'I migliori'),h('ul','mover-list',normal.slice(0,3).map(row))),h('div',null,h('h3',null,'I peggiori'),h('ul','mover-list',normal.slice(-3).reverse().map(row)))));
 return box;
}

function whereTheyInvest(l,players){
 const box=panel('Dove investono','Ogni barra è un conto: prima per zona del mondo, poi per tipo di titolo. Tocca un nome per aprire il conto.');
 const rows=players.filter(p=>num(p.valore)>0);
 for(const [title,get,table] of [['Per zona del mondo',areas,AREE],['Per tipo di titolo',composition,CLASSI]]){
  const used=new Set(rows.flatMap(p=>get(p).map(x=>x.key))),legend=h('ul','alloc-legend compact');
  for(const [k,[label,color]] of Object.entries(table))if(used.has(k)){const dot=h('span','alloc-dot');dot.style.background=color;legend.append(h('li',null,dot,h('span',null,label)))}
  box.append(h('h3',null,title),legend);const list=h('div','invest-rows');
  for(const p of rows){const parts=get(p);if(!parts.length)continue;
   list.append(h('div','invest-row',link(accountHref(p),'who-link',who(p)),h('div','invest-bar',allocBar(parts,p._label+', '+title.toLowerCase()),h('p','invest-text',parts.filter(x=>x.peso>=1).map(x=>x.label+' '+format(x.peso,0)+'%').join(' · ')))))}
  box.append(list);
 }
 return box;
}

/** Accordi e scontri: i titoli scelti da più AI, le scommesse solitarie e le mosse opposte nello stesso giro. */
function agreements(l,players,data){
 const ais=players.filter(p=>p.tipo==='ai');if(ais.length<2)return null;
 const held=new Map();
 for(const p of ais)for(const x of records(p.posizioni)){if(!held.has(x.simbolo))held.set(x.simbolo,[]);held.get(x.simbolo).push(p)}
 const shared=[...held].filter(([,ps])=>ps.length>=2).sort((a,b)=>b[1].length-a[1].length),alone=[...held].filter(([,ps])=>ps.length===1);
 const byGiro=new Map();
 for(const p of ais)for(const m of records(p.movimenti))if((m.tipo==='compra'||m.tipo==='vendi')&&m.giro){const k=m.giro+'|'+m.simbolo;if(!byGiro.has(k))byGiro.set(k,[]);byGiro.get(k).push({p,m})}
 const clashes=[...byGiro].filter(([,xs])=>xs.some(x=>x.m.tipo==='compra')&&xs.some(x=>x.m.tipo==='vendi'));
 const box=panel('Accordi e scontri tra le AI','Dove la pensano allo stesso modo e dove no.');
 const names=ps=>h('span','holders left',ps.map(p=>link(accountHref(p),'holder',swatch(p),h('span',null,p._label))));
 const line=(sym,ps)=>h('li','agree',h('span','agree-name',h('b',null,nice(sym,data)),h('small',null,shortSymbol(sym))),names(ps));
 box.append(h('h3',null,'Le scelte in comune'),shared.length?h('ul','agree-list',shared.map(([s_,ps])=>line(s_,ps))):h('p','muted','Nessun titolo è in conto a più di un’AI.'));
 if(alone.length)box.append(h('h3',null,'Le scommesse solitarie'),h('ul','agree-list',alone.slice(0,12).map(([s_,ps])=>line(s_,ps))));
 if(clashes.length){box.append(h('h3',null,'Mosse opposte nello stesso giro'));const ul=h('ul','agree-list');
  for(const [k,xs] of clashes.slice(0,8)){const [giro,sym]=k.split('|');ul.append(h('li','agree',h('span','agree-name',h('b',null,nice(sym,data)),h('small',null,date(giro.slice(0,10),'short')+' · '+xs.map(x=>x.p._label+(x.m.tipo==='compra'?' compra':' vende')).join(', '))),names(xs.map(x=>x.p))))}
  box.append(ul)}
 return box;
}

/** Le parole dell'app e della borsa. Il giro è la prima: è la parola che si incontra di più, e gli orari vengono dai dati. */
const parole=data=>{const ore=[...new Set(records(data.giri).map(g=>g.orario).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));return [
 ['Giro','Il momento in cui chiamiamo le AI, e ognuna decide'+(ore.length>1?': alle '+ore.slice(0,-1).join(', ')+' e '+ore.at(-1):'')+'.'],
 ['Seduta','Una giornata di borsa, da quando apre a quando chiude: di solito dalle 9:00 alle 17:30. Le AI la chiamano spesso così.'],
 ['Indice','Un paniere che rappresenta un mercato intero: il FTSE All-World raccoglie circa 4.000 aziende di tutto il mondo. «Battere l’indice» vuol dire fare meglio di chi compra tutto il paniere e non lo tocca più.'],
 ['ETF','Un fondo che si compra in borsa come un’azione e che contiene molti titoli insieme. VWCE, per esempio, segue il FTSE All-World: con un solo acquisto si ha un pezzetto di migliaia di aziende.'],
 ['Azione','Un pezzetto di un’azienda (Eni, Enel, Ferrari…). Rende di più o di meno a seconda di come va quell’azienda: rischio più concentrato di un ETF.'],
 ['Obbligazione','Un prestito a uno Stato o a un’azienda, che paga interessi. BTP e Treasury sono obbligazioni di Italia e Stati Uniti: di solito oscillano meno delle azioni.'],
 ['Fondo monetario','Un ETF che tiene i soldi «parcheggiati» al tasso della Banca Centrale Europea, giorno per giorno: quasi non si muove.'],
 ['A leva (2x, 3x)','Moltiplica ogni giorno il movimento del suo indice: se l’indice sale dell’1% il 3x sale di circa il 3%, ma se scende scende del 3%. Tenuto a lungo può perdere anche quando l’indice è fermo.'],
 ['Al ribasso (short)','Guadagna quando il suo indice scende e perde quando sale. Serve a scommettere contro il mercato o a proteggersi.'],
 ['Guadagno','Quanto è cresciuto (o calato) il conto rispetto ai soldi di partenza, già tolti i costi. In banca lo chiamano «rendimento netto».'],
 ['Punti sull’indice','La differenza tra il guadagno del conto e quello dell’indice: +0,40 punti vuol dire 0,40% meglio dell’indice.'],
 ['Perdita massima','Il calo peggiore dal punto più alto toccato dal conto: dice quanto si soffre nei momenti brutti.'],
 ['Volatilità','Quanto oscilla il valore del conto da un giorno all’altro, riportato a un anno. Più è alta, più il conto va su e giù.'],
 ['Beta','Quanto il conto segue l’indice: 1 vuol dire che si muove come l’indice, 0,5 la metà, sopra 1 più forte. Si calcola dopo 10 giornate di borsa.'],
 ['Correlazione','Da −1 a 1: vicino a 1 il conto sale e scende insieme all’indice, vicino a 0 va per conto suo.'],
 ['Rotazione','Quanti soldi sono stati comprati e venduti in tutto, rispetto al capitale: più è alta, più l’AI cambia idea (e più paga costi).'],
 ['Spread','La piccola differenza tra il prezzo a cui si compra e quello a cui si vende: è il costo principale delle operazioni in questa gara.'],
 ['Costante','Così si chiama chi, dopo almeno 3 mesi di gara, ha battuto l’indice in almeno 6 mesi su 10. Vuol dire che non ha vinto per fortuna una volta sola.'],
 ['Dividendo','La parte di utili che un’azienda o un fondo distribuisce a chi ne ha le quote. In gara si incassa al netto delle tasse (26%).'],
]};

export function market(view,l,players,data){
 const m=data.mercato,viva=l.provvisorio&&l.provvisorio.data===m?.data;
 view.append(pageTitle('Il mercato','Borsa Italiana','I titoli che le AI possono comprare in questa sfida, con i prezzi '+(viva?'di oggi a borsa aperta: quanto sono cambiati oggi':'dell’ultima giornata di borsa: quanto sono cambiati quel giorno')+', in una settimana e dall’inizio della gara, e chi li ha in conto.'));
 const today=marketToday(l,data);if(today){today.querySelector('.share-btn')?.remove();view.append(today)}
 view.append(whereTheyInvest(l,players));
 const agree=agreements(l,players,data);if(agree)view.append(agree);
 const all=titoli(data,l);
 const list=panel('I titoli della gara',(m?.vigilia?'«Dall’inizio» vuol dire dalla chiusura '+articolo('del',date(m.vigilia,'day'))+', l’ultima prima della gara. ':m?.inizio?'«Dall’inizio» vuol dire '+articolo('dal',date(m.inizio,'day'))+'. ':'')+(viva?'Prezzi del momento':'Prezzi di chiusura')+' in euro; il piccolo grafico mostra le ultime dieci giornate.');
 if(!all.length){list.append(empty('Prezzi non disponibili.'));view.append(list);return}
 let onlyHeld=false;const groups=h('div','market-groups');
 const toggle=button('Mostra solo i titoli che qualcuno ha in conto','show-more-btn',()=>{onlyHeld=!onlyHeld;toggle.textContent=onlyHeld?'Mostra tutti i titoli':'Mostra solo i titoli che qualcuno ha in conto';toggle.setAttribute('aria-pressed',String(onlyHeld));draw()});toggle.setAttribute('aria-pressed','false');
 function draw(){
  groups.replaceChildren();
  for(const k of ORDINE){
   const items=all.filter(t=>(CLASSI[t.classe]?t.classe:'altro')===k).filter(t=>!onlyHeld||(t.chi?.[l.id]||[]).length);
   if(!items.length)continue;
   const held=items.filter(t=>(t.chi?.[l.id]||[]).length).length;
   items.sort((a,b)=>((b.chi?.[l.id]||[]).length>0)-((a.chi?.[l.id]||[]).length>0)||str(a.nome).localeCompare(str(b.nome)));
   const rows=h('div','market-rows');
   for(const t of items){
    rows.append(h('div','market-row'+(t.indice?' is-index':''),
     h('span','market-name',h('b',null,nice(t.simbolo,data,t.nome)),h('small',null,shortSymbol(t.simbolo)+' · '+t.nome),t.indice?h('span','tag is-good','l’indice da battere'):null),
     h('span','market-price num',money(t.prezzo,t.valuta||l.valuta)),
     h('span','market-cell',h('small',null,quale(data.mercato?.data)),pctCell(t.oggi_pct)),h('span','market-cell',h('small',null,'settimana'),pctCell(t.settimana_pct)),h('span','market-cell',h('small',null,'dall’inizio'),pctCell(t.dall_inizio_pct)),
     trend(t.corsa),holders(t,l,players)));
   }
   const d=details('gruppo-'+k,h('span','group-title',CLASSI[k][0],h('small',null,items.length+(items.length===1?' titolo':' titoli')+(held?' · '+held+' in conto':''))),rows);
   if(held||onlyHeld)d.open=true;groups.append(d);
  }
  if(!groups.children.length)groups.append(empty('Nessun titolo in conto.'));
 }
 draw();list.append(toggle,groups);view.append(list);
 const words=panel('Le parole della borsa','Spiegate semplici, per leggere l’app.');
 for(const [t,d] of parole(data))words.append(details('parola-'+t.toLowerCase().replace(/\W+/g,'-'),t,h('p','story',d)));
 view.append(words);
}
