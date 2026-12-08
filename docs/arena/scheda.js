import {stage,records,date,money,pct,format,num,str,dot,dash} from './dati.js';
import {section,empty,facts,gridTable,instrument,change,cashGain,shortHash,chip} from './ui.js';
import {renderChart} from './chart.js';

const actionName=x=>({compra:'Acquisto',vendi:'Vendita',dividendo:'Dividendo',frazionamento:'Frazionamento'})[x]||str(x,'Movimento');
function orderList(items,currency){
 const ul=stage('ul',null,'orders');
 for(const o of items){
  const li=stage('li'),top=stage('div',null,'line');top.append(stage('strong',actionName(o.azione)+' · '+str(o.simbolo)),chip(str(o.esito,'In attesa')));
  li.append(top);const info=[str(o.nome,''),str(o.misura,''),num(o.importo)!==null?'Stima '+money(o.importo,currency):''].filter(Boolean);
  if(info.length)li.append(stage('p',info.join(' · '),'muted'));
  if(o.motivo)li.append(stage('p',o.motivo));
  if(o.data_esecuzione||num(o.prezzo)!==null||num(o.quantita)!==null)li.append(stage('small',[o.data_esecuzione&&date(o.data_esecuzione),num(o.quantita)!==null&&format(o.quantita)+(num(o.quantita)===1?' titolo':' titoli'),num(o.prezzo)!==null&&'a '+money(o.prezzo,o.valuta||currency)].filter(Boolean).join(' · ')));
  ul.append(li);
 }return ul;
}
export function pendingOrders(p,currency){const items=records(p.ordini_in_attesa);return items.length?orderList(items,currency):empty('Nessun ordine in attesa.')}
function decision(p,ccy){
 const box=section('L’ultima decisione'),d=p.ultima_decisione;
 if(!d||typeof d!=='object'||!Object.keys(d).length){box.append(empty('Nessuna decisione disponibile.'));return box}
 box.append(stage('p',[date(d.data),d.giro&&'Giro '+d.giro,str(d.esito,'')].filter(Boolean).join(' · '),'muted'));
 for(const [title,body] of [['Cosa ha visto sui mercati',d.radar],['La strategia',d.commento]])if(body){box.append(stage('h3',title),stage('p',body,'story'))}
 const orders=records(d.ordini);if(orders.length)box.append(stage('h3','Gli ordini decisi'),orderList(orders,ccy));
 for(const r of records(d.scartati)){
  const o=r.ordine,what=typeof o==='string'?o:[actionName(o?.azione),str(o?.simbolo,''),num(o?.valore)!==null?(o.modo==='importo'?money(o.valore,ccy):format(o.valore)+' titoli'):''].filter(Boolean).join(' · ');
  box.append(stage('h3','Ordine scartato'),stage('p',what),stage('p',str(r.motivo,'Motivo non disponibile.'),'muted'));
 }
 if(d.busta){box.append(stage('h3','Busta della decisione'),facts([['Sigillata',date(d.busta.sigillata_alle,'full')],['Impronta',shortHash(d.busta.sha256)],['Fonte',str(d.busta.fonte)],['Modello',str(d.busta.modello)]]))}
 return box;
}
// Consapevolezza: fiducia, diario e scommesse contro l'indice. I numeri li calcola il programma della gara (arena/consapevolezza.py).
export const trustDots=f=>'●'.repeat(f)+'○'.repeat(5-f);
function mind(p,l){
 const d=p.ultima_decisione&&typeof p.ultima_decisione==='object'?p.ultima_decisione:{},c=p.consapevolezza||{},bets=records(p.scommesse),f=num(d.fiducia);
 if(f===null&&!str(d.diario,'')&&!d.ferma&&!bets.length)return null;
 const box=section('La testa di '+p._label,p.tipo==='ai'?'Che cosa pensa, quanto si fida di sé e se le sue scommesse battono l’indice.':'Le sue scommesse a confronto con l’indice.');
 if(f!==null&&f>=1&&f<=5)box.append(stage('h3','Fiducia'),stage('p',trustDots(f)+'  '+f+' su 5','trust'),stage('p','Quanto è sicura che questo conto batterà l’indice nelle prossime '+format(c.sedute??5)+' sedute di borsa.','muted'));
 if(d.ferma)box.append(stage('p','In questo giro è rimasta ferma: nessuna mossa le sembrava migliore dell’indice.','story'));
 if(str(d.diario,''))box.append(stage('h3','Il suo diario'),stage('p','«'+d.diario+'»','story'));
 const cal=c.fiducia,seen=records(c.esiti).filter(e=>e.battuto===true||e.battuto===false);
 if(cal&&num(cal.nette)>0)box.append(stage('h3','Sa quando ha ragione?'),stage('p','Quando si è sbilanciata (fiducia alta o bassa) ci ha preso '+format(cal.giuste)+(cal.giuste===1?' volta':' volte')+' su '+format(cal.nette)+'.','story'));
 else if(seen.length){const e=seen[seen.length-1];box.append(stage('h3','Com’è andata finora'),stage('p','Dal '+date(e.data)+', dopo '+format(e.sedute)+(e.sedute===1?' seduta':' sedute')+': conto '+pct(e.conto_pct)+', indice '+pct(e.indice_pct)+'. Il giudizio sulla fiducia arriva dopo '+format(c.sedute??5)+' sedute.','story'))}
 if(bets.length){
  const b=c.bilancio;box.append(stage('h3','Le scommesse contro l’indice'),stage('p','Ogni titolo è confrontato con gli stessi soldi messi nell’indice lo stesso giorno.','muted'));
  if(b)box.append(stage('p',format(b.vinte)+(b.vinte===1?' vinta':' vinte')+' · '+format(b.perse)+(b.perse===1?' persa':' perse')+' · '+format(b.pari)+' alla pari · in tutto '+(num(b.vantaggio)>0?'+':'')+money(b.vantaggio,l.valuta)+' rispetto all’indice','story'));
  const table=gridTable('Scommesse contro l’indice',['Titolo','Periodo','Vale','Gli stessi soldi nell’indice','Risultato'],bets.map(x=>{
   const res=stage('span',null,'instrument');res.append(chip(x.esito==='vince'?(x.al?'Vinta':'Sta vincendo'):x.esito==='perde'?(x.al?'Persa':'Sta perdendo'):'Alla pari',x.esito==='vince'?'good':x.esito==='perde'?'bad':''));
   if(x.esito!=='pari'&&num(x.differenza)!==null)res.append(change(x.differenza,l.valuta));
   return [instrument(x),x.al?date(x.dal)+' – '+date(x.al):'dal '+date(x.dal),money(x.valore,l.valuta),num(x.con_indice)===null?dash:money(x.con_indice,l.valuta),res];
  }));
  // tante scommesse allungano troppo la pagina sul telefono: oltre le tre si aprono con un tocco
  if(bets.length>3){const more=stage('details');more.id='scommesse-'+p._key;more.append(stage('summary','Le '+format(bets.length)+' scommesse una per una'),table);box.append(more)}else box.append(table);
 }
 return box;
}
function movementRows(items,ccy){
 return items.map(m=>{
  const what=stage('span',null,'instrument');what.append(stage('b',actionName(m.tipo)+' · '+str(m.simbolo)),stage('small',str(m.nome,'')));
  if(m.motivo)what.append(stage('small',m.motivo));
  if(num(m.guadagno)!==null)what.append(change(m.guadagno,ccy));
  const costs=stage('span',null,'instrument');
  const parts=[['Commissione',m.commissione],['Differenza di prezzo',m.costo_spread],['Cambio valuta',m.costo_cambio],['Imposta',m.imposta]].filter(([,v])=>num(v)!==null);
  if(parts.length){costs.append(stage('b',money(parts.reduce((a,[,v])=>a+num(v),0),ccy)));for(const [k,v] of parts)if(num(v)!==0)costs.append(stage('small',k+' '+money(v,ccy)))}
  else if(m.tipo==='dividendo'&&num(m.lordo)!==null&&num(m.netto)!==null)costs.textContent='Trattenuta '+money(m.lordo-m.netto,ccy);
  else costs.textContent=dash;
  const amount=stage('span',null,'instrument');if(m.tipo==='dividendo'){amount.append(stage('b',money(m.netto,ccy)+' netti'),stage('small','Lordi '+money(m.lordo,ccy)))}else amount.textContent=money(m.controvalore,ccy);
  return [date(m.data),what,format(m.quantita),money(m.prezzo??m.per_unita,m.valuta||ccy),amount,costs,money(m.liquidita,ccy)];
 });
}
export function account(view,l,p,players){
 const back=stage('a','‹  Tutti i conti','back');back.href='#oggi';view.append(back);
 const top=stage('section',null,'accountHero');
 const info=stage('div');info.append(stage('p','Il conto · '+str(l.nome),'eyebrow'));
 const h=stage('h1',p._label);h.tabIndex=-1;h.prepend(dot(p));info.append(h,stage('p',str(p.descrizione,''),'sub'));
 if(p.modello)info.append(stage('small','Modello · '+p.modello));
 info.append(stage('div',money(p.valore,l.valuta),'bigMoney'));
 const numbers=stage('div',null,'inline');numbers.append(change(cashGain(p,l),l.valuta),change(p.rendimento_pct,'%'),stage('span',p._index?'Indice di riferimento':'Rispetto all’indice: '+(num(p._gap)===null?dash:format(p._gap,2,true)+' punti')));
 info.append(numbers);top.append(info);
 const chart=stage('div',null,'smallChart');chart.setAttribute('aria-label','Andamento del conto rispetto all’indice');top.append(chart);view.append(top);
 renderChart(chart,l,players.filter(x=>x===p||x._index),true);
 view.append(facts([['Liquidità (soldi non investiti)',money(p.liquidita,l.valuta)],['Soldi investiti',money(p.investito,l.valuta)],['Costi pagati',money(p.costi_pagati,l.valuta)],['Dividendi incassati',money(p.dividendi,l.valuta)],['Guadagni già realizzati',change(p.guadagni_realizzati,l.valuta)]],'metrics'));
 const head=mind(p,l);if(head)view.append(head);
 const pos=section('Titoli in conto','Posizioni aperte e quota del conto investita in ciascun titolo.'),positions=records(p.posizioni);
 pos.append(positions.length?gridTable('Posizioni aperte',['Titolo','Quantità','Prezzo medio','Prezzo di oggi','Valore','Guadagno','Peso'],positions.map(x=>{
  const gain=stage('span',null,'instrument');gain.append(change(x.guadagno,l.valuta),change(x.pnl_pct,'%'));
  return [instrument(x),format(x.quantita),money(x.prezzo_medio,l.valuta),money(x.prezzo,l.valuta),money(x.valore,l.valuta),gain,pct(x.peso_pct,false)];
 })):empty('Nessun titolo in conto.'));view.append(pos);
 const waits=section('Ordini in attesa');waits.append(pendingOrders(p,l.valuta));view.append(waits,decision(p,l.valuta));
 const moves=section('Movimenti','Dal più recente. La liquidità indica i soldi rimasti dopo ogni movimento.'),items=records(p.movimenti),cols=['Data','Movimento','Quantità','Prezzo unitario','Controvalore','Costi','Liquidità dopo'];
 if(!items.length)moves.append(empty('Nessun movimento registrato.'));
 else{moves.append(gridTable('Ultimi movimenti',cols,movementRows(items.slice(0,5),l.valuta)));if(items.length>5){const more=stage('details');more.id='resto-movimenti';more.append(stage('summary','Altri '+(items.length-5)+' movimenti'),gridTable('Movimenti precedenti',cols,movementRows(items.slice(5),l.valuta)));moves.append(more)}}view.append(moves);
 const extra=section('I numeri del conto');extra.append(facts([['Operazioni',format(p.operazioni)],['Violazioni',format(p.violazioni)],['Giri con risposta',format(p.risposte)+' su '+format(p.giri)],['Calo massimo dal valore più alto',pct(p.max_drawdown_pct,false)],['Oscillazione dei rendimenti (volatilità)',pct(p.volatilita_pct,false)],['Mesi battuti',format(p.mesi_battuti)+' su '+format(p.mesi_totali)],['Rendimento prima dei costi',pct(p.rendimento_lordo_pct)],['Rendimento netto',pct(p.rendimento_pct)]]));
 const costs=p.costi;if(costs){extra.append(stage('h3','I costi nel dettaglio'),facts([['Commissioni',money(costs.commissioni,l.valuta)],['Differenza tra prezzo di acquisto e vendita',money(costs.spread,l.valuta)],['Cambio valuta',money(costs.cambio,l.valuta)],['Imposte',money(costs.imposte,l.valuta)]]))}view.append(extra);
}