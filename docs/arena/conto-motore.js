// Il motore di «Il tuo conto»: compra, vende e fa i conti di papà con le stesse regole, gli stessi costi e gli stessi prezzi ufficiali delle AI nella Sfida 30k.
// Solo funzioni pure: niente pagina, niente rete, niente memoria del telefono (quelle stanno in conto.js). I conti sono gli stessi, nello stesso ordine, di
// arena/conto.py e arena/simula.py: tests/prova_conto.mjs gli dà gli ordini veri delle quattro AI e ritrova al centesimo i valori di ogni sera.
//
// Un ordine dato a borsa chiusa si esegue alla prima apertura, al prezzo ufficiale di apertura; uno dato a borsa aperta, al prezzo ufficiale di chiusura di quel
// giorno. Mai a un prezzo già visto. Quando una seduta è finita si fissa: soldi, titoli e valore di quel giorno non si rifanno più, così il conto regge anche
// quando i listini vecchi non ci sono più.

// ---- arrotondamenti e divisioni come quelli di Python: se cambia un centesimo, la prova con i conti delle AI se ne accorge
/** Due decimali; il mezzo centesimo esatto va alla cifra pari, come round() di Python. */
export function centesimi(x){const r=Number(x.toFixed(2));return Number.isInteger(x*8)&&!Number.isInteger(x*4)?[Math.floor(x*100)/100,Math.ceil(x*100)/100].find(v=>Math.round(v*100)%2===0)??r:r}
/** a // b di Python: quante volte b sta intero in a. */
export function volte(a,b){const resto=a%b,q=(a-resto)/b,i=Math.floor(q);return q-i>.5?i+1:i}
const pari=x=>{const r=Math.round(x);return Math.abs(x%1)===.5&&r%2?r-1:r};
const perCodice=(a,b)=>a<b?-1:a>b?1:0,copia=x=>JSON.parse(JSON.stringify(x));      // un conto è fatto solo di numeri, testi ed elenchi

// ---- il tempo: conta l'ora di Roma, dovunque sia il telefono
const ROMA=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}),pezzi=t=>Object.fromEntries(ROMA.formatToParts(t).map(x=>[x.type,x.value]));
/** Che giorno è a Roma a quell'istante: «2027-01-04». */
export const giornoRoma=t=>{const p=pezzi(t);return p.year+'-'+p.month+'-'+p.day};
/** L'istante (in millisecondi) in cui a Roma, quel giorno, sono quelle ore: istante('2027-01-04','9:00'). */
export function istante(giorno,ora){const [h,m]=ora.split(':').map(Number),t=Date.parse(giorno+'T00:00:00Z')+(h*60+m)*6e4;return t-(Number(pezzi(t).hour)-h)*36e5}
export const giornoDopo=(giorno,n=1)=>new Date(Date.parse(giorno+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
const FESTE=/-(01-01|05-01|12-25|12-26)$/;      // solo per i giorni oltre il calendario del listino, se l'app ha dati molto vecchi
export const borsaAperta=(giorno,b)=>{const g=new Date(giorno+'T12:00:00Z').getUTCDay();return g>0&&g<6&&!b.chiusa.includes(giorno)&&!(giorno>b.fino&&FESTE.test(giorno))};
export const oraChiusura=(giorno,b)=>b.mezze[giorno]||b.chiude;
/** Quando si esegue un ordine dato all'istante t: {giorno, fase: 'apertura'|'chiusura', ora: '9:00', t}. */
export function quandoParte(t,b){
 let g=giornoRoma(t);
 for(let i=0;i<30;i++,g=giornoDopo(g)){
  if(!borsaAperta(g,b))continue;
  for(const [fase,ora] of [['apertura',b.apre],['chiusura',oraChiusura(g,b)]]){const q=istante(g,ora);if(t<q)return {giorno:g,fase,ora,t:q}}
 }
 return {giorno:g,fase:'apertura',ora:b.apre,t:istante(g,b.apre)};
}

// ---- i listini: un file al mese, messi in fila
const giornoVero=g=>typeof g==='string'&&/^\d{4}-\d\d-\d\d$/.test(g)&&Number.isFinite(Date.parse(g)),positivo=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
/** Un file del listino fatto come deve (arena/listino.py). */
export const listinoBuono=f=>!!f&&f.versione===2&&/^\d{4}-\d\d$/.test(f.mese||'')&&Array.isArray(f.sedute)&&f.sedute.every(giornoVero)&&!!f.titoli&&typeof f.titoli==='object'&&!!f.regole&&positivo(f.regole.capitale)&&Array.isArray(f.borsa?.chiusa);
/** I listini di più mesi diventano un mercato solo. Se fra due mesi manca qualcosa ci si ferma lì («manca»: il mese dopo il buco): meglio un conto fermo che uno sbagliato. */
export function mercato(listini){
 const file=listini.filter(listinoBuono).sort((a,b)=>perCodice(a.mese,b.mese)),tenuti=[];let manca='',ultima='';
 for(const f of file){if(tenuti.length&&f.prima!==ultima){manca=f.mese;break}tenuti.push(f);ultima=f.sedute.at(-1)||f.prima||ultima}
 const fine=tenuti.at(-1);if(!fine)return null;
 const titoli=new Map();
 for(const f of tenuti)for(const [s,x] of Object.entries(f.titoli)){
  let t=titoli.get(s);if(!t)titoli.set(s,t={simbolo:s,barre:new Map(),dividendi:[],frazionamenti:[],prima:positivo(x.prima)?[f.prima,x.prima]:null});
  Object.assign(t,{nome:String(x.nome||s),tipo:x.tipo,area:x.area,gruppo:x.gruppo,tassa:Number(x.tassa)||0,compra:f===fine&&x.compra!==false});
  (x.prezzi||[]).forEach((p,i)=>{if(p&&positivo(p[0])&&positivo(p[1])&&f.sedute[i])t.barre.set(f.sedute[i],p)});
  t.dividendi.push(...(x.dividendi||[]));t.frazionamenti.push(...(x.frazionamenti||[]));
 }
 const o=fine.oggi,oggi=!manca&&o&&giornoVero(o.giorno)&&o.giorno>ultima&&o.prezzi?o:null;
 return {titoli,sedute:tenuti.flatMap(f=>f.sedute),prima:tenuti[0].prima||'',ultima,manca,regole:fine.regole,borsa:{...fine.borsa,chiusa:[...new Set(tenuti.flatMap(f=>f.borsa.chiusa))],mezze:Object.assign({},...tenuti.map(f=>f.borsa.mezze))},oggi,aggiornato:fine.aggiornato||''};
}
/** Per quanto va moltiplicato un prezzo del giorno `da` per confrontarlo con uno del giorno `a`, se in mezzo c'è stato un frazionamento. */
const fattore=(t,da,a)=>t.frazionamenti.reduce((k,[giorno,nuovi,vecchi])=>da<giorno&&giorno<=a&&nuovi&&vecchi?k*(vecchi/nuovi):k,1);
/** L'ultimo prezzo che si conosce: {prezzo, giorno, vivo}. «vivo»: è di una seduta ancora in corso. */
export function prezzoOra(m,s){
 const t=m.titoli.get(s);if(!t)return null;
 const o=m.oggi?.prezzi[s];if(o&&positivo(o[1]))return {prezzo:o[1],giorno:m.oggi.giorno,vivo:true};
 const giorno=[...t.barre.keys()].at(-1);if(giorno)return {prezzo:t.barre.get(giorno)[1],giorno,vivo:false};
 return t.prima?{prezzo:t.prima[1],giorno:t.prima[0],vivo:false}:null;
}
/** Com'è andato nell'ultimo mese: {pct, dal, punti: prezzi nella misura di oggi}. null se non c'è abbastanza storia (meno di cinque sedute). */
export function ultimoMese(m,s){
 const t=m.titoli.get(s),ora=prezzoOra(m,s);if(!ora)return null;
 const [a,me,g]=ora.giorno.split('-').map(Number),corto=new Date(Date.UTC(a,me-1,0)).getUTCDate(),limite=new Date(Date.UTC(a,me-2,Math.min(g,corto),12)).toISOString().slice(0,10);
 const tutti=[...(t.prima?[t.prima]:[]),...[...t.barre].map(([d,b])=>[d,b[1]])].map(([d,p])=>[d,p*fattore(t,d,ora.giorno)]);
 if(ora.vivo)tutti.push([ora.giorno,ora.prezzo]);
 let da=0;tutti.forEach(([d],i)=>{if(d<=limite)da=i});const punti=tutti.slice(da);
 return punti.length<5?null:{pct:(punti.at(-1)[1]/punti[0][1]-1)*100,dal:punti[0][0],intero:punti[0][0]<=giornoDopo(limite,4),punti:punti.map(x=>x[1])};
}

// ---- il conto
export const VERSIONE=1,MOVIMENTI=1500,CURVA=2600;       // nel telefono restano gli ultimi 1500 movimenti e una decina d'anni di valori
/** Un conto nuovo, con i soldi dell'inizio. Parte davvero alla prima esecuzione: è lì che si decide `base`, la seduta in cui tutti stanno a zero. */
export const nuovo=(m,adesso)=>({v:VERSIONE,creato:adesso,capitale:m.regole.capitale,base:'',fatto:m.ultima,soldi:m.regole.capitale,titoli:{},ordini:[],movimenti:[],curva:[],
 costi:{differenza:0,tasse:0},realizzato:0,dividendi:0,operazioni:0,eventi:[],n:0});
export const cominciato=c=>!!c?.base;
/** Prima le vendite, che portano soldi, poi gli acquisti; fra uguali, nell'ordine in cui sono stati dati. */
const inFila=ordini=>[...ordini].sort((a,b)=>(a.azione!=='vendi')-(b.azione!=='vendi')||perCodice(a.id,b.id));

/** Quanti titoli vende un ordine, se ce ne sono `ho` e ognuno rende `unitario`. */
export function quantiVende(o,ho,unitario){
 if(o.modo==='tutto')return ho;
 if(o.modo==='quantita')return Math.min(Math.trunc(o.valore),ho);
 if(o.modo==='percentuale')return o.valore>=99.99?ho:Math.max(1,Math.min(ho,pari(ho*o.valore/100)));
 return Math.max(1,Math.min(ho,unitario>0?volte(o.valore,unitario):ho));
}
/** Un fondo si compra a quote, una società ad azioni: si segna sul conto, per dirlo bene anche quando il titolo non è più nel listino. */
const fondo=t=>t&&!['azioni','estere'].includes(t.gruppo)?{fondo:true}:{};
/** Esegue un ordine a quel prezzo e cambia il conto. Restituisce il movimento, oppure {no: perché}. Gli stessi conti di arena/conto.py, `esegui`. */
function esegui(c,o,prezzo,giorno,fase,t,r){
 const ms=r.differenza/2,s=o.simbolo,mov={tipo:o.azione,giorno,simbolo:s,nome:t.nome,...fondo(t),...(fase==='chiusura'?{fase}:{})};let q,lordo;
 if(o.azione==='vendi'){
  const pos=c.titoli[s];if(!pos||pos.q<=0)return {no:'finiti'};
  const unitario=prezzo*(1-ms);q=quantiVende(o,pos.q,unitario);if(q<1)return {no:'niente'};
  lordo=q*unitario;const medio=pos.costo/pos.q,guadagno=lordo-medio*q;
  c.soldi+=lordo;pos.q-=q;pos.costo-=medio*q;if(pos.q<=0)delete c.titoli[s];
  c.realizzato+=guadagno;Object.assign(mov,{q,prezzo:prezzo*(1-ms),soldi:centesimi(lordo),guadagno:centesimi(guadagno)});
 }else{
  const unitario=prezzo*(1+ms),pieno=unitario*(1+t.tassa);
  q=o.modo==='quantita'?Math.trunc(o.valore):volte(Math.min(c.soldi,o.modo==='importo'?o.valore:c.soldi*o.valore/100),pieno);
  let meno=false;while(q>=1&&q*pieno>c.soldi+1e-9){q-=q<50?1:Math.max(1,Math.floor(q/50));meno=true}
  if(q<1)return {no:'soldi'};
  lordo=q*unitario;const tassa=lordo*t.tassa,totale=lordo+tassa;
  c.soldi-=totale;const pos=c.titoli[s]||(c.titoli[s]={q:0,costo:0,nome:t.nome,...fondo(t),prezzo,giorno});pos.q+=q;pos.costo+=totale;
  c.costi.tasse+=tassa;Object.assign(mov,{q,prezzo:unitario,soldi:centesimi(totale),...(tassa?{tassa:centesimi(tassa)}:{}),...(meno?{meno}:{})});
 }
 c.costi.differenza+=q*prezzo*ms;c.operazioni++;return mov;
}
/** Quanti titoli c'erano alla vigilia di quel giorno: si parte da quelli di adesso e si torna indietro nei movimenti. */
function avutiPrimaDi(c,s,giorno){
 let q=c.titoli[s]?.q||0;
 for(let i=c.movimenti.length-1;i>=0&&c.movimenti[i].giorno>=giorno;i--){const m=c.movimenti[i];if(m.simbolo===s)q=m.tipo==='compra'?q-m.q:m.tipo==='vendi'?q+m.q:m.tipo==='frazionamento'?m.da:q}
 return Math.max(0,q);
}
/** Frazionamenti e dividendi che valgono dal giorno `g`, per chi aveva i titoli dal giorno prima (arena/conto.py, `applica_eventi`). Un evento che il listino
 *  ha saputo tardi, quando quel giorno sul telefono era già fissato, si applica adesso e una volta sola: conta quanti titoli c'erano allora. */
function applicaEventi(c,g,m,barra,mosse){
 const simboli=[...new Set([...Object.keys(c.titoli),...c.movimenti.map(x=>x.simbolo),...c.ordini.map(o=>o.simbolo)])].sort(perCodice);
 for(const s of simboli){
  const t=m.titoli.get(s);if(!t)continue;
  for(const [giorno,nuovi,vecchi,dal] of t.frazionamenti){
   const vale=dal||giorno,segno=s+' f '+giorno;if(!nuovi||!vecchi||vale>g||c.eventi.includes(segno))continue;
   let fatto=false;const pos=c.titoli[s],apre=istante(vale,m.borsa.apre);
   for(const o of c.ordini)if(o.simbolo===s&&o.modo==='quantita'&&o.t<apre){o.valore=Math.trunc(o.valore*nuovi/vecchi+1e-9);fatto=true}      // 40 titoli da 15 € sono 400 da 1,50 €
   const suoi=!pos?0:vale<=c.fatto?Math.min(pos.q,avutiPrimaDi(c,s,giorno)):pos.q;
   if(suoi>0){
    const da=pos.q,altri=da-suoi,tutte=suoi*nuovi/vecchi,intere=Math.floor(tutte+1e-9),resto=tutte-intere;if(pos.giorno<giorno)pos.prezzo*=vecchi/nuovi;
    const prezzo=barra(s)?.[1]??pos.prezzo,mov={tipo:'frazionamento',giorno:g,simbolo:s,nome:pos.nome,...fondo(t),da,nuovi,vecchi};
    if(resto>1e-9){const incasso=resto*prezzo,quota=pos.costo*resto/(tutte+altri);c.soldi+=incasso;c.realizzato+=incasso-quota;pos.costo-=quota;mov.soldi=centesimi(incasso)}
    pos.q=intere+altri;mov.q=pos.q;c.movimenti.push(mov);mosse.push(mov);fatto=true;if(pos.q<=0)delete c.titoli[s];
   }
   if(fatto)c.eventi.push(segno);
  }
  for(const [giorno,importo,dal] of t.dividendi){
   const vale=dal||giorno,segno=s+' d '+giorno;if(!positivo(importo)||vale>g||c.eventi.includes(segno))continue;
   const tardi=!!dal||vale<=c.fatto,q=tardi?avutiPrimaDi(c,s,giorno):c.titoli[s]?.q||0;if(!(q>0))continue;
   const lordo=q*importo,netto=lordo*(1-m.regole.tasse_dividendi);c.soldi+=netto;c.dividendi+=netto;c.eventi.push(segno);
   const mov={tipo:'dividendo',giorno:g,simbolo:s,nome:t.nome,...fondo(t),q,soldi:centesimi(netto),...(tardi?{stacco:giorno}:{})};c.movimenti.push(mov);mosse.push(mov);
  }
 }
}
/** Quanto vale il conto con gli ultimi prezzi che ha segnati. */
export const valore=c=>Object.values(c.titoli).reduce((tot,p)=>tot+p.q*p.prezzo,c.soldi);
/** Una seduta: eventi, ordini all'apertura, ordini alla chiusura, valore. `barra(simbolo)`: [apertura, chiusura] (con uno zero in fondo se la chiusura non è ufficiale).
 *  `finita`: falso per la seduta in corso, che si mostra ma non si fissa; lì gli ordini «alla chiusura» restano in attesa. */
function seduta(c,g,m,barra,finita){
 const mosse=[],r=m.regole;applicaEventi(c,g,m,barra,mosse);
 for(const fase of ['apertura','chiusura']){
  if(fase==='chiusura'&&!finita)break;
  const quando=istante(g,fase==='apertura'?m.borsa.apre:oraChiusura(g,m.borsa)),pronti=inFila(c.ordini.filter(o=>o.t<quando&&barra(o.simbolo)&&(fase==='apertura'||barra(o.simbolo)[2]!==0)));
  for(const o of pronti){
   const mov=esegui(c,o,barra(o.simbolo)[fase==='apertura'?0:1],g,fase,m.titoli.get(o.simbolo),r);c.ordini=c.ordini.filter(x=>x.id!==o.id);
   if(mov.no)mosse.push({tipo:'mancato',giorno:g,simbolo:o.simbolo,nome:o.nome,...fondo(m.titoli.get(o.simbolo)),azione:o.azione,no:mov.no});
   else{mosse.push(mov);if(!c.base)c.base=fase==='apertura'?c.fatto||giornoDopo(g,-1):g}
   c.movimenti.push(mosse.at(-1));
  }
 }
 for(const [s,p] of Object.entries(c.titoli)){const b=barra(s);if(b){p.prezzo=b[1];p.giorno=g}}
 return mosse;
}
/** Porta avanti il conto: applica e fissa tutte le sedute finite che non aveva ancora visto. Il conto dato non cambia: ne restituisce uno nuovo.
 *  `buco`: fra l'ultima seduta fissata e la prima dei listini ne manca qualcuna; il conto si ferma, a meno che `salta` dica che quei listini non ci sono più. */
export function avanza(conto,m,{salta=false}={}){
 const c=copia(conto),fatte=[];
 if(c.fatto<m.prima&&!salta&&(c.base||c.ordini.length))return {conto:c,fatte,buco:true};
 for(const g of m.sedute){
  if(g<=c.fatto)continue;
  const b=s=>m.titoli.get(s)?.barre.get(g),mosse=seduta(c,g,m,b,true),v=centesimi(valore(c)),conta=b(m.regole.indice)&&b(m.regole.indice)[2]!==0;      // i valori si segnano nei giorni di borsa dell'indice, come per le AI
  if(cominciato(c)){if(!c.curva.length)c.curva.push([c.base,c.capitale]);if(conta&&g>c.base)c.curva.push([g,v])}
  c.fatto=g;fatte.push({giorno:g,valore:conta?v:null,mosse});
 }
 if(!cominciato(c)&&!c.ordini.length&&m.ultima>c.fatto)c.fatto=m.ultima;
 c.movimenti=c.movimenti.slice(-MOVIMENTI);c.eventi=c.eventi.slice(-200);if(c.curva.length>CURVA)c.curva=[c.curva[0],...c.curva.slice(1-CURVA)];
 return {conto:c,fatte,buco:false};
}
/** Il conto a borsa aperta: gli ordini partiti all'apertura e i prezzi del momento. Si mostra e basta: {conto, giorno, alle, valore, mosse}, oppure null. */
export function adesso(conto,m){
 if(!m.oggi||m.oggi.giorno<=conto.fatto||conto.fatto!==m.ultima)return null;
 const c=copia(conto),mosse=seduta(c,m.oggi.giorno,m,s=>m.titoli.has(s)?m.oggi.prezzi[s]:undefined,false),v=centesimi(valore(c));
 if(cominciato(c)){if(!c.curva.length)c.curva.push([c.base,c.capitale]);c.curva.push([m.oggi.giorno,v])}
 return {conto:c,giorno:m.oggi.giorno,alle:m.oggi.alle,valore:v,mosse};
}

// ---- gli ordini
/** Quando parte un ordine ancora in attesa. Conta anche l'ultima seduta fissata: un titolo che quel giorno non ha scambiato aspetta la prossima. */
export function partenza(o,c,b){return quandoParte(Math.max(o.t,c.fatto?istante(c.fatto,oraChiusura(c.fatto,b)):0),b)}
/** Vero finché si può ancora cambiare idea: dopo, il prezzo si sta già formando. */
export const siCambia=(o,c,b,ora)=>partenza(o,c,b).t>ora;
/** Che cosa succederebbe se gli ordini in attesa (più `altri`) partissero adesso, all'ultimo prezzo: {conto, esiti: {id: movimento}}. */
export function prova(conto,m,altri=[]){
 const c=copia(conto),esiti={};
 for(const o of inFila([...c.ordini,...altri])){const t=m.titoli.get(o.simbolo),p=prezzoOra(m,o.simbolo);esiti[o.id]=t&&p?esegui(c,o,p.prezzo,p.giorno,'',t,m.regole):{no:'prezzo'}}
 return {conto:c,esiti};
}
/** I soldi ancora liberi, tolti gli ordini in attesa e contando le vendite in attesa. */
export const liberi=(c,m)=>Math.max(0,prova(c,m).conto.soldi);
/** Quanti titoli si possono ancora vendere, tolti quelli già in vendita. */
export function vendibili(c,s,m){let q=c.titoli[s]?.q||0;for(const o of c.ordini)if(o.simbolo===s&&o.azione==='vendi')q-=quantiVende(o,q,(prezzoOra(m,s)?.prezzo||c.titoli[s]?.prezzo||0)*(1-m.regole.differenza/2));return Math.max(0,q)}
/** Un ordine si può dare? Restituisce {stima: movimento} oppure {no: 'chiuso'|'minimo'|'prezzo'|'soldi'|'finiti', …} con i numeri per spiegarlo. */
export function controlla(c,m,o){
 const t=m.titoli.get(o.simbolo),p=prezzoOra(m,o.simbolo),r=m.regole;if(!p)return {no:'prezzo'};
 if(o.azione==='compra'){
  if(!t.compra)return {no:'chiuso'};
  const soldi=liberi(c,m),uno=p.prezzo*(1+r.differenza/2)*(1+t.tassa),vuole=o.modo==='quantita'?o.valore*uno:o.modo==='importo'?o.valore:soldi*o.valore/100;
  if(vuole>soldi*1.0001+.01)return {no:'soldi',soldi};
  if(vuole<r.minimo)return {no:'minimo',minimo:r.minimo};
  if(vuole<uno*1.003)return {no:'uno',uno};
 }else{
  const q=vendibili(c,o.simbolo,m);if(!q)return {no:'finiti'};
  if(o.modo==='importo'&&o.valore<Math.min(r.minimo,q*p.prezzo))return {no:'minimo',minimo:r.minimo};
  if(o.modo==='importo'&&o.valore>q*p.prezzo*1.01)return {no:'tanto',vale:q*p.prezzo};
 }
 const id='prova',{esiti}=prova(c,m,[{...o,id}]);return esiti[id].no?{no:esiti[id].no,soldi:liberi(c,m)}:{stima:esiti[id]};
}
/** Mette in attesa un ordine {azione, simbolo, modo, valore}. `certa`: l'ora viene dal sito e non soltanto dal telefono. Restituisce il conto nuovo. */
export function ordina(conto,m,o,ora,certa=true){
 const c=copia(conto),id=++c.n;
 c.ordini.push({id,azione:o.azione,simbolo:o.simbolo,nome:m.titoli.get(o.simbolo)?.nome||o.simbolo,...fondo(m.titoli.get(o.simbolo)),modo:o.modo,valore:o.valore??null,t:Math.round(ora),...(certa?{}:{incerta:true})});return c;
}
/** Toglie un ordine, se non è già partito. Restituisce il conto nuovo, oppure null. */
export function annulla(conto,id,m,ora){
 const o=conto.ordini.find(x=>x.id===id);if(!o||!siCambia(o,conto,m.borsa,ora))return null;
 const c=copia(conto);c.ordini=c.ordini.filter(x=>x.id!==id);return c;
}
/** Rimette a posto l'ora degli ordini quando si sa quella vera: quelli dati con un orologio sbagliato si spostano dello scarto, e nessuno resta nel futuro. */
export function correggiOre(conto,scarto,ora){
 const c=copia(conto);let cambiato=false;
 for(const o of c.ordini){if(o.incerta){o.t+=Math.round(scarto);delete o.incerta;cambiato=true}if(o.t>ora){o.t=Math.round(ora);cambiato=true}}
 return cambiato?c:conto;
}
/** Gli ordini per arrivare a quei pesi ({simbolo: parte del conto, da 0 a 1}); quello che avanza resta in soldi. È il modo della Squadra (arena/simula.py): titoli
 *  interi, un piccolo margine per i costi, niente ritocchi minuscoli. Sotto l'ordine minimo non si compra; i titoli che non si possono comprare restano fuori. */
export function versoPesi(conto,m,pesi){
 const r=m.regole,p=s=>prezzoOra(m,s)?.prezzo,ho=s=>conto.titoli[s]?.q||0,mio=Object.entries(conto.titoli).reduce((tot,[s,x])=>tot+x.q*(p(s)||x.prezzo),conto.soldi),tutti=[...new Set([...Object.keys(pesi),...Object.keys(conto.titoli)])].sort((a,b)=>(pesi[b]||0)-(pesi[a]||0)||perCodice(a,b));
 let resto=mio*.995;const vende=[],compra=[],fuori=[];
 for(const s of tutti){
  const prezzo=p(s),peso=pesi[s]||0;if(!prezzo||peso&&!m.titoli.get(s).compra&&!ho(s)){if(peso)fuori.push(s);continue}
  const ideale=peso*mio/prezzo;let voglio=peso&&Math.abs(ideale-ho(s))<.6?ho(s):Math.trunc(ideale+.5);
  voglio=Math.max(0,Math.min(voglio,Math.trunc(resto/(prezzo*1.005))));
  if(voglio&&Math.abs(voglio-ho(s))*prezzo<r.minimo*.98)voglio=ho(s);if(!voglio&&peso&&!ho(s))fuori.push(s);resto-=voglio*prezzo;
  if(voglio<ho(s))vende.push(voglio?{azione:'vendi',simbolo:s,modo:'quantita',valore:ho(s)-voglio}:{azione:'vendi',simbolo:s,modo:'tutto'});
  else if(voglio>ho(s)&&m.titoli.get(s).compra)compra.push({azione:'compra',simbolo:s,modo:'quantita',valore:voglio-ho(s)});
 }
 return {ordini:[...vende,...compra],fuori};
}
/** Tutto su un titolo solo: prima si vende il resto, poi si compra con tutti i soldi che ci sono. */
export const tuttoSu=(conto,s)=>[...Object.keys(conto.titoli).filter(x=>x!==s).map(x=>({azione:'vendi',simbolo:x,modo:'tutto'})),{azione:'compra',simbolo:s,modo:'percentuale',valore:100}];

// ---- il confronto con le AI: tutti a zero nella seduta di partenza
/** La curva di un altro conto come se quel giorno avesse avuto gli stessi soldi di papà: [[giorno, euro]] dalla base in poi. null se allora non c'era ancora. */
export function dallaBase(curva,c){
 const buona=(Array.isArray(curva)?curva:[]).filter(x=>Array.isArray(x)&&giornoVero(x[0])&&positivo(x[1])),prima=buona.filter(x=>x[0]<=c.base).at(-1);if(!prima)return null;
 return [[c.base,c.capitale],...buona.filter(x=>x[0]>c.base).map(([g,v])=>[g,v/prima[1]*c.capitale])];
}
/** Il guadagno in percentuale di una curva il giorno `g` (o l'ultimo prima). */
export const pctAl=(curva,g,capitale)=>{const x=curva.filter(y=>y[0]<=g).at(-1);return x?(x[1]/capitale-1)*100:null};
/** Da quante sedute di fila la prima curva sta sopra la seconda (negativo: sotto). Zero se sono pari o se non c'è ancora una seduta. */
export function diFila(mia,altra,capitale){
 let n=0,verso=0;
 for(let i=mia.length-1;i>0;i--){const d=pctAl(mia,mia[i][0],capitale)-(pctAl(altra,mia[i][0],capitale)??NaN),v=d>.005?1:d<-.005?-1:0;if(!v||verso&&v!==verso)break;verso=v;n+=v}
 return n;
}
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1);
/** [{tu, nome, pct, curva, p}], dal primo all'ultimo; a parità lui sta davanti. */
export function gara(conto,curva,giocatori){
 const g=curva.at(-1)[0],cap=conto.capitale,altri=giocatori.filter(p=>p.tipo==='ai'||p._index).map(p=>({p,nome:p._index?'Indice':p._label,indice:!!p._index,curva:dallaBase(p.curva,conto)?.filter(x=>x[0]<=g)})).filter(x=>x.curva);
 return [{tu:true,nome:'Tu',curva},...altri].map(x=>({...x,pct:pctAl(x.curva,g,cap)??0})).sort((a,b)=>b.pct-a.pct||(b.tu?1:0)-(a.tu?1:0));
}
const POSTI=['','primo','secondo','terzo','quarto','quinto','sesto','settimo'],articolo=r=>r.indice?'l’indice':r.nome;
/** «Sei secondo su sei: davanti a te solo Gemini.» */
export function comeVa(righe){
 const io=righe.find(r=>r.tu),sopra=righe.filter(r=>r.pct>io.pct+.005),pari=righe.filter(r=>!r.tu&&Math.abs(r.pct-io.pct)<=.005),n=righe.length;
 if(n<2)return '';if(pari.length===n-1)return 'Siete tutti alla pari.';if(!sopra.length)return pari.length?'Sei davanti a tutti, alla pari con '+elenco(pari.map(articolo))+'.':'Sei davanti a tutti!';
 if(sopra.length===n-1)return 'Per ora sono tutti davanti a te.';
 return 'Sei '+POSTI[sopra.length+1]+' su '+['','','due','tre','quattro','cinque','sei','sette'][n]+': davanti a te '+(sopra.length===1?'solo ':'')+elenco(sopra.map(articolo))+'.';
}
/** Una frase onesta, al massimo una volta al giorno. */
export function fraseOnesta(conto,righe){
 const curva=righe.find(r=>r.tu).curva,n=curva.length-1;if(n<1)return '';
 const fila=righe.filter(r=>!r.tu&&!r.indice).map(r=>({nome:r.nome,n:diFila(curva,r.curva,conto.capitale)})),daQuando=k=>k===1?'da una giornata':'da '+k+' giornate';
 const sopra=fila.filter(x=>x.n>0).sort((a,b)=>b.n-a.n),sotto=fila.filter(x=>x.n<0).sort((a,b)=>a.n-b.n);
 if(n<3)return 'Una o due giornate non dicono ancora niente: conta quasi solo la fortuna, per te e per le AI.';
 if(sopra.length)return 'Sei davanti a '+elenco(sopra.filter(x=>x.n===sopra[0].n).map(x=>x.nome))+' '+daQuando(sopra[0].n)+'. Essere davanti oggi non dice chi è più bravo.';
 if(sotto.length)return elenco(sotto.filter(x=>x.n===sotto[0].n).map(x=>x.nome))+(sotto.filter(x=>x.n===sotto[0].n).length===1?' è':' sono')+' davanti a te '+daQuando(-sotto[0].n)+'. Essere dietro oggi non dice chi è meno bravo.';
 return '';
}

// ---- quello che scrive papà, e quello che si rilegge dalla memoria del telefono o da un file: si tiene solo un conto fatto come deve
/** «1.500», «1500,50», «€ 1500»: il numero scritto da papà. NaN se non si capisce. */
export function letto(t){
 let x=String(t).replace(/[\s€]/g,'');if(x.includes(','))x=x.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(x))x=x.replace(/\./g,'');
 return /^\d+(\.\d{1,2})?$/.test(x)?Number(x):NaN;
}
const numero=x=>typeof x==='number'&&Number.isFinite(x),intero=x=>Number.isInteger(x)&&x>0,simbolo=s=>typeof s==='string'&&/^[A-Z0-9][A-Z0-9.\-]{0,14}$/.test(s),testo=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u001f\u007f]+/g,' ').slice(0,n):'';
const MODI={compra:['importo','quantita','percentuale'],vendi:['importo','quantita','percentuale','tutto']},TIPI=['compra','vendi','dividendo','frazionamento','mancato'];
/** Il conto ripulito, oppure null se non ci si può fidare (soldi o titoli illeggibili). Movimenti e valori storti si tolgono uno per uno, il conto resta. */
export function rileggi(j){
 if(!j||typeof j!=='object'||j.v!==VERSIONE||!positivo(j.capitale)||!numero(j.soldi)||j.soldi<-.01||j.fatto!==''&&!giornoVero(j.fatto)||j.base&&!giornoVero(j.base)||!j.titoli||typeof j.titoli!=='object'||Array.isArray(j.titoli))return null;
 const titoli={};
 for(const [s,p] of Object.entries(j.titoli)){if(!simbolo(s)||!p||!intero(p.q)||!numero(p.costo)||p.costo<0||!positivo(p.prezzo)||!giornoVero(p.giorno))return null;titoli[s]={q:p.q,costo:p.costo,nome:testo(p.nome,60)||s,...(p.fondo?{fondo:true}:{}),prezzo:p.prezzo,giorno:p.giorno}}
 const elenco=x=>Array.isArray(x)?x:[],n0=x=>numero(x)?x:0;
 const ordini=elenco(j.ordini).filter(o=>o&&intero(o.id)&&MODI[o.azione]?.includes(o.modo)&&simbolo(o.simbolo)&&(o.modo==='tutto'||positivo(o.valore))&&positivo(o.t)).map(o=>({id:o.id,azione:o.azione,simbolo:o.simbolo,nome:testo(o.nome,60)||o.simbolo,...(o.fondo?{fondo:true}:{}),modo:o.modo,valore:o.modo==='tutto'?null:o.valore,t:o.t,...(o.incerta?{incerta:true}:{})}));
 const movimenti=elenco(j.movimenti).filter(m=>m&&TIPI.includes(m.tipo)&&giornoVero(m.giorno)&&simbolo(m.simbolo)&&(m.tipo==='mancato'||Number.isInteger(m.q)&&m.q>=0)).map(m=>Object.fromEntries(Object.entries(m).filter(([k,v])=>numero(v)||v===true||typeof v==='string'&&(k==='nome'||v.length<40)).map(([k,v])=>[k,k==='nome'?testo(v,60):v])));
 const curva=elenco(j.curva).filter((x,i,a)=>Array.isArray(x)&&giornoVero(x[0])&&positivo(x[1])&&(!i||x[0]>(a[i-1]?.[0]||''))).map(x=>[x[0],x[1]]),base=j.base||'';
 if(base&&curva[0]?.[0]!==base)curva.unshift([base,j.capitale]);
 return {v:VERSIONE,creato:positivo(j.creato)?j.creato:0,capitale:j.capitale,base,fatto:j.fatto,soldi:j.soldi,titoli,ordini,movimenti,curva,costi:{differenza:n0(j.costi?.differenza),tasse:n0(j.costi?.tasse)},realizzato:n0(j.realizzato),dividendi:n0(j.dividendi),operazioni:n0(j.operazioni),
  eventi:elenco(j.eventi).filter(x=>typeof x==='string'&&x.length<40),n:Math.max(n0(j.n),0,...ordini.map(o=>o.id))};
}
