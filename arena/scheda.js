// La scheda di un conto: numeri, composizione, la testa dell'AI, l'ultima decisione, titoli e movimenti.
// Impaginazione della «scheda giocatore» di Gemini, contenuti della gara.
import {records,list,date,money,pct,format,num,str,dash,nice,perSoldi} from './dati.js';
import {h,link,button,panel,empty,facts,ledger,details,detailsPigro,change,vsPill,costante,shortHash,shortSymbol,actionTag,trustMeter,signOf,composition,allocBar,allocLegend,CLASSI,tag,areas,divergingBars} from './ui.js';
import {renderChart} from './grafico.js';
import {roleLabel,bravuraOFortuna} from './pagine.js';
import {forecastOf} from './previsioni.js';
import {mesiPrima} from './archivio.js';
import {dividendi} from './appuntamenti.js';
import {promesse,regola,tenuti,tiene} from './promesse.js';

const swatchOf=p=>{const e=h('span','swatch'+(p._index?' is-index':''));if(!p._index)e.style.background=p._line;return e};
const kpi=(label,value,help,cls='',wide=false)=>h('div','kpi-card'+(wide?' kpi-wide':''),h('div','kpi-label',label),h('div','kpi-val '+cls,value),help?h('div','kpi-help',help):null);
function misura(o,ccy){
 if(str(o.misura,''))return o.misura;
 if(o.modo==='tutto')return 'tutto';
 if(o.modo==='importo'&&num(o.valore)!==null)return money(o.valore,ccy);
 if(num(o.valore)!==null)return format(o.valore,3)+(num(o.valore)===1?' titolo':' titoli');
 if(num(o.importo)!==null)return 'circa '+money(o.importo,ccy);
 return '';
}
function orderCards(items,ccy){
 const box=h('div','order-list');
 for(const o of items){
  const when=[o.data_esecuzione&&date(o.data_esecuzione,'short'),num(o.quantita)!==null&&format(o.quantita,3)+(num(o.quantita)===1?' titolo':' titoli'),num(o.prezzo)!==null&&(o.provvisorio?'a circa ':'a ')+money(o.prezzo,o.valuta||ccy)].filter(Boolean).join(' · ');
  box.append(h('div','order-card',h('div','order-top',h('span','order-name',actionTag(o.azione),h('strong',null,shortSymbol(o.simbolo)),h('span','muted',str(o.nome,''))),h('span','num strong',misura(o,ccy))),
   str(o.esito,'')?h('p','order-state',tag(o.esito,o.esito==='eseguito'?'is-good':'')):null,when?h('p','order-when',when):null,str(o.motivo,'')?h('p','order-motivo',o.motivo):null,regola(o.esco_se)?h('p','order-when',regola(o.esco_se)+'.'):null));
 }
 return box;
}
export function pendingOrders(p,ccy){const items=records(p.ordini_in_attesa);return items.length?orderCards(items,ccy):empty('Nessun ordine in attesa.')}

function header(l,p,players){
 const rivals=players.filter(x=>!x._index);
 const pill=h('span','drawer-color-pill');pill.style.background=p._index?'repeating-linear-gradient(180deg,#cbd5e1 0 8px,transparent 8px 13px)':p._line;
 const title=h('h1','drawer-title',p._index?'Indice':p._label);title.tabIndex=-1;
 const sub=(p._index?'':p._via?'alla pari con le altre · ':p._posto?p._posto+'° in classifica · ':'')+roleLabel(p,l);
 const box=h('section','account-head',h('div','drawer-head-info',pill,h('div',null,h('p','eyebrow','Il conto · '+str(l.nome)),title,h('p','drawer-subtitle',sub))));
 const badges=h('div','account-badges',vsPill(p,true),costante(p)?h('span','badge-costante','★ Costante'):null,num(p.violazioni)>0?h('span','violation-pill','⚠ '+format(p.violazioni,0)+(p.violazioni==1?' giorno senza operazioni valide':' giorni senza operazioni valide')):null);
 const big=h('div','account-money',h('span','account-value num',money(p.valore,l.valuta)),h('span','account-change',change(num(p.valore)-num(l.capitale),l.valuta),change(p.rendimento_pct,'%')));
 box.append(big,badges);if(str(p.descrizione,''))box.append(h('p','story',p.descrizione));
 return box;
}
function numbers(l,p){
 const liq=num(p.liquidita),val=num(p.valore),cash=val>0&&liq!==null?liq/val*100:null;
 return h('div','kpi-grid',
  kpi('Valore adesso',money(p.valore,l.valuta),'Partenza: '+money(l.capitale,l.valuta)),
  kpi('Rendimento netto',pct(p.rendimento_pct),'Dopo i costi pagati',signOf(p.rendimento_pct)),
  kpi('Rendimento lordo',pct(p.rendimento_lordo_pct),'Come se non ci fossero costi',signOf(p.rendimento_lordo_pct)),
  kpi('Costi pagati',money(p.costi_pagati,l.valuta),format(p.operazioni,0)+(num(p.operazioni)===1?' operazione':' operazioni')),
  kpi('Perdita massima',pct(p.max_drawdown_pct),'Il calo peggiore dal punto più alto',signOf(p.max_drawdown_pct)),
  kpi('Liquidità',money(p.liquidita,l.valuta),cash===null?'':format(cash,1)+'% del conto, non investita'));
}
// L'analisi del conto: oggi, giorni buoni e cattivi, quanto segue l'indice, quanto è concentrato, quanto si muove e quanto costa.
// I numeri li calcola il programma della gara (arena/analisi.py), uguali per tutti.
function analysis(l,p,players){
 const a=p.analisi;if(!a||typeof a!=='object'||p._via)return null;
 const data=players._data,o=a.oggi,c=a.concentrazione,v=a.vendite,f=a.fermo,bench=players.find(x=>x._index),contrib=records(a.contributi);
 const box=panel('Come sta andando','Il conto in parole semplici: oggi, i giorni buoni e cattivi, le mosse riuscite e quelle sbagliate.');
 const tiles=[];
 if(o)tiles.push(kpi(players._live&&o.data===players._liveDate?'Oggi, seduta in corso':'L’ultima seduta ('+date(o.data,'short')+')',h('span',null,pct(o.pct)),change(o.euro,l.valuta),signOf(o.pct)));
 if(num(a.sedute)>0)tiles.push(kpi('Giorni in guadagno',format(a.giorni_positivi??0,0)+' su '+format(a.sedute,0),num(a.giorni_positivi)*2>=num(a.sedute)?'più giorni su che giù':'più giorni giù che su'));
 if(a.giorno_migliore)tiles.push(kpi('Il giorno migliore',pct(a.giorno_migliore.pct),date(a.giorno_migliore.data,'long'),signOf(a.giorno_migliore.pct)));
 if(a.giorno_peggiore)tiles.push(kpi('Il giorno peggiore',pct(a.giorno_peggiore.pct),date(a.giorno_peggiore.data,'long'),signOf(a.giorno_peggiore.pct)));
 if(f&&!p._index)tiles.push(kpi('E se fosse rimasta ferma?',h('span',null,(num(f.differenza)>=0?'+':'')+money(f.differenza,l.valuta)),num(f.operazioni_dopo)?'Con i titoli del '+date(f.dal,'short')+' e nessuna mossa dopo avrebbe '+money(f.valore,l.valuta)+(num(f.operazioni_dopo)===1?': la sua unica mossa '+(num(f.differenza)>=0?'ha reso':'è costata'):': le sue '+format(f.operazioni_dopo,0)+' mosse '+(num(f.differenza)>=0?'hanno reso':'sono costate'))+' la differenza.':'Non ha più mosso il conto dal '+date(f.dal,'short')+'.',num(f.operazioni_dopo)?signOf(f.differenza):'',true));
 const best=contrib.find(x=>num(x.euro)>0),worst=[...contrib].reverse().find(x=>num(x.euro)<0);
 if(best)tiles.push(kpi('Il colpo migliore',h('span',null,'+'+money(best.euro,l.valuta)),nice(best.simbolo,data,best.nome)+(best.in_conto===false?' (venduto)':''),'is-pos'));
 if(worst)tiles.push(kpi('La cantonata',h('span',null,money(worst.euro,l.valuta)),nice(worst.simbolo,data,worst.nome)+(worst.in_conto===false?' (venduto)':''),'is-neg'));
 box.append(h('div','kpi-grid',tiles));
 if(contrib.length){
  const total=num(p.valore)-num(l.capitale),show=contrib.length>8?[...contrib.slice(0,4),...contrib.slice(-4)]:contrib;
  box.append(h('h3',null,'Da dove viene il risultato'),h('p','hint','Per ogni titolo: il guadagno di quelli in conto, più quello già incassato vendendo, più i dividendi. La somma fa il risultato del conto: ',change(total,l.valuta),'.'),divergingBars(show.map(x=>({...x,nome:nice(x.simbolo,data,x.nome)})),l.valuta));
  if(contrib.length>8)box.append(details('contributi-'+p._key,'Tutti i '+contrib.length+' titoli',divergingBars(contrib.map(x=>({...x,nome:nice(x.simbolo,data,x.nome)})),l.valuta)));
 }
 const zone=areas(p);
 if(zone.length)box.append(h('h3',null,'Dove sono investiti i soldi'),allocBar(zone,'Zone del mondo'),allocLegend(zone,l.valuta));
 // le misure da esperti, ognuna con la sua spiegazione
 const ex=[],sedute=num(a.sedute)||0,enough=sedute>=10;
 ex.push(kpi('Quanto oscilla (volatilità)',enough&&num(p.volatilita_pct)>0?format(p.volatilita_pct,1)+'% all’anno':h('span','is-word','in arrivo'),enough?(num(bench?.volatilita_pct)>0&&!p._index?'l’indice: '+format(bench.volatilita_pct,1)+'%. Più è alta, più il conto va su e giù.':'Più è alta, più il conto va su e giù.'):'si calcola dalla 10ª seduta, ora sono '+format(sedute,0)+': con pochi giorni il numero non è affidabile'));
 if(!p._index&&!perSoldi(l))ex.push(kpi('Quanto segue l’indice (beta)',num(a.beta)!==null?format(a.beta,2):h('span','is-word','in arrivo'),num(a.beta)!==null?'1 = si muove come l’indice, 0,5 = la metà. Correlazione '+format(a.correlazione,2)+'.':'si calcola dalla 10ª seduta, ora sono '+format(sedute,0)));
 if(c)ex.push(kpi('Il titolo più grosso',format(c.peso_max_pct,1)+'%',nice(c.simbolo_max,data,c.nome_max)+' · in tutto '+format(c.titoli,0)+(c.titoli===1?' titolo':' titoli')));
 if(num(a.rotazione_pct)!==null&&!p._index)ex.push(kpi('Soldi mossi',money(num(a.rotazione_pct)*num(l.capitale)/100,l.valuta),'comprati e venduti in '+format(sedute,0)+(num(sedute)===1?' seduta (':' sedute (')+format(a.rotazione_pct,0)+'% del capitale)'));
 ex.push(kpi('Costi pagati',money(p.costi_pagati,l.valuta),format(a.costi_pct,2)+'% del capitale, in '+format(p.operazioni,0)+(num(p.operazioni)===1?' operazione':' operazioni')));
 if(v&&v.totali)ex.push(kpi('Vendite in guadagno',format(v.in_guadagno,0)+' su '+format(v.totali,0),h('span',null,'risultato delle vendite ',change(v.guadagno,l.valuta))));
 box.append(details('esperti-'+p._key,'Le misure da esperti (spiegate)',h('div','kpi-grid',ex)));
 const diary=dayByDay(l,p,players);if(diary)box.append(diary);
 return box;
}
// L'estratto conto: il valore di ogni seduta, la variazione del giorno e il confronto con l'indice dall'inizio.
function dayByDay(l,p,players){
 const curve=Array.isArray(p.curva)?p.curva.filter(x=>Array.isArray(x)&&num(x[1])!==null):[];if(curve.length<2)return null;
 const bench=players.find(x=>x._index),bmap=new Map((Array.isArray(bench?.curva)?bench.curva:[]).map(x=>[x[0],num(x[1])])),cap=num(l.capitale),soldi=perSoldi(l);
 // in «Chi fa più soldi» l'ultima colonna è quanto mancava, quella sera, a chi era in testa fra le AI
 const quellaSera=(c,d)=>{for(let i=c.length-1;i>=0;i--)if(c[i][0]<=d)return num(c[i][1]);return null};
 const testa=d=>Math.max(...players.filter(x=>x.tipo==='ai').map(x=>quellaSera(Array.isArray(x.curva)?x.curva:[],d)??-Infinity));
 return detailsPigro('estratto-'+p._key,'Il conto giorno per giorno ('+curve.length+(curve.length===1?' seduta)':' sedute)'),()=>{
  const rows=[];
  for(let i=curve.length-1;i>=0;i--){
   const [d,v]=curve[i],prev=i?num(curve[i-1][1]):null,bv=bmap.get(d),r=(v/cap-1)*100,rb=bv?(bv/cap-1)*100:null,t=soldi?testa(d):0;
   rows.push([date(d,'short'),money(v,l.valuta),prev?change((v/prev-1)*100,'%'):'—',change(r,'%'),soldi?(Number.isFinite(t)?(t-v<.005?'in testa':change(v-t,l.valuta)):'—'):p._index||rb===null?'—':change(r-rb,'pt')]);
  }
  return ledger('Il conto giorno per giorno',['Seduta','Valore','Nel giorno','Dall’inizio',soldi?'Dalla prima':'Sull’indice'],rows);
 });
}
function compositionPanel(l,p){
 const parts=composition(p);if(!parts.length)return null;
 const box=panel('Com’è fatto il conto','Quanta parte dei soldi sta in ogni tipo di titolo.');
 box.append(allocBar(parts,'Composizione del conto'),allocLegend(parts,l.valuta));
 if(parts.some(x=>x.key==='leva'||x.key==='ribasso'))box.append(h('p','leva-help-box','⚡ I titoli «a leva» moltiplicano ogni giorno i movimenti del loro indice (per 2 o per 3); quelli «al ribasso» guadagnano quando l’indice scende. Anche le perdite si moltiplicano.'));
 return box;
}
// La testa dell'AI: fiducia, diario e scommesse contro l'indice. I numeri li calcola il programma della gara (arena/consapevolezza.py).
function mind(l,p){
 const d=p.ultima_decisione&&typeof p.ultima_decisione==='object'?p.ultima_decisione:{},c=p.consapevolezza||{},bets=records(p.scommesse),q=num(d.probabilita),f=q??num(d.fiducia),soldi=perSoldi(l);
 if(f===null&&!str(d.diario,'')&&!d.ferma&&!bets.length)return null;
 const box=panel('La testa di '+p._label,p.tipo==='ai'?(soldi?'Che cosa pensa e quanto è sicura di guadagnare più delle altre.':'Che cosa pensa, quanto si fida di sé e se le sue scommesse battono l’indice.'):'Le sue scommesse a confronto con l’indice.');
 const meter=trustMeter(d.fiducia,q);
 if(meter)box.append(h('div','trust-row',h('span','kpi-label','Fiducia'),meter,h('span','muted',(q!==null?'le probabilità che si dà di ':'quanto è sicura di ')+(soldi?'guadagnare più delle altre':'battere l’indice')+' nelle prossime '+format(c.sedute??5,0)+' sedute')));
 if(d.ferma)box.append(h('p','note','In questo giro è rimasta ferma: nessuna mossa '+(soldi?'la convinceva.':'le sembrava migliore dell’indice.')));
 if(str(d.diario,''))box.append(h('blockquote','decision-quote','«'+d.diario+'»'));
 const cal=c.fiducia,seen=records(c.esiti).filter(e=>e.battuto===true||e.battuto===false);
 const sc=c.si_conosce;if(sc&&num(sc.giudicate)>0)box.append(siConosce(sc));
 else if(cal&&num(cal.nette)>0)box.append(h('p','story','Sa quando ha ragione? Quando si è sbilanciata (fiducia alta o bassa) ci ha preso '+format(cal.giuste,0)+(cal.giuste===1?' volta':' volte')+' su '+format(cal.nette,0)+'.'));
 else if(seen.length){const e=seen.at(-1);box.append(h('p','story','Dal '+date(e.data,'short')+', dopo '+format(e.sedute,0)+(e.sedute===1?' seduta':' sedute')+': conto '+pct(e.conto_pct)+(soldi?', la migliore delle altre ':', indice ')+pct(e.indice_pct)+'. Il giudizio sulla fiducia arriva dopo '+format(c.sedute??5,0)+' sedute.'))}
 if(bets.length){
  const b=c.bilancio;box.append(h('h3',null,'Le scommesse contro l’indice'),h('p','muted','Ogni titolo è confrontato con gli stessi soldi messi nell’indice lo stesso giorno.'));
  if(b){const bar=h('div','bets-bar big');for(const [k,cls] of [['vinte','won'],['pari','even'],['perse','lost']]){const n=num(b[k])||0;if(n){const s=h('span',cls,format(n,0));s.style.flex=String(n);bar.append(s)}}
   box.append(bar,h('p','story',format(b.vinte,0)+(b.vinte===1?' vinta':' vinte')+', '+format(b.perse,0)+(b.perse===1?' persa':' perse')+', '+format(b.pari,0)+' alla pari: in tutto ',change(b.vantaggio,l.valuta),' rispetto all’indice.'))}
  const riga=x=>{const res=h('span','cell-stack',tag(x.esito==='vince'?(x.al?'Vinta':'Sta vincendo'):x.esito==='perde'?(x.al?'Persa':'Sta perdendo'):'Alla pari',x.esito==='vince'?'is-good':x.esito==='perde'?'is-bad':''));if(x.esito!=='pari'&&num(x.differenza)!==null)res.append(change(x.differenza,l.valuta));
   return [h('span','cell-stack',h('b',null,shortSymbol(x.simbolo)),h('small',null,str(x.nome,''))),x.al?date(x.dal,'short')+' – '+date(x.al,'short'):'dal '+date(x.dal,'short'),money(x.valore,l.valuta),num(x.con_indice)===null?dash:money(x.con_indice,l.valuta),res]};
  const tabella=x=>ledger('Scommesse contro l’indice',['Titolo','Periodo','Vale','Stessi soldi nell’indice','Risultato'],x.map(riga));
  // quelle aperte e le ultime chiuse ci sono subito; le altre un mese alla volta
  let table=tabella(bets);const lette=[],altre=mesiPrima(p.scommesse_mesi,'movimenti',(m,n)=>'Mostra le scommesse chiuse di '+m+' ('+n+')',(j,m)=>{
   lette.push(...records(j.leghe?.[l.id]?.[p.id]?.scommesse));const nuova=tabella([...bets.filter(x=>!x.al),...lette,...bets.filter(x=>x.al&&x.al<m)]);table.replaceWith(nuova);table=nuova});
  box.append(bets.length>3?details('scommesse-'+p._key,(!altre.length&&num(b?.totali)>bets.length?'Le ultime ':'Le ')+format(altre.length?num(b?.totali)??bets.length:bets.length,0)+' scommesse una per una',table,...altre):table);
 }
 return box;
}
/** «Quando dice 70, succede 55 volte su 100»: la fiducia da 0 a 100 contro i fatti. Con poche giornate si danno i numeri e basta. */
function siConosce(c){
 const volte=x=>format(x.successe,0)+(num(x.successe)===1?' volta':' volte')+' su '+format(x.giudicate,0),n=num(c.giudicate),servono=num(c.servono)??10,su100=x=>Math.round(num(x.successe)/num(x.giudicate)*100);
 const e=h('p','story','Si conosce? In media si dava il ',h('b','num',format(c.diceva,0)+'%'),' di probabilità, ed è successo ',h('b',null,volte(c)),n<servono?'. Sono poche giornate: per capire se si conosce ne servono almeno '+format(servono,0)+'.':', cioè '+format(su100(c),0)+' volte su 100.');
 const f=records(c.fasce).filter(x=>num(x.giudicate)>=5).sort((a,b)=>num(b.giudicate)-num(a.giudicate)).slice(0,2);
 if(n>=servono&&f.length)e.append(' '+f.map(x=>'Quando dice circa '+format(x.diceva,0)+', succede '+format(su100(x),0)+' volte su 100 ('+format(x.giudicate,0)+' giornate).').join(' '));
 return e;
}
function decision(l,p,data){
 const d=p.ultima_decisione;if(!d||typeof d!=='object'||!Object.keys(d).length)return null;
 const ora=/-(\d{2})(\d{2})$/.exec(str(d.giro,''));
 const box=panel('L’ultima decisione',[date(d.data,'day'),ora&&'giro delle '+Number(ora[1])+':'+ora[2]].filter(Boolean).join(' · '),str(d.esito,'')?h('span','decision-status',d.esito.charAt(0).toUpperCase()+d.esito.slice(1)):null);
 if(str(d.radar,''))box.append(h('h3',null,'Cosa ha visto sui mercati'),h('p','story',d.radar));
 if(str(d.commento,''))box.append(h('h3',null,'La strategia'),h('blockquote','decision-quote','«'+d.commento+'»'));
 const orders=records(d.ordini);if(orders.length)box.append(h('h3',null,'Gli ordini decisi'),orderCards(orders,l.valuta));
 const tieni=tenuti(d.tengo);if(tieni.length)box.append(h('h3',null,'Che cosa non vende'),...tieni.map(s=>h('p','story',tiene(s,nice(s.simbolo,data,s.simbolo)))));
 for(const r of records(d.scartati)){const o=r.ordine,what=typeof o==='string'?o:[str(o?.azione,''),shortSymbol(o?.simbolo),num(o?.valore)!==null?(o.modo==='importo'?money(o.valore,l.valuta):format(o.valore,3)+(num(o.valore)===1?' titolo':' titoli')):''].filter(Boolean).join(' · ');
  box.append(h('p','note is-warn','Ordine scartato: '+what+'. '+str(r.motivo,'Motivo non disponibile.')))}
 if(d.busta)box.append(details('busta-conto-'+p._key,'La busta sigillata di questa decisione',facts([['Sigillata',date(d.busta.sigillata_alle,'full')],['Impronta',h('code',null,shortHash(d.busta.sha256))],['Fonte',str(d.busta.fonte)],['Modello',str(d.busta.modello)]])));
 return box;
}
function positions(l,p,players){
 const items=records(p.posizioni),box=panel('Titoli in conto','Ogni barra è la parte del conto messa in quel titolo.');
 if(!items.length&&!(num(p.liquidita)>0)){box.append(empty('Nessun titolo in conto.'));return box}
 const list=h('div','position-list');
 for(const x of items){
  const peso=Math.max(0,Math.min(100,num(x.peso_pct)||0)),[cl,col]=CLASSI[x.classe]||CLASSI.altro,fill=h('div','pos-weight-fill');fill.style.width=peso.toFixed(1)+'%';fill.style.background=col;
  list.append(h('div','pos-card',h('div','pos-top',h('span','order-name',h('strong',null,nice(x.simbolo,players._data,x.nome)),h('span','muted',shortSymbol(x.simbolo))),h('span','num strong',format(peso,1)+'%')),
   h('div','pos-sub',h('span',null,'Vale ',h('strong','num',money(x.valore,l.valuta))),h('span',null,'Guadagno ',change(x.guadagno,l.valuta),' ',change(x.pnl_pct,'%')),h('span',null,format(x.quantita,3)+' × '+money(x.prezzo,l.valuta)),h('span','class-tag',cl)),
   h('div','pos-weight-track',fill)));
 }
 const liq=num(p.liquidita),val=num(p.valore);
 if(!p._index&&liq!==null&&val>0){const w=Math.min(100,liq/val*100),fill=h('div','pos-weight-fill');fill.style.width=w.toFixed(1)+'%';fill.style.background=CLASSI.liquidita[1];
  list.append(h('div','pos-card',h('div','pos-top',h('strong',null,'Liquidità (soldi finti non investiti)'),h('span','num strong',format(w,1)+'%')),h('div','pos-sub',h('span',null,'Disponibile ',h('strong','num',money(liq,l.valuta)))),h('div','pos-weight-track',fill)))}
 box.append(list);return box;
}
function movements(l,p,players){
 const items=records(p.movimenti),box=panel('Movimenti','Dal più recente. Sotto ogni movimento: i costi e i soldi rimasti dopo.');
 if(!items.length){box.append(empty('Nessun movimento registrato.'));return box}
 const card=m=>{
  const costs=[['commissione',m.commissione],['differenza di prezzo',m.costo_spread],['cambio',m.costo_cambio],['imposta',m.imposta]].filter(([,v])=>num(v));
  const diviso=m.tipo==='frazionamento',[nuovi,vecchi]=str(m.rapporto,'1:1').split(':').map(Number);       // «10:1»: ogni titolo è diventato dieci
  const amount=m.tipo==='dividendo'?money(m.netto,m.valuta||l.valuta)+' netti':diviso?format(m.da,0)+' → '+format(m.quantita,0)+' titoli':money(m.controvalore,m.valuta||l.valuta);
  return h('div','hist-card',h('div','hist-top',h('span','order-name',actionTag(m.tipo),h('strong',null,nice(m.simbolo,players._data,m.nome)),h('span','muted',shortSymbol(m.simbolo))),h('span','num strong',amount)),
   h('div','hist-meta',h('span',null,date(m.data,'day')),m.stacco?h('span',null,'Per chi aveva i titoli prima del '+date(m.stacco,'short')):null,m.provvisorio?h('span',null,'Si esegue alla chiusura: i numeri qui sono quelli del momento'):null,diviso?h('span',null,(vecchi===1?'Ogni titolo è diventato ':'Ogni '+format(vecchi,0)+' titoli sono diventati ')+format(nuovi,0)+': il valore resta lo stesso'):num(m.quantita)!==null?h('span',null,format(m.quantita,3)+' × '+money(m.prezzo??m.per_unita,m.valuta||l.valuta)):null,
    costs.length?h('span',null,'Costi '+costs.map(([k,v])=>k+' '+money(v,l.valuta)).join(', ')):null,num(m.liquidita)!==null?h('span',null,'Liquidità dopo '+money(m.liquidita,l.valuta)):null,
    num(m.guadagno)!==null?h('span',null,'Guadagno ',change(m.guadagno,l.valuta)):null),
   str(m.motivo,'')?h('p','hist-motivo',m.motivo):null);
 };
 const elenco=h('div','history-list',items.slice(0,6).map(card)),mostra=x=>elenco.replaceChildren(...x.map(card)),mesi=list(p.movimenti_mesi),letti=[];box.append(elenco);
 // qui ci sono gli ultimi; gli altri stanno nei file dei mesi e si aggiungono toccando il tasto
 const altri=mesiPrima(mesi,'movimenti',(m,n)=>mesi.length===1?'Mostra tutti i '+n+' movimenti':'Mostra i movimenti di '+m+' ('+n+')',(j,m)=>{letti.push(...records(j.leghe?.[l.id]?.[p.id]?.movimenti));mostra([...letti,...items.filter(x=>str(x.data,'')<m)])},()=>{if(!letti.length)mostra(items)});
 if(altri.length)box.append(...altri);
 else if(items.length>6){const tagliati=num(p.operazioni)>items.filter(m=>m.tipo==='compra'||m.tipo==='vendi').length,more=button((tagliati?'Mostra gli ultimi ':'Mostra tutti i ')+format(items.length,0)+' movimenti','show-more-btn',()=>{mostra(items);more.remove()});box.append(more)}
 return box;
}
function extra(l,p){
 const box=panel('I numeri del conto');
 box.append(facts([['Operazioni',format(p.operazioni,0)],['Violazioni',format(p.violazioni,0)],['Giri con risposta',format(p.risposte,0)+' su '+format(p.giri,0)],['Oscillazione dei rendimenti (volatilità)',pct(p.volatilita_pct,false)],perSoldi(l)?['Tappe vinte',format(records(l.tappe).filter(x=>!x.in_corso&&(x.vince||[]).includes(p.id)).length,0)+' su '+format(records(l.tappe).filter(x=>!x.in_corso).length,0)]:['Mesi battuti',format(p.mesi_battuti,0)+' su '+format(p.mesi_totali,0)],['Soldi investiti',money(p.investito,l.valuta)],['Dividendi incassati',money(p.dividendi,l.valuta)],['Guadagni già realizzati',change(p.guadagni_realizzati,l.valuta)]]));
 const c=p.costi;if(c)box.append(h('h3',null,'I costi nel dettaglio'),facts([['Commissioni',money(c.commissioni,l.valuta)],['Differenza tra prezzo di acquisto e di vendita',money(c.spread,l.valuta)],['Cambio valuta',money(c.cambio,l.valuta)],['Imposte',money(c.imposte,l.valuta)]]));
 return box;
}

let watcher=null;
export function account(view,l,p,players,data){
 players._data=data;players._live=!!l.provvisorio;players._liveDate=l.provvisorio?.data;
 const sticky=h('div','account-sticky',h('span','who',swatchOf(p),h('b',null,p._index?'Indice':p._label)),h('span','num',money(p.valore,l.valuta)),h('span','tower-return '+signOf(p.rendimento_pct),pct(p.rendimento_pct)));
 sticky.setAttribute('aria-hidden','true');
 const head=header(l,p,players);
 view.append(sticky,link('#oggi','back','‹ Torna alla classifica'),head,numbers(l,p));
 view.append(...dividendi(p,data,l.valuta));
 // la barra compare solo quando l'intestazione del conto è uscita dallo schermo
 watcher?.disconnect();
 if('IntersectionObserver' in window){watcher=new IntersectionObserver(([e])=>sticky.classList.toggle('is-shown',!e.isIntersecting&&e.boundingClientRect.top<0));watcher.observe(head)}
 const soldi=perSoldi(l),graph=panel(p._index?'Andamento dell’indice':soldi?'Il conto e le altre':'Il conto contro l’indice','Guadagno in percentuale dalla partenza. Tocca il grafico per leggere il giorno.'),host=h('div','chart-host');graph.append(host);view.append(graph);
 renderChart(host,l,players.filter(x=>x===p||x._index||(soldi&&x.tipo==='ai')),{compact:true,memory:'conto:'+l.id+':'+p._key});
 const an=analysis(l,p,players);if(an)view.append(an);
 view.append(bravuraOFortuna(l,players,data,p));
 const duo=h('div','duo');for(const x of [compositionPanel(l,p),mind(l,p)])if(x)duo.append(x);if(duo.children.length)view.append(duo);
 if(p._index){const box=panel('Come funziona l’indice');box.append(h('p','story','Con gli stessi soldi degli altri, il giocatore Indice ha comprato solo '+str(l.benchmark?.nome,'l’indice')+' il primo giorno e non lo tocca più: niente scelte, quasi niente costi. È il traguardo da battere.'));view.append(box)}
 const dec=decision(l,p,data);if(dec)view.append(dec);
 const prev=forecastOf(p,data);if(prev)view.append(prev);
 if(records(p.ordini_in_attesa).length){const w=panel('Ordini in attesa','Partono '+str(l.prossima_esecuzione,'alla prossima apertura di borsa')+'.');w.append(pendingOrders(p,l.valuta));view.append(w)}
 const pr=promesse(p,data);if(pr)view.append(pr);
 view.append(positions(l,p,players),movements(l,p,players),extra(l,p));
}
