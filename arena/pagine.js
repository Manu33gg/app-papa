import {stage,records,list,str,date,format,num,money,pct,dot,dash,tone,consistent} from './dati.js';
import {section,empty,change,cashGain,titlePage,facts,chip,badgeList} from './ui.js';
import {pendingOrders,trustDots} from './scheda.js';
import {drawStadium} from './stadio.js';
import {renderChart} from './chart.js';

export function idOf(p){return str(p.id,p._key)}
const refName=l=>str(l.benchmark?.nome,'Indice di riferimento');
function ranking(l,players,data){
 const el=section('Classifica dei conti','Tocca un conto per vedere titoli, ordini e decisioni.');
 const header=stage('div',null,'raceRow raceHead');
 for(const s of ['N°','Conto','Valore e guadagno','Rispetto all’indice'])header.append(stage('span',s));el.append(header);
 let count=0,last=null,rank=0;
 for(const p of players){
  if(!p._index){count++;if(last!==num(p.valore)||rank===0)rank=count;last=num(p.valore)}
  const a=stage('a',null,'raceRow racer'+(p._index?' ref':''));a.href='#conto/'+encodeURIComponent(idOf(p));
  const name=stage('span',null,'identity'),who=stage('strong');who.append(dot(p),p._label);name.append(who);
  if(p._index)name.append(stage('small','Il traguardo da battere'));name.append(badgeList(p,data.giro));
  const value=stage('span',null,'value');value.append(stage('b',money(p.valore,l.valuta)));
  const gain=stage('span',null,'gain');gain.append(change(cashGain(p,l),l.valuta),' · ',change(p.rendimento_pct,'%'));value.append(gain);
  const gap=stage('span',null,'gap');gap.append(p._index?chip('Indice'):change(p._gap,'pt'));
  if(!p._index)gap.append(stage('small','sull’indice'));
  a.append(stage('span',p._index?'—':num(p.valore)===null?'—':String(rank).padStart(2,'0'),'place'),name,value,gap);el.append(a);
 }
 if(!players.length)el.append(empty('Nessun conto disponibile.'));
 addUnregistered(el,l);return el;
}
function addUnregistered(box,l){
 for(const p of list(l.non_iscritte)){const n=typeof p==='string'?p:str(p?.nome,p?.id);box.append(stage('p',n+' · Non ancora in gara','inactive'))}
}
export function today(view,l,players,data){
 const waiting=l.fase==='attesa'||(!l.fase&&data.in_attesa),starting=l.fase==='partenza';
 const hero=stage('section',null,'hero'),stadium=stage('canvas');stadium.id='stadium';stadium.setAttribute('aria-hidden','true');
 const phrase=str(l.riassunto?.frase,waiting?'La gara deve ancora iniziare.':'La gara di oggi');
 hero.append(stadium,titlePage(phrase,'Oggi  /  '+refName(l)));view.append(hero);
 const observer=new ResizeObserver(()=>drawStadium(stadium));observer.observe(stadium);drawStadium(stadium);
 if(waiting){
  const box=section('Come si parte');const lines=['Ogni concorrente riceve un conto con soldi simulati.','A ogni giro sceglie quali titoli comprare o vendere.','Ogni mese confrontiamo il guadagno con l’indice della sfida.'];const ol=stage('ol',null,'steps');lines.forEach(s=>ol.append(stage('li',s)));box.append(ol);const a=stage('a','Guarda un esempio','primary');a.href='?prova=esempio';box.append(a);addUnregistered(box,l);view.append(box);return observer;
 }
 const grid=stage('div',null,'frontGrid');view.append(grid);const rank=ranking(l,players,data);grid.append(rank);
 // Quando partono gli ordini in coda: giorno e ora li scrive il programma della gara (prossima_esecuzione).
 const quando=str(l.prossima_esecuzione,'alla prossima apertura di borsa');
 if(starting){
  const box=section('Ordini inseriti',(l.esecuzione_passata?'Partiti ':'Partono ')+quando+', al prezzo ufficiale di apertura. Titoli comprati e andamento compaiono qui al primo aggiornamento dopo l’apertura.');
  for(const p of players){const items=records(p.ordini_in_attesa),names=items.map(o=>str(o.simbolo,'').replace(/\.MI$/,'')).filter(Boolean);
   const det=stage('details');det.id='attesa-'+p._key;det.append(stage('summary',p._label+' · '+(!items.length&&p.ultima_decisione?.ferma?'resta ferma':items.length===1?'1 ordine':items.length+' ordini')+(names.length?': '+names.join(', '):'')),!items.length&&p.ultima_decisione?.ferma?stage('p',str(p.ultima_decisione.commento,'Nessuna mossa le sembrava migliore dell’indice.'),'story'):pendingOrders(p,l.valuta));box.append(det)}
  grid.append(box);
 }else{
  if(Array.isArray(l.avvisi)){for(const a of l.avvisi)if(str(a,''))rank.append(stage('p',str(a),'inactive'))}
  else if(num(l.ordini_in_coda)>0)rank.append(stage('p',(l.esecuzione_passata?'Ordini dell’ultimo giro partiti ':'Ordini dell’ultimo giro in coda: partono ')+quando+'.','inactive'));
  const graph=section('Andamento dei conti','Guadagno in percentuale dalla partenza. Tocca la linea per leggere il giorno.');const host=stage('div',null,'chartHost');graph.append(host);grid.append(graph);renderChart(host,l,players);
 }
 const news=section('Ultime mosse'),moves=records(l.novita);if(moves.length){const ul=stage('ul',null,'news');for(const n of moves){const li=stage('li');li.append(stage('time',date(n.data)),stage('span',str(n.testo)));ul.append(li)}news.append(ul)}else news.append(empty('Le mosse compariranno dopo le prime operazioni.'));
 const stories=stage('div',null,'frontGrid');stories.append(news);view.append(stories);
 // La testa delle AI: fiducia dichiarata, scommesse vinte contro l'indice e diario. Tutto calcolato dal programma della gara.
 const minds=players.filter(p=>p.tipo==='ai'&&(records(p.scommesse).length||num(p.ultima_decisione?.fiducia)!==null||str(p.ultima_decisione?.diario,'')));
 if(minds.length){
  const box=section('La testa delle AI','Quanto si fidano di sé e quante scommesse stanno vincendo contro l’indice. Tocca un nome per i dettagli.');
  for(const p of minds){
   const d=p.ultima_decisione||{},b=p.consapevolezza?.bilancio,f=num(d.fiducia),a=stage('a',null,'mind');a.href='#conto/'+encodeURIComponent(idOf(p));
   const who=stage('strong');who.append(dot(p),p._label);
   const bits=[f!==null&&f>=1&&f<=5?'Fiducia '+trustDots(f):'',b&&num(b.totali)>0?format(b.vinte)+(b.vinte===1?' scommessa vinta':' scommesse vinte')+' e '+format(b.perse)+(b.perse===1?' persa':' perse')+' su '+format(b.totali):'',d.ferma?'ferma in questo giro':''].filter(Boolean);
   a.append(who,stage('small',bits.join(' · ')||'Ancora nessuna scommessa'));
   if(str(d.diario,''))a.append(stage('p','«'+d.diario+'»','story'));
   box.append(a);
  }
  stories.append(box);
 }
 const radar=records(data.giro?.radar);if(radar.length){const box=section('Il radar delle AI','Che cosa hanno visto sui mercati nell’ultimo giro.');for(const r of radar){box.append(stage('h3',str(r.nome,str(r.giocatore))),stage('p',str(r.testo),'story'))}stories.append(box)}
 const freq=records(data.giro?.frequenze);if(freq.length){const box=section('Quanto giocano','A ogni giro ogni AI viene chiamata e decide se giocare o passare: anche giocare poco è una scelta.');for(const f of freq){box.append(stage('p',str(f.nome,str(f.giocatore))+': '+str(f.testo,str(f.scelta)),'story'))}stories.append(box)}
 return observer;
}
export function months(view,l,players){
 view.append(titlePage('Mese per mese',str(l.nome),'Quante volte ogni conto ha superato l’indice nei mesi conclusi.'));
 const summaries=stage('div',null,'metrics monthScores');for(const p of players.filter(p=>p.tipo==='ai'||p.tipo==='squadra')){
  const box=stage('div',null,'pair'),h=stage('strong');h.append(dot(p),p._label);box.append(h,stage('p','Mesi battuti'),stage('b',format(p.mesi_battuti)+' su '+format(p.mesi_totali)));
  if(consistent(p))box.append(chip('Costante','good'));summaries.append(box);
 }view.append(summaries);
 const months=records(l.mensile),rivals=players.filter(p=>!p._index);if(!months.length){const box=section('Risultati mensili');box.append(empty('I risultati compariranno dopo le prime sedute.'));view.append(box);return}
 const group=stage('div',null,'monthGrid');view.append(group);
 for(const m of [...months].sort((a,b)=>str(b.mese).localeCompare(str(a.mese)))){
  const box=section(date(m.mese,'month'));if(m.in_corso)box.firstChild.append(chip('Mese in corso','wait'));const line=stage('div',null,'monthRef');line.append(stage('b','Indice'),stage('strong',pct(m.benchmark_pct)));box.append(line);
  for(const p of rivals){const val=num(m.giocatori?.[p.id]),ref=num(m.benchmark_pct),gap=ref===null||val===null?null:val-ref;const row=stage('div',null,'monthResult '+tone(gap));
   row.append(stage('span',p._label),stage('b',pct(val)),stage('small',gap===null?'Confronto assente':gap>0?'↑ Sopra l’indice':gap<0?'↓ Sotto l’indice':'= Pari all’indice'));box.append(row)
  }group.append(box);
 }
}
export function rules(view,l,d){
 view.append(titlePage('Regole e trasparenza',str(l.nome),'Le regole del conto e i documenti per controllare ogni giro.'));
 const grid=stage('div',null,'frontGrid');view.append(grid);
 for(const [title,items,intro] of [['Regole della sfida',list(l.regole),l.sottotitolo],['Come funziona la gara',list(d.trasparenza?.punti),d.trasparenza?.regista]]){
  const box=section(title);if(intro)box.append(stage('p',intro,'story'));const ul=stage('ol',null,'steps');for(const s of items)if(typeof s==='string')ul.append(stage('li',s));box.append(ul.children.length?ul:empty('Nessun dettaglio disponibile.'));grid.append(box)
 }
 const audit=section('Controlla tu stesso','L’impronta è un codice che cambia anche se si modifica una sola riga del documento.');
 const v=d.verifica||{},g=d.giro||{};audit.append(facts([['Impronta del registro',str(v.registro_sha256)],['Righe del registro',format(v.righe)],['Ricalcolato il',date(v.ricalcolato_alle,'full')],['Numero del giro',format(g.numero)],['Chiusura del giro',date(g.chiuso_alle,'full')],['Impronta del foglio comune',str(g.foglio_sha256)],['Impronta del regolamento',str(v.regolamento_sha256)]]));view.append(audit);
 audit.append(stage('h3','Buste del giro'));const envelopes=records(g.buste);if(!envelopes.length)audit.append(empty('Nessuna busta disponibile.'));
 for(const b of envelopes){const det=stage('details');det.id='busta-'+audit.children.length;det.append(stage('summary',str(b.nome,str(b.giocatore))+' · '+date(b.sigillata_alle,'full')),facts([['Fonte',str(b.fonte)],['Modello',str(b.modello)],['Impronta',str(b.sha256)]]));audit.append(det)}
 const files=stage('div',null,'fileLinks');audit.append(stage('h3','Documenti della gara'),files);return files;
}