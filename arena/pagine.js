// Le pagine «Oggi», «Mesi» e «Regole». Disegno «Stadio di notte» di Gemini; testi e dati della gara di Claude.
import {records,list,str,date,format,num,money,pct,nice,perSoldi,allaPartenza,quale,articolo,quandoGiro} from './dati.js';
import {h,link,button,panel,pageTitle,empty,swatch,who,change,vsPill,statusTags,costante,sparkline,facts,details,shortHash,shortSymbol,actionTag,trustMeter,signOf,accountHref,idOf,titolo,icona} from './ui.js';
import {renderChart} from './grafico.js';
import {pendingOrders} from './scheda.js';
import {marketToday} from './mercato.js';
import {forecastTeaser} from './previsioni.js';
import {invitoTu,rigaConto} from './tu.js';
import {giaInGara} from './giri.js';
import {settimana,oggiRoma} from './appuntamenti.js';
import {cambiamenti} from './promesse.js';
import {racconto} from './racconto.js';
import {alBar,serataFresca} from './bar/riquadro.js';
import {racePanel} from './corsa/riquadro.js';
import {rigaTifo,coccarda} from './tifo.js';
import {giornaleInMesi,giornaleInOggi} from './edicola.js';

export {idOf};
const refName=l=>str(l.benchmark?.nome,'l’indice');
const shareIcon=()=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML='<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';return s};

export function roleLabel(p,l){
 if(p._index)return refName(l)+' · il traguardo da battere';
 if(p.tipo==='casuale')return perSoldi(l)?'Compra e vende a caso: è fuori gara':'Compra e vende a caso';
 if(p.tipo==='squadra')return 'La media dei conti delle AI';
 const m=str(p._role,str(p.modello,'')),chi={grok:'xAI',claude:'Anthropic',gpt:'OpenAI',gemini:'Google'}[String(p.id||'').toLowerCase()];
 // «Grok» sotto «Grok» non dice niente: meglio dire chi l'ha fatta
 if(!m||m==='-'||m.toLowerCase()===String(p._label||'').toLowerCase())return chi?'Intelligenza artificiale di '+chi:'Intelligenza artificiale';
 return m;
}
/** «deciso al giro delle 13:00» oppure, se il giro era di un altro giorno, «deciso il 15 dic alle 18:15». */
function giroLabel(id,day){
 const m=/^(\d{4}-\d{2}-\d{2})-(\d{2})(\d{2})$/.exec(str(id,''));if(!m)return '';
 const ora=Number(m[2])+':'+m[3];return m[1]===day?'deciso al giro delle '+ora:'deciso '+articolo('il',date(m[1],'short'))+' alle '+ora;
}

/** Quanto manca al prossimo giro, in parole. */
export function countdown(iso,now=Date.now()){
 const t=Date.parse(iso||'');if(!Number.isFinite(t))return null;
 const min=Math.round((t-now)/6e4);if(min<=-90)return null;if(min<=5)return 'adesso';
 if(min<60)return 'tra '+min+' minuti';const ore=Math.round(min/60);if(ore<24)return 'tra '+ore+(ore===1?' ora':' ore');
 const g=Math.round(ore/24);return 'tra '+g+(g===1?' giorno':' giorni');
}

/** «Prossimo giro: lunedì 4 gennaio alle 10:30», oppure «oggi alle 13:00». Niente se quell'ora è passata da un pezzo: i dati sono fermi, e lo dice il bollino in alto. */
function prossimoGiro(data){
 const fra=countdown(data.prossimo_giro_t),testo=str(data.prossimo_giro,'');if(!fra||!testo)return null;
 const giorno=data.prossimo_giro_t.slice(0,10),oggi=oggiRoma(),domani=oggiRoma(Date.parse(oggi+'T12:00:00Z')+864e5),breve=giorno===oggi?'oggi':giorno===domani?'domani':'';
 return h('p','beat-giro',icona('orologio'),h('span',null,'Prossimo giro: ',h('b',null,fra==='adesso'?fra:breve?testo.replace(/^.* alle /,breve+' alle '):testo.charAt(0).toLowerCase()+testo.slice(1))));
}
function hero(l,players,data){
 const rivals=players.filter(p=>!p._index),beaters=rivals.filter(p=>num(p._gap)>.005);
 const waiting=l.fase==='attesa'||(!l.fase&&data.in_attesa);
 const card=h('section','beat-card'+(beaters.length||waiting?'':' none-beating'),h('p','section-kicker',h('span','kicker-dot'),h('span',null,'Chi batte il mercato?')));
 const title=h('h1','beat-headline',str(l.riassunto?.frase,waiting?'La gara deve ancora iniziare.':beaters.length?'Davanti a '+refName(l)+': '+beaters.map(p=>p._label).join(', ')+'.':'Per ora nessuno batte '+refName(l)+'.').replace(/'/g,'’'));title.tabIndex=-1;card.append(title);
 if(beaters.length){
  const chips=h('div','beat-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','Davanti all’indice');
  for(const p of beaters){const quanto=format(p._gap,2,false,2),c=link(accountHref(p),'winner-chip',swatch(p,'chip-swatch'),h('span',null,p._label),h('span','chip-delta','+'+quanto,h('span','chip-punti',' punti')),costante(p)?costBadge():null);c.setAttribute('aria-label',p._label+': '+quanto+' punti davanti all’indice. Apri il conto.');chips.append(c)}
  card.append(chips);
 }
 const mia=rigaTifo(l,players),giro=prossimoGiro(data);if(mia)card.append(mia);
 card.append(h('p','beat-note','L’indice è '+(/^VWCE/.test(l.benchmark?.simbolo)?'un fondo con le azioni di tutto il mondo':refName(l))+'. '+(rivals.some(p=>p.tipo==='casuale')?'La Scimmia compra a caso. Servono':'Serve')+' da confronto: «davanti all’indice» vuol dire fare meglio di lui.'));
 if(giro)card.append(giro);
 return card;
}

// ---- «Chi fa più soldi»: la corsa. Disegno di GPT, scelto fra quelli di GPT, Gemini e Grok (30/12/2026); dati e adattamento di Claude.
const POSTI=['','1ª','2ª','3ª','4ª','5ª','6ª'],SCALE_EURO=[1,2,5,10,20,50,100,200,300,400,500,750,1000,1500,2000,3000,4000,5000,7500,10000,20000,50000];
/** «10.240 €» senza i centesimi, tranne quando servono per vedere una differenza. */
const euro=(v,ccy,cent=false)=>{const n=num(v);return n===null?'—':cent||Math.abs(n)<10&&n!==0?money(n,ccy):format(Math.round(n),0)+' '+(ccy==='EUR'?'€':ccy)};
const nomeCorsa=p=>{const e=h('span','cs-name',p._label);e.style.setProperty('--c',p._line);return e};
const giornoFine=iso=>{const t=date(iso,'long').split(' ');return [t[0].toLowerCase(),t[1]]};
/** Il riquadro in testa alla pagina: chi è prima, quanto distano le altre, la tappa del mese. */
function corsa(l,players,data){
 const ccy=l.valuta,cap=num(l.capitale)||0,via=allaPartenza(l),val=p=>via?cap:num(p.valore)??cap,ai=players.filter(p=>p.tipo==='ai').sort((a,b)=>val(b)-val(a)),fuori=players.filter(p=>p.tipo==='casuale');
 const box=h('section','panel cs-panel'),t=titolo('Chi fa più soldi?','moneta','h1');t.tabIndex=-1;
 box.append(h('div','panel-header',h('div','panel-head-text',t,h('p','panel-sub','Si parte con ',h('b','cs-n',euro(cap,ccy)),' finti a testa. Vince chi ha più soldi: l’indice non conta.'))));
 if(!ai.length){box.append(h('p','note','Si parte con il prossimo giro: '+str(data.prossimo_giro,'fra poco').toLowerCase()+'.'));return box}
 const top=val(ai[0]),prime=ai.filter(p=>top-val(p)<.005),pari=prime.length===ai.length,ultima=top-val(ai.at(-1)),cent=ultima<30;
 const race=h('div','cs-race'+(pari?' cs-start':'')),guadagno=top-cap;
 race.append(h('div','cs-hero',pari?h('strong','cs-equal','Tutte alla pari'):h('div','cs-lead',h('span','cs-place','1ª'),h('strong','cs-leader',prime.map((p,i)=>[i?' e ':null,nomeCorsa(p)]))),
  h('strong','cs-total',euro(top,ccy,cent&&!pari)),h('p','cs-change',pari&&Math.abs(guadagno)<.005?'A testa, sulla linea di partenza.':[change(guadagno,ccy,'cs-n chg'),' dalla partenza'])));
 const dietro=ai.filter(p=>!prime.includes(p)||pari);
 if(dietro.length){
  const scala=SCALE_EURO.find(x=>x>=ultima*1.15)||ultima*1.15||1;
  race.append(h('h2','cs-heading',pari?'Distacco dalla prima':'Distacco da chi è in testa'));
  for(const p of dietro){
   const d=top-val(p),riga=link(accountHref(p),'cs-row',h('span','cs-pair',h('span','cs-runner',pari?null:h('span','cs-rank',POSTI[1+ai.filter(x=>val(x)>val(p)+.004).length]||''),nomeCorsa(p)),h('strong','cs-money',euro(val(p),ccy,cent&&!pari))),
    h('span','cs-track',h('span','cs-line'),h('span','cs-gap',pari?'0 €':'−'+euro(d,ccy,cent))));
   riga.style.setProperty('--c',p._line);riga.style.setProperty('--at',(pari?0:Math.max(4,100-d/scala*100)).toFixed(2)+'%');const posto=riga.querySelector('.cs-rank')?.textContent;riga.setAttribute('aria-label',(posto?posto+', ':'')+p._label+': '+money(val(p),ccy)+(pari?', alla pari':', a '+money(d,ccy)+' dalla prima')+'. Apri il conto.');race.append(riga);
  }
 }
 for(const p of fuori){const riga=link(accountHref(p),'cs-out',h('span','cs-pair',nomeCorsa(p),h('strong','cs-money',euro(val(p),ccy,cent&&!pari))),h('span','cs-note',!pari&&!records(p.movimenti).length?'Gioca a caso, fuori gara. Compra alla prossima apertura di borsa.':val(p)>top+.004&&!pari?'Gioca a caso, fuori gara. Per ora ha più soldi di tutte: non è bravura, è fortuna.':'Gioca a caso, fuori gara.'));riga.setAttribute('aria-label',p._label+': '+money(val(p),ccy)+'. '+riga.querySelector('.cs-note').textContent+' Apri il conto.');race.append(riga)}
 // la tappa in corso; dopo l'ultima chiusura del mese, chi l'ha vinta e quando comincia la prossima
 const tappe=records(l.tappe),tappa=tappe.find(x=>x.in_corso)||tappe.at(-1);
 if(tappa){const [g,n]=giornoFine(tappa.fine),vince=(via?[]:list(tappa.vince)).map(id=>ai.find(p=>p.id===id)).filter(Boolean),mese=date(tappa.mese,'month').split(' ')[0].toLowerCase(),nomi=vince.flatMap((p,i)=>[i?' e ':null,nomeCorsa(p)]),finita=!tappa.in_corso;
  race.append(h('div','cs-stage',h('div',null,h('h2','cs-month','Tappa di '+mese),
   finita?h('p','cs-date','È finita '+g+' ',h('b','cs-n',n),tappa.dopo?'. La prossima comincia '+date(tappa.dopo.dal,'long').toLowerCase()+'.':'.'):h('p','cs-date','Finisce '+g+' ',h('b','cs-n',n),': la vince chi guadagna di più nel mese.'),
   h('p','cs-front',finita?(vince.length?[vince.length>1?'L’hanno vinta alla pari ':'L’ha vinta ',...nomi]:'Tutte alla pari: non l’ha vinta nessuna.'):vince.length?['In testa ',...nomi]:'Nessuna è ancora in vantaggio.'))))}
 box.append(race);const mia=rigaTifo(l,players);if(mia)box.append(mia);
 const stato=l.fase==='partenza'?str(l.riassunto?.frase,''):l.provvisorio?'Borsa aperta: valori provvisori delle '+str(l.provvisorio.alle,'')+'.':'';if(stato)box.append(h('p','note',stato));
 return box;
}

function tower(l,players,data,ctx){
 const share=button(null,'share-btn',()=>ctx.share(l,players));share.append(shareIcon(),h('span',null,'Manda'));share.setAttribute('aria-label','Manda la classifica come immagine');
 const box=panel('Classifica','Dal conto più ricco al meno ricco'+(perSoldi(l)&&players.some(p=>p.tipo==='casuale')?'; in fondo la Scimmia, che è fuori gara':'')+'. Tocca un nome per vedere che cosa ha comprato e perché, e per fare il tifo.',share);
 const tower=h('div','timing-tower');
 for(const p of players){
  const row=link(accountHref(p),'tower-row'+(p._index?' is-benchmark':'')+(p.tipo==='squadra'||p.tipo==='casuale'?' is-reference':''));row.style.setProperty('--player-color',p._index?'#cbd5e1':p._line);
  const badge=h('span','pos-badge '+(p._via||!p._posto?'pos-ref':p._posto<=3?'pos-'+p._posto:''),p._index?'IND':p._via?'=':p._posto?String(p._posto):'–');
  const ref=p.tipo==='squadra'||p.tipo==='casuale';
  const name=h('span','player-name-box',h('span','player-name-line',h('span','player-name',p._index?'Indice':p._label),coccarda(p),ref?h('span','ref-tag','confronto'):null,costante(p)?costBadge():null),h('span','player-role',roleLabel(p,l)));
  const money_=h('span','tower-numbers',h('span','tower-value',money(p.valore,l.valuta)),h('span','tower-return '+signOf(p.rendimento_pct),pct(p.rendimento_pct)),change(num(p.valore)!==null&&num(l.capitale)!==null?num(p.valore)-num(l.capitale):null,l.valuta,'tower-cash'));
  const meta=h('div','tower-left-meta'),day=p.analisi?.oggi;
  if(day&&num(day.pct)!==null)meta.append(h('span','day-pill '+signOf(day.pct),quale(day.data)+' '+pct(day.pct)));
  if(!p._index&&!p._via){
   const tot=num(p.mesi_totali)||0,won=num(p.mesi_battuti)||0;
   if(tot>0){const dots=h('span','month-dots');for(let i=0;i<Math.min(tot,12);i++)dots.append(h('span','month-dot'+(i<won?' is-won':'')));meta.append(h('span','meta-stat','Mesi ',h('strong',null,won+'/'+tot),dots))}
   meta.append(h('span','meta-stat ops-stat',h('strong',null,format(p.operazioni,0)),num(p.operazioni)===1?' operazione':' operazioni'));
  }
  if(!p._index&&!p._via)meta.append(statusTags(p,data.giro));
  const curva=Array.isArray(p.curva)&&p.curva.length>1; // senza curva e senza etichette (i primi giorni) la freccia sta accanto alla pillola
  const sola=!curva&&!meta.querySelector('.day-pill,.meta-stat:not(.ops-stat),.tag');
  row.setAttribute('aria-label',(p._index?'Indice':(p._via?'Alla pari, ':p._posto?'Posizione '+p._posto+', ':'Fuori gara, ')+p._label)+': '+money(p.valore,l.valuta)+', '+pct(p.rendimento_pct)+'. Apri il conto.');
  row.append(h('span','tower-color-bar'),h('div','tower-top',h('div','tower-identity',badge,name),money_),h('div','tower-bottom'+(sola?' is-solo':''),vsPill(p),meta,h('div','tower-right-meta',curva?sparkline(p,num(l.capitale)):null,h('span','row-chevron','›'))));
  tower.append(row);
 }
 if(!players.length)tower.append(empty('Nessun conto disponibile.'));
 box.append(tower);
 const mio=rigaConto(data,l);if(mio)box.append(mio);     // fuori gara, sotto la classifica
 for(const p of list(l.non_iscritte)){const n=typeof p==='string'?p:str(p?.nome,p?.id);box.append(h('p','note',n+' · non ancora in gara'))}
 const notes=Array.isArray(l.avvisi)?l.avvisi.filter(a=>str(a,'')):num(l.ordini_in_coda)>0?['Ordini dell’ultimo giro in coda: partono '+str(l.prossima_esecuzione,'alla prossima apertura di borsa')+'.']:[];
 for(const a of notes)box.append(h('p','note',a));
 return box;
}

function movesPanel(l,players,data){
 const items=[];
 if(records(l.mosse).length)for(const m of records(l.mosse)){const p=players.find(x=>x.id===m.giocatore);if(p)items.push({p,m})}      // le ultime di tutti, già scelte dal programma
 else for(const p of players){if(p._index)continue;for(const m of records(p.movimenti))if(m.tipo==='compra'||m.tipo==='vendi')items.push({p,m})}
 const rank={ai:0,squadra:1,casuale:2};
 items.sort((a,b)=>(num(b.m.t)??0)-(num(a.m.t)??0)||(rank[a.p.tipo]??3)-(rank[b.p.tipo]??3)||str(b.m.giro,'').localeCompare(str(a.m.giro,'')));
 const notes=records(l.novita).filter(n=>!n.giocatore&&str(n.testo,''));
 const box=panel('Ultime mosse','Gli acquisti e le vendite, dal più recente, con il motivo scritto dall’AI.');
 for(const n of notes)box.append(h('p','note is-warn',date(n.data,'short')+' · '+n.testo));
 if(!items.length){box.append(empty('Le mosse compariranno dopo le prime operazioni.'));return box}
 const ul=h('ul','moves');
 const show=limit=>{ul.replaceChildren(...items.slice(0,limit).map(({p,m})=>{
  const li=h('li','move',h('div','move-top',who(p),actionTag(m.tipo),h('b','move-what',nice(m.simbolo,data,m.nome)),h('span','move-amount num',money(m.controvalore,m.valuta||l.valuta))),
   h('div','move-meta',h('span','num',format(m.quantita,3)+' × '+shortSymbol(m.simbolo)+(m.provvisorio?' a circa ':' a ')+money(m.prezzo,m.valuta||l.valuta)),h('span',null,(m.provvisorio?'si esegue alla chiusura '+articolo('del',date(m.data,'short')):'eseguito '+articolo('il',date(m.data,'short')))+(giroLabel(m.giro,m.data)?' · '+giroLabel(m.giro,m.data):''))));
  if(str(m.motivo,''))li.append(h('p','move-why',m.motivo));
  return li;
 }))};
 show(8);box.append(ul);
 if(items.length>8){const more=button('Mostra altre mosse','show-more-btn',()=>{show(30);more.remove()});box.append(more)}
 return box;
}

/** «Colpi migliori e cantonate»: i titoli che hanno fatto guadagnare e perdere di più, fra tutte le AI. */
function costBadge(){const b=h('span','badge-costante','★ Costante');b.title='Dopo almeno 3 mesi di gara, ha battuto l’indice in almeno 6 mesi su 10';return b}

function hitsPanel(l,players,data){
 const all=[];for(const p of players)if(p.tipo==='ai')for(const c of records(p.analisi?.contributi))all.push({p,c});
 if(all.length<2)return null;
 all.sort((a,b)=>num(b.c.euro)-num(a.c.euro));
 const good=all.filter(x=>num(x.c.euro)>0).slice(0,3),bad=all.filter(x=>num(x.c.euro)<0).slice(-3).reverse();
 if(!good.length&&!bad.length)return null;
 const box=panel('Colpi migliori e cantonate','I titoli che hanno fatto guadagnare e perdere di più alle AI dall’inizio della gara (in conto, venduti e dividendi).');
 const row=({p,c})=>h('li','hit',h('span','hit-name',h('b',null,nice(c.simbolo,data,c.nome)),h('small',null,swatch(p),' '+p._label+' · '+shortSymbol(c.simbolo)+(c.in_conto===false?' · venduto':' · in conto'))),change(c.euro,l.valuta));
 box.append(h('div','movers',good.length?h('div',null,h('h3',null,'I colpi migliori'),h('ul','hit-list',good.map(row))):null,bad.length?h('div',null,h('h3',null,'Le cantonate'),h('ul','hit-list',bad.map(row))):null));
 return box;
}

/** «Le mosse sono servite?»: ogni conto contro sé stesso fermo con i titoli del primo giorno. Idea di Gemini (revisione del 17/12). */
function movesWorthPanel(l,players){
 const rows=players.filter(p=>!p._index&&p.analisi?.fermo&&num(p.analisi.fermo.operazioni_dopo)>0)
  .map(p=>({p,f:p.analisi.fermo})).sort((a,b)=>num(b.f.differenza)-num(a.f.differenza));
 if(rows.length<2)return null;
 const box=panel('Le mosse sono servite?','Quanto ha reso comprare e vendere dopo il primo giorno. Sopra zero è servito. Sotto zero era meglio stare fermi.');
 const max=Math.max(...rows.map(x=>Math.abs(num(x.f.differenza))),1);
 box.append(h('ul','hit-list',rows.map(({p,f})=>{
  const d=num(f.differenza),bar=h('span','worth-bar '+(d>=0?'is-pos':'is-neg'));bar.style.width=Math.max(2,Math.abs(d)/max*100)+'%';
  return h('li','hit worth',h('span','hit-name',h('b',null,swatch(p),' '+p._label+(p.tipo==='ai'?'':' (confronto)')),h('small',null,format(f.operazioni_dopo,0)+(num(f.operazioni_dopo)===1?' mossa':' mosse')+' dopo '+articolo('il',date(f.dal,'short'))),h('span','worth-track',bar)),change(d,l.valuta));
 })));
 return box;
}

function mindsPanel(l,players){
 const ais=players.filter(p=>p.tipo==='ai');
 if(!ais.length)return null;
 const soldi=perSoldi(l),box=panel('La testa delle AI',soldi?'Quanto è sicura ognuna di guadagnare più delle altre nelle prossime cinque giornate di borsa, e che cosa si è scritta per il giro dopo.':'Quanto si fida di sé ognuna, '+(ais.some(p=>num(p.ultima_decisione?.probabilita)!==null)?'da 0 a 100':'da 1 a 5')+', e quanti dei suoi titoli vanno meglio dell’indice.');
 const grid=h('div','minds');
 for(const p of ais){
  const d=p.ultima_decisione||{},b=p.consapevolezza?.bilancio,card=link(accountHref(p),'mind');
  card.append(h('div','mind-head',who(p),trustMeter(d.fiducia,d.probabilita)));
  if(b&&num(b.totali)>0){
   const tot=num(b.totali),bar=h('div','bets-bar');bar.setAttribute('aria-hidden','true');
   for(const [k,cls] of [['vinte','won'],['pari','even'],['perse','lost']]){const n=num(b[k])||0;if(n){const s=h('span',cls);s.style.flex=String(n);bar.append(s)}}
   card.append(bar,h('p','mind-bets',format(b.vinte,0)+(b.vinte===1?' vinta':' vinte')+' · '+format(b.perse,0)+(b.perse===1?' persa':' perse')+(num(b.pari)?' · '+format(b.pari,0)+' pari':'')+' su '+format(tot,0)+' · ',change(b.vantaggio,l.valuta),' sull’indice'));
  }else if(soldi)card.append(h('p','mind-bets',vsPill(p)));
  else card.append(h('p','mind-bets','Ancora nessuna scommessa contro l’indice.'));
  const state=d.ferma?'Ferma in questo giro':records(d.ordini).length?records(d.ordini).length+(records(d.ordini).length===1?' ordine nell’ultimo giro':' ordini nell’ultimo giro'):str(d.esito,'');
  if(state)card.append(h('p','mind-state',state));
  if(str(d.diario,''))card.append(h('blockquote','mind-quote',h('span',null,'«'+d.diario+'»')));
  grid.append(card);
 }
 box.append(grid);return box;
}

function radarPanel(players,data){
 const radar=records(data.giro?.radar);if(!radar.length)return null;
 const quando=quandoGiro(data.giro.id),box=panel('Il radar delle AI','Che cosa hanno visto sui mercati nell’ultimo giro, con parole loro.'+(quando?' Scritto '+quando+'.':'')),grid=h('div','radar');
 for(const r of radar){const p=players.find(x=>x.id===r.giocatore);const t=h('p','radar-text clamp',str(r.testo));
  const card=h('article','radar-card',h('h3',null,p?who(p):str(r.nome,r.giocatore)),t);
  const more=button('Leggi tutto','link-btn',()=>{const open=t.classList.toggle('clamp');more.textContent=open?'Leggi tutto':'Riduci'});card.append(more);grid.append(card)}
 box.append(grid);return box;
}

/** La striscia dei giri: un quadretto per giro, pieno se l'AI ha mandato ordini. */
function playPanel(l,players,data){
 const giri=records(data.giri).filter(g=>giaInGara(g,l));if(!giri.length)return null;
 const ais=players.filter(p=>p.tipo==='ai');if(!ais.length)return null;
 const tagliati=!l.giochi&&(num(data.calendario?.giri)||0)>records(data.giri).length&&giri.length===records(data.giri).length;      // dati di prima dell'archivio per mese: solo gli ultimi giri della gara
 const box=panel('Quanto giocano','A ogni giro ogni AI viene chiamata e decide se giocare o passare: anche giocare poco è una scelta. '+(l.giochi?'I numeri contano tutta la gara, i quadretti sono gli ultimi '+giri.length+' giri, dal più vecchio al più recente.':'Un quadretto per giro, dal più vecchio al più recente'+(tagliati?', per gli ultimi '+giri.length+' giri.':'.')));
 const legend=h('p','strip-legend',...[['ordini','ordini'],['ferma','ferma'],['assente','assente'],['fuori','non chiamata']].map(([c,x])=>h('span','strip-key',h('span','sq is-'+c),x)));
 box.append(legend);
 for(const p of ais){
  const strip=h('div','strip');strip.setAttribute('role','img');
  let fatti=0,chiamata=0,assente=0;
  for(const g of giri){
   const x=records(g.giocatori).find(y=>y.giocatore===p.id),n=x?num(x.ordini?.[l.id])||0:0,esito=!x?'fuori':x.esito==='ordini'&&!n?'ferma':x.esito;
   if(x){chiamata++;if(esito==='ordini')fatti++;if(esito==='assente')assente++}
   const sq=h('span','sq is-'+esito);sq.title=date(g.data,'short')+(g.orario?' '+g.orario:'')+': '+({ordini:n+(n===1?' ordine':' ordini'),ferma:'ferma',assente:'assente',violazione:'violazione',fuori:'non chiamata'}[esito]||esito);strip.append(sq);
  }
  if(list(l.giochi?.[p.id]).length===3)[fatti,chiamata,assente]=l.giochi[p.id];
  strip.setAttribute('aria-label',p._label+': ordini in '+fatti+' giri su '+chiamata);
  const testo=(tagliati?'Negli ultimi '+chiamata+' giri a cui è stata chiamata':'Chiamata a '+chiamata+(chiamata===1?' giro':' giri'))+': ordini in '+fatti+(assente?', assente in '+assente:'')+', ferma negli altri.';
  box.append(h('div','strip-row',h('div','strip-head',who(p),h('b','strip-count',fatti+' su '+chiamata)),strip,h('p','strip-text',testo)));
 }
 return box;
}

/** La pagina «Oggi»: prima chi vince, poi che cosa è successo, poi la classifica; quello che si guarda con calma viene dopo. */
export function today(view,l,players,data,ctx){
 const waiting=l.fase==='attesa'||(!l.fase&&data.in_attesa),starting=l.fase==='partenza',soldi=perSoldi(l);
 // la barra «vai a» sta in cima: i suoi tasti si aggiungono alla fine, quando si sa che cosa c'è nella pagina
 const jumps=h('nav','jump-bar');jumps.setAttribute('aria-label','Vai a una parte della pagina');view.append(jumps,soldi?corsa(l,players,data):hero(l,players,data));
 // il giornale appena uscito: se c'è il racconto del mese sta lì dentro, altrimenti è una fascia dopo la classifica
 const uscito=giornaleInOggi(data),breve=racconto(data,ctx,uscito);if(breve)view.append(breve);
 if(waiting){
  const box=panel('Come si parte');const ol=h('ol','steps');for(const s of ['Ogni concorrente riceve un conto con soldi finti.','A ogni giro sceglie quali titoli comprare o vendere, oppure resta ferma.',soldi?'Vince chi ha più soldi. Ogni mese è una tappa: la vince chi in quel mese ha guadagnato di più.':'Ogni mese si confronta il guadagno con quello dell’indice.'])ol.append(h('li',null,s));
  box.append(ol);if(!soldi)box.append(link('?prova=esempio','primary','Guarda un esempio'));jumps.remove();view.append(box);return;
 }
 // «Al bar» è una cosa della sera: finché è fresca sta prima della classifica, dal primo giro del giorno dopo scende sotto
 const bar=alBar(data,players,ctx),fresca=bar&&serataFresca(data);if(fresca)view.append(bar);
 const board=h('div','arena-board'),host=h('div','chart-host'),side=h('div','stack'),race=racePanel(l,players,data);view.append(board);board.append(tower(l,players,data,ctx));if(bar&&!fresca)board.append(bar);board.append(side);
 for(const x of [invitoTu(data,players),uscito?.parentNode?null:uscito,forecastTeaser(data,players),race])if(x)side.append(x);
 if(starting){
  const box=panel('Ordini inseriti',(l.esecuzione_passata?'Partiti ':'Partono ')+str(l.prossima_esecuzione,'alla prossima apertura di borsa')+', al prezzo ufficiale. Titoli e andamento compaiono qui al primo aggiornamento.');
  for(const p of players){if(p._index)continue;const coda=records(p.ordini_in_attesa),decisi=records(p.ultima_decisione?.ordini).filter(o=>o.provvisorio||o.esito==='in attesa'),items=decisi.length>=coda.length?decisi:coda,ferma=!items.length&&p.ultima_decisione?.ferma;
   if(!items.length&&records(p.movimenti).length)continue; // ha già comprato: lo dicono le ultime mosse
   box.append(details('attesa-'+p._key,p._label+' · '+(ferma?'resta ferma':items.length===1?'1 ordine':items.length+' ordini'),ferma?h('p','story',str(p.ultima_decisione.commento,soldi?'Nessuna mossa la convinceva.':'Nessuna mossa le sembrava migliore dell’indice.')):pendingOrders({ordini_in_attesa:items},l.valuta,data)))}
  if(box.querySelector('details'))side.append(box);
 }else{const box=panel('Andamento dei conti','Guadagno in percentuale dalla partenza.');box.classList.add('chart-panel');box.append(host);side.append(box);renderChart(host,l,players,{memory:'oggi:'+l.id})}
 if(!side.children.length)side.remove();
 const mkt=marketToday(l,data);if(mkt)view.append(mkt);
 const sett=settimana(data);if(sett)view.append(sett);
 view.append(movesPanel(l,players,data));
 const hits=hitsPanel(l,players,data);if(hits)view.append(hits);
 const worth=movesWorthPanel(l,players);if(worth)view.append(worth);
 const duo=h('div','duo');for(const x of [mindsPanel(l,players),radarPanel(players,data)])if(x)duo.append(x);if(duo.children.length)view.append(duo);
 const play=playPanel(l,players,data);if(play)view.append(play);
 // la barra «vai a»: un tasto per ogni parte lunga della pagina (scorre senza cambiare pagina)
 const parts=[['Al bar','#al-bar'],['Classifica','.timing-tower'],['La corsa','.corsa-panel'],['Grafico','.chart-panel'],['La borsa','.market-stats'],['Questa settimana','.agenda'],['Ultime mosse','.moves'],['Le AI','.minds'],['Quanto giocano','.strip-row']];
 for(const [label,sel] of parts){const target=view.querySelector(sel)?.closest('.panel');if(!target)continue;
  jumps.append(button(label,'jump-btn',()=>{target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});target.querySelector('h2')?.setAttribute('tabindex','-1');target.querySelector('h2')?.focus({preventScroll:true})}))}
 if(!jumps.children.length)jumps.remove();
}

/** Il posto di «Bravura o fortuna?» (fortuna.js): resta vuoto e nascosto finché non arrivano il suo programma e i suoi dati, letti solo adesso. */
export function bravuraOFortuna(l,players,data,p=null){
 const posto=h('div','fort-posto');posto.hidden=true;
 import('./fortuna.js').then(m=>m.riempi(posto,l,players,data,p)).catch(()=>{});
 return posto;
}

/** Il posto di «Se rifacciamo la stessa domanda?» (gemello.js): come quello sopra, e compare solo se c'è almeno una prova vera. */
function stessaDomanda(l,players,data){
 const posto=h('div','fort-posto');posto.hidden=true;
 import('./gemello.js').then(m=>m.riempi(posto,l,players,data)).catch(()=>{});
 return posto;
}

/** Sotto il nome di un mese: «in corso», oppure «finito» se è l'ultimo e quello nuovo non è ancora cominciato. */
const statoMese=(m,righe)=>m.in_corso?h('small','hm-live','in corso'):m===righe[0]?h('small','hm-from','finito'):null;
/** «Le tappe» di «Chi fa più soldi»: quanto ha guadagnato ogni conto in ogni mese e chi ha vinto. */
function stages(view,l,players){
 view.append(pageTitle('Le tappe',str(l.nome),'Ogni mese è una tappa: la vince l’AI che in quel mese ha guadagnato di più. I conti non si azzerano mai.'));
 const rows=records(l.tappe).sort((a,b)=>str(b.mese).localeCompare(str(a.mese))),ai=players.filter(p=>p.tipo==='ai'),box=panel('Tappa per tappa','I numeri grandi sono i soldi guadagnati o persi nel mese; sotto, la percentuale. La stella è di chi ha vinto la tappa, o la sta vincendo.');
 if(!rows.length){box.append(empty('La prima tappa comincia con il primo giro.'));view.append(box);return}
 const t=h('table','heatmap-table'),tr=t.createTHead().insertRow(),body=t.createTBody();tr.append(h('th',null,'Conto'));
 for(const m of rows){const th=h('th',null,h('span','hm-month-label',date(m.mese,'month')),m.dal?h('small','hm-from',articolo('dal',date(m.dal,'short'))):null,statoMese(m,rows));th.scope='col';tr.append(th)}
 for(const p of players){const r=body.insertRow(),th=h('th',null,link(accountHref(p),'hm-name',who(p)));th.scope='row';r.append(th);
  for(const m of rows){const v=m.giocatori?.[p.id],n=num(v?.euro);if(n===null){r.append(h('td',null,'—'));continue}
   const vince=list(m.vince).includes(p.id),up=n>=0,a=(.14+Math.min(1,Math.abs(num(v.pct)||0)/8)*.4).toFixed(2),td=h('td',(up?'hm-cell-up':'hm-cell-down')+(vince?' is-win':''),h('span','hm-cell-val',(vince?'★ ':'')+(n>0?'+':'')+money(n,l.valuta)),h('span','hm-cell-diff',pct(v.pct)));
   td.style.background=up?`rgba(22,185,118,${a})`:`rgba(225,65,75,${a})`;r.append(td)}
 }
 box.append(h('div','heatmap-scroll',t));view.append(box);
 const chiuse=rows.filter(m=>!m.in_corso),sum=panel('Tappe vinte',chiuse.length?'Si conta solo a mese finito.':'La prima tappa si decide '+(rows[0]?.fine?date(rows[0].fine,'long').toLowerCase():'a fine mese')+': qui si vedrà chi l’ha vinta.'),grid=h('div','month-scores');
 for(const p of ai){const won=chiuse.filter(m=>list(m.vince).includes(p.id)).length,dots=h('span','month-dots');for(const m of [...chiuse].reverse().slice(-12))dots.append(h('span','month-dot'+(list(m.vince).includes(p.id)?' is-won':'')));
  grid.append(h('div','score',who(p),h('b','num',won+' su '+chiuse.length),dots,vsPill(p)))}
 sum.append(grid);view.append(sum);
}

export function months(view,l,players,data){
 const prima=giornaleInMesi(data);if(prima)view.append(prima);
 if(perSoldi(l)){stages(view,l,players);view.append(bravuraOFortuna(l,players,data),stessaDomanda(l,players,data));return}
 view.append(pageTitle('Mese per mese',str(l.nome),'Ogni mese si confronta il guadagno di ogni conto con quello dell’indice. Verde: sopra l’indice. Rosso: sotto.'));
 const rows=records(l.mensile).sort((a,b)=>str(b.mese).localeCompare(str(a.mese))),rivals=players.filter(p=>!p._index);
 const box=panel('Il tabellone dei mesi','I numeri grandi sono il guadagno del mese; sotto, quanti punti sopra o sotto l’indice.',h('span','heatmap-legend',h('span','hm-pill hm-pill-up','▲ Sopra'),h('span','hm-pill hm-pill-down','▼ Sotto')));
 if(!rows.length){box.append(empty('I risultati compaiono dopo le prime giornate di borsa.'));view.append(box);return}
 const t=h('table','heatmap-table'),tr=t.createTHead().insertRow();tr.append(h('th',null,'Conto'));
 for(const m of rows){const th=h('th',null,h('span','hm-month-label',date(m.mese,'month')),statoMese(m,rows));th.scope='col';tr.append(th)}
 const body=t.createTBody(),ref=body.insertRow();ref.className='hm-ref';ref.append(h('th',null,h('span','who',swatch({_index:true}),h('span',null,'Indice'))));
 for(const m of rows)ref.append(h('td','hm-bench-cell',pct(m.benchmark_pct)));
 for(const p of rivals){const r=body.insertRow(),th=h('th',null,link(accountHref(p),'hm-name',who(p)));th.scope='row';r.append(th);
  for(const m of rows){const v=num(m.giocatori?.[p.id]),b=num(m.benchmark_pct);if(v===null||b===null){r.append(h('td',null,'—'));continue}
   const diff=num(m.punti?.[p.id])??v-b,up=diff>=-.005,a=(.14+Math.min(1,Math.abs(diff)/6)*.4).toFixed(2),td=h('td',up?'hm-cell-up':'hm-cell-down',h('span','hm-cell-val',pct(v)),h('span','hm-cell-diff',Math.abs(diff)<.005?'pari':(up?'▲ ':'▼ ')+format(Math.abs(diff),2,false,2)+' punti'));
   td.style.background=up?`rgba(22,185,118,${a})`:`rgba(225,65,75,${a})`;r.append(td)}
 }
 box.append(h('div','heatmap-scroll',t));view.append(box);
 const sum=panel('Mesi battuti','Si conta solo a mese finito. «Costante» è chi, dopo almeno 3 mesi di gara, batte l’indice in almeno 6 mesi su 10.'),grid=h('div','month-scores');
 if(!rivals.some(p=>num(p.mesi_totali)))sum.append(h('p','note',date(rows.at(-1).mese,'month').split(' ')[0]+' è il primo mese: il risultato si conta quando finisce.'));
 else for(const p of rivals){const tot=num(p.mesi_totali)||0,won=num(p.mesi_battuti)||0,dots=h('span','month-dots');for(let i=0;i<Math.max(1,Math.min(tot,12));i++)dots.append(h('span','month-dot'+(i<won?' is-won':'')));
  grid.append(h('div','score',who(p),h('b','num',won+' su '+tot),dots,costante(p)?costBadge():h('small',null,tot?'':'primo mese in corso')))}
 if(grid.children.length)sum.append(grid);view.append(sum,bravuraOFortuna(l,players,data),stessaDomanda(l,players,data));
}

/** Le regole in tre frasi, per chi non ha voglia di leggerle tutte. */
function inBreve(l,d){
 const volte=new Set(records(d.giri).map(g=>g.orario).filter(Boolean)).size,parole=['','','due','tre','quattro','cinque','sei'];
 return 'ogni AI ha '+euro(l.capitale,l.valuta)+' finti e i prezzi sono veri. '+(volte>1?'La chiamiamo fino a '+(parole[volte]||volte)+' volte al giorno: compra, vende o passa.':'A ogni giro compra, vende o passa.')+' '+
  (perSoldi(l)?'Vince chi ha più soldi, e ogni mese c’è una tappa.':'Ogni mese si guarda chi ha fatto meglio dell’indice.');
}
export function rules(view,l,d){
 view.append(pageTitle('Regole e trasparenza',str(l.nome),'Le regole del conto e i documenti per controllare ogni giro, anche da soli.'),h('p','note',h('b',null,'In breve: '),inBreve(l,d)));
 if(str(d.avviso,''))view.append(h('p','note is-warn',d.avviso));
 const grid=h('div','duo');view.append(grid);
 for(const [title,items,intro] of [['Regole della sfida',list(l.regole),l.sottotitolo],['Come funziona la gara',list(d.trasparenza?.punti),d.trasparenza?.regista]]){
  const box=panel(title);if(intro)box.append(h('p','story',intro));const ol=h('ol','steps');for(const s of items)if(typeof s==='string')ol.append(h('li',null,s));box.append(ol.children.length?ol:empty('Nessun dettaglio disponibile.'));grid.append(box);
 }
 const diario=cambiamenti(d);if(diario)view.append(diario);
 const audit=panel('Controlla tu stesso','L’impronta è un codice che cambia anche se nel documento si modifica una sola virgola.');
 const v=d.verifica||{},g=d.giro||{};
 audit.append(facts([['Impronta del registro',h('code',null,shortHash(v.registro_sha256))],['Righe del registro',format(v.righe,0)],['Ricalcolato il',date(v.ricalcolato_alle,'full')],['Numero del giro',format(g.numero,0)],['Chiusura del giro',date(g.chiuso_alle,'full')],['Impronta del foglio comune',h('code',null,shortHash(g.foglio_sha256))],['Impronta del regolamento',h('code',null,shortHash(v.regolamento_sha256))]]));
 audit.append(h('h3',null,'Buste dell’ultimo giro'));const envelopes=records(g.buste);if(!envelopes.length)audit.append(empty('Nessuna busta disponibile.'));
 envelopes.forEach((b,i)=>audit.append(details('busta-'+i,str(b.nome,str(b.giocatore))+' · sigillata '+articolo('il',date(b.sigillata_alle,'full')),facts([['Fonte',str(b.fonte)],['Modello',str(b.modello)],['Impronta',h('code','wrap',str(b.sha256))]]))));
 const files=h('div','file-links');audit.append(h('h3',null,'Documenti della gara'),files);view.append(audit);
 return files;
}
