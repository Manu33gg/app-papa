// I dati della corsa: da arena.json alla forma che serve alla scena («dati»), uguale per il 3D, il disegno piatto, la telecronaca e la TV.
// Qui non si disegna niente: solo conti, così si prova anche senza browser (tests/prova_corsa.mjs).
import {records,list,num,str,date,nice,perSoldi,roster} from '../dati.js';

const GIORNO=/^\d{4}-\d{2}-\d{2}$/,ORDINE=['claude','gpt','gemini','grok'];
const due=x=>Math.round(x*100)/100;
/** Sotto questo scarto (in punti) due valori sono pari: è la stessa soglia delle altre pagine. */
const PARI=.005;

/** La curva di un conto, giorno → soldi. Sulla linea di partenza (ordini non ancora eseguiti) vale il capitale. */
function curva(p,capitale){
 const righe=list(p?.curva).filter(x=>Array.isArray(x)&&GIORNO.test(x[0])&&num(x[1])!==null).map(x=>[x[0],num(x[1])]);
 return new Map(p?._via?righe.slice(-1).map(([g])=>[g,capitale]):righe);
}
/** Un valore per giorno: un buco in mezzo prende l'ultimo valido, prima dell'entrata in gara resta null. */
function inFila(giorni,mappa){let ultimo=null;return giorni.map(g=>{if(mappa.has(g))ultimo=mappa.get(g);return ultimo})}
/** Le quattro AI sempre nello stesso ordine, poi le altre, la Squadra e per ultima la Scimmia: ognuna tiene la sua corsia. */
const corsia=p=>p.tipo==='casuale'?9:p.tipo==='squadra'?8:ORDINE.includes(p.id)?ORDINE.indexOf(p.id):7;

/**
 * Tutto quello che serve a una corsa. Restituisce null se non c'è ancora neanche un giorno.
 * dati: la forma esatta che riceve la scena; conti: gli stessi concorrenti con i soldi veri; fatti: che cosa è successo giorno per giorno.
 */
export function preparaCorsa(l,players,nomi){
 const capitale=num(l?.capitale);if(!l||!(capitale>0))return null;
 const tutti=players||roster(l),soldi=perSoldi(l),indice=tutti.find(p=>p._index),gara=tutti.filter(p=>!p._index).sort((a,b)=>corsia(a)-corsia(b)||a._label.localeCompare(b._label));
 const curve=new Map(tutti.map(p=>[p,curva(p,capitale)])),conIndice=!soldi&&!!indice&&curve.get(indice).size>0;
 const giorni=[...new Set(gara.flatMap(p=>[...curve.get(p).keys()]))].sort();if(!giorni.length)return null;
 // l'acqua: l'indice, oppure i soldi dell'inizio dove l'indice non conta
 const acquaEuro=conIndice?primaDi(giorni,curve.get(indice),capitale):giorni.map(()=>capitale),pct=v=>v===null?null:due((v/capitale-1)*100);
 const conti=gara.filter(p=>curve.get(p).size).map(p=>{
  const euro=inFila(giorni,curve.get(p));
  return {id:str(p.id,p._key),nome:p._label,tipo:str(p.tipo,'ai'),articolo:p.tipo==='squadra'||p.tipo==='casuale',colore:p._line,pieno:p._raw.toUpperCase(),
   tratto:p.tipo==='squadra'?'tratteggiato':p.tipo==='casuale'?'punteggiato':'pieno',fuori:soldi&&p.tipo==='casuale',euro,valori:euro.map(pct),mosse:mosseDi(p,nomi)};
 });
 if(!conti.length)return null;
 const acqua=acquaEuro.map(pct),ultimo=giorni.at(-1);
 const corsa={id:str(l.id,''),nome:str(l.nome,'La corsa'),livello:conIndice?'indice':'inizio',capitale,valuta:str(l.valuta,'EUR'),
  indice:str(l.benchmark?.nome,'l’indice'),provvisorio:l.provvisorio&&(!l.provvisorio.data||l.provvisorio.data===ultimo)?str(l.provvisorio.alle,''):'',giorni,acqua,acquaEuro,conti};
 corsa.fatti=giorni.map((_,i)=>fattiDi(corsa,i));
 contaDiFila(corsa.fatti);
 corsa.dati={titolo:corsa.nome,livello:corsa.livello,giorni,etichette:giorni.map(g=>date(g,'short')),acqua,
  corridori:conti.map(c=>({id:c.id,nome:c.nome,colore:c.pieno,tratto:c.tratto,valori:c.valori,...(c.fuori?{fuori:true}:{})})),eventi:eventiDi(corsa)};
 return corsa;
}
/** L'indice giorno per giorno; se la sua curva comincia dopo quella dei conti, prima vale il capitale. */
function primaDi(giorni,mappa,capitale){return inFila(giorni,mappa).map(v=>v===null?capitale:v)}

/** Le stesse cose per la scena, ma senza buchi: chi entra dopo aspetta al suo valore d'ingresso, così nessun disegno inciampa in un null. */
export function perScena(dati){
 return {...dati,corridori:dati.corridori.map(c=>{let v=c.valori.find(x=>num(x)!==null)??0;return {...c,valori:c.valori.map(x=>num(x)===null?v:v=x)}})};
}

/** Acquisti e vendite di un conto, per giorno: {giorno: {compra:[nomi], vendi:[nomi]}}. L'app riceve solo gli ultimi, quindi chi manca non vuol dire «ferma». */
function mosseDi(p,nomi){
 const out={};
 const prima=list(p.mosse_prima).map(([data,tipo,simbolo])=>({data,tipo,simbolo}));       // le meno recenti arrivano in breve (arena/mesi.py)
 for(const m of [...records(p.movimenti),...prima].reverse()){
  if((m.tipo!=='compra'&&m.tipo!=='vendi')||!GIORNO.test(m.data||''))continue;
  const g=out[m.data]||={compra:[],vendi:[]},nome=nice(m.simbolo,{nomi},m.nome);if(!g[m.tipo].includes(nome))g[m.tipo].push(nome);
 }
 return out;
}

/** La classifica di un giorno: prima chi ha più soldi; chi è fuori gara sta in fondo, senza posto. */
export function classificaAl(corsa,i){
 const righe=corsa.conti.map((c,k)=>({c,k,euro:c.euro[i],v:c.valori[i],g:c.valori[i]===null?null:due(c.valori[i]-corsa.acqua[i])})).filter(r=>r.euro!==null)
  .sort((a,b)=>a.c.fuori-b.c.fuori||b.euro-a.euro||a.k-b.k);
 let posto=0;for(const r of righe)r.posto=r.c.fuori?null:++posto;
 return righe;
}
/** Chi porta la corona quel giorno: la prima in gara, se non è a pari merito. È la stessa regola della scena. */
export function coronaAl(corsa,i){const [a,b]=classificaAl(corsa,i).filter(r=>r.posto);return a&&(!b||a.v>b.v)?a.c:null}

/** Che cosa è successo quel giorno: solo confronti fra numeri, nessun motivo. */
function fattiDi(corsa,i){
 const ora=classificaAl(corsa,i),prima=i?classificaAl(corsa,i-1):[],era=c=>prima.find(r=>r.c===c),gara=ora.filter(r=>!r.c.fuori);
 for(const r of ora){const p=era(r.c);r.d=p?due(r.v-p.v):null;r.dEuro=p?due(r.euro-p.euro):null;r.prima=p?.posto??null;r.gPrima=p?p.g:null}
 const su=r=>r.g>PARI,giu=r=>r.g<-PARI,sopra=gara.filter(su),sotto=gara.filter(giu),eranoIn=prima.filter(r=>!r.c.fuori),mosse=gara.filter(r=>r.d!==null).sort((a,b)=>b.d-a.d||a.k-b.k);
 const f={i,giorno:corsa.giorni[i],n:gara.length,acqua:corsa.acqua[i],dAcqua:i?due(corsa.acqua[i]-corsa.acqua[i-1]):null,classifica:ora,gara,fuori:ora.filter(r=>r.c.fuori),
  primo:gara[0]||null,secondo:gara[1]||null,ultimo:gara.length>1?gara.at(-1):null,sopra,sotto,
  emerse:sopra.filter(r=>r.gPrima!==null&&r.gPrima<=PARI),affondate:sotto.filter(r=>r.gPrima!==null&&r.gPrima>=-PARI),
  entrate:i?ora.filter(r=>r.d===null):[],balzo:mosse[0]||null,tonfo:mosse.at(-1)||null,sorpassi:[],testa:null,sopraPrima:eranoIn.filter(su).length,sottoPrima:eranoIn.filter(giu).length,nPrima:eranoIn.length};
 // chi ha superato chi: era dietro, adesso è davanti
 for(const a of gara)for(const b of gara){const pa=era(a.c),pb=era(b.c);if(pa&&pb&&a.euro>b.euro&&pa.euro<pb.euro)f.sorpassi.push({chi:a,su:b})}
 const primaDi1=prima.find(r=>r.posto===1);
 if(f.primo&&primaDi1&&primaDi1.c!==f.primo.c&&f.sorpassi.some(s=>s.chi===f.primo&&s.su.c===primaDi1.c))f.testa={chi:f.primo,su:ora.find(r=>r.c===primaDi1.c)};
 f.distacco=f.secondo?{punti:due(f.primo.v-f.secondo.v),euro:due(f.primo.euro-f.secondo.euro)}:null;
 f.largo=f.ultimo?{punti:due(f.primo.v-f.ultimo.v),euro:due(f.primo.euro-f.ultimo.euro)}:null;
 const p1=prima[0],p2=prima[1];f.distaccoPrima=p1&&p2&&!p1.c.fuori&&!p2.c.fuori?{punti:due(p1.v-p2.v),euro:due(p1.euro-p2.euro)}:null;
 f.stessoOrdine=i>0&&gara.length===prima.filter(r=>!r.c.fuori).length&&gara.every(r=>r.prima===r.posto);
 // i punti più alti e più bassi toccati finora, solo quando c'è un po' di strada alle spalle
 const passati=c=>c.valori.slice(0,i).filter(v=>v!==null);
 f.record=i>=4?gara.filter(r=>{const x=passati(r.c);return x.length>=4&&r.v>Math.max(...x)+.05}):[];
 f.minimi=i>=4?gara.filter(r=>{const x=passati(r.c);return x.length>=4&&r.v<Math.min(...x)-.05}):[];
 f.maiSopra=f.emerse.filter(r=>i>=3&&!r.c.valori.slice(0,i).some((v,k)=>v!==null&&v-corsa.acqua[k]>PARI));
 f.mosse=ora.map(r=>({r,...(r.c.mosse[f.giorno]||{compra:[],vendi:[]})})).filter(m=>m.compra.length||m.vendi.length);
 return f;
}
/** Da quanti giorni di fila dura una cosa: la stessa in testa, l'acqua che sale o scende, la classifica che non cambia. */
function contaDiFila(fatti){
 fatti.forEach((f,i)=>{
  const p=fatti[i-1];f.giorniInTesta=p&&p.primo?.c===f.primo?.c?p.giorniInTesta+1:1;
  const v=f.dAcqua>PARI?1:f.dAcqua<-PARI?-1:0;f.acquaVerso=v;f.acquaDiFila=v&&p?.acquaVerso===v?p.acquaDiFila+1:v?1:0;
  f.ordineDiFila=f.stessoOrdine?(p?.ordineDiFila||0)+1:0;
 });
}

const PESO={primo:4,sopra:3,sotto:3,sorpasso:2,compra:1,vendi:1};
/** Gli eventi per la scena: al massimo due al giorno (i più importanti; a pari merito chi si è mossa di più) e mai troppi in tutto: sono guizzi, se li
    fanno tutte insieme non si capisce più niente. */
function eventiDi(corsa,tetto=120){
 const tutti=[];
 for(const f of corsa.fatti){
  const oggi=new Map(),metti=(r,tipo)=>{const x=oggi.get(r);if(!x||PESO[tipo]>PESO[x])oggi.set(r,tipo)};
  if(f.i)for(const m of f.mosse)if(m.r.c.tipo==='ai')metti(m.r,m.compra.length?'compra':'vendi'); // il primo giorno comprano tutte, Squadra e Scimmia quasi sempre
  for(const s of f.sorpassi)metti(s.chi,'sorpasso');
  for(const r of f.emerse)metti(r,'sopra');for(const r of f.affondate)metti(r,'sotto');
  if(f.testa)metti(f.testa.chi,'primo');
  for(const [r,tipo] of [...oggi].sort((a,b)=>PESO[b[1]]-PESO[a[1]]||Math.abs(b[0].d||0)-Math.abs(a[0].d||0)||a[0].k-b[0].k).slice(0,2))tutti.push({giorno:f.i,id:r.c.id,tipo});
 }
 // se sono troppi si tolgono prima quelli meno importanti, a intervalli regolari su tutta la corsa
 for(const peso of [1,2,3]){if(tutti.length<=tetto)break;const deboli=tutti.filter(e=>PESO[e.tipo]===peso),via=Math.min(deboli.length,tutti.length-tetto),passo=deboli.length/Math.max(1,via);
  const fuori=new Set(Array.from({length:via},(_,k)=>deboli[Math.floor(k*passo)]));for(let k=tutti.length-1;k>=0;k--)if(fuori.has(tutti[k]))tutti.splice(k,1)}
 return tutti;
}
