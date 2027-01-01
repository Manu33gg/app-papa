// Il grafico del mese, per la carta: nero, grigio e un solo colore, l'oro, per chi ha vinto. Ogni riga ha il nome in fondo, quindi si legge anche in bianco e nero.
// È elastico: si allarga e si allunga con il suo riquadro senza rifare i conti (serve alla stampa, che dal telefono cambia le misure senza chiamare il programma).
import {records,format} from '../dati.js';
import {h} from '../ui.js';

const NS='http://www.w3.org/2000/svg',PASSI=[.25,.5,1,2,2.5,5,10,20,50];
const el=(padre,tag,a)=>{const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);padre.append(e);return e};
const svg=(cls,box)=>{const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',box);s.setAttribute('preserveAspectRatio','none');s.setAttribute('class',cls);s.setAttribute('aria-hidden','true');return s};
const pct=(v,cifre=1)=>format(v,cifre,true)+'%',giorno=iso=>Number(iso.slice(8))+' '+['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'][iso.slice(5,7)-1];

/** Le etichette in fondo alle righe non si coprono: si spostano in su e in giù il meno possibile, e un filo le unisce alla loro riga. Misure in percento dell'altezza. */
function scosta(punti,passo){
 const p=punti.map((y,i)=>({i,y,v:y})).sort((a,b)=>a.y-b.y);
 for(let giro=0;giro<60;giro++){let mosse=false;
  for(let k=1;k<p.length;k++){const manca=passo-(p[k].v-p[k-1].v);if(manca>.01){p[k].v+=manca/2;p[k-1].v-=manca/2;mosse=true}}
  if(p[0].v<passo/2){p[0].v=passo/2;mosse=true}if(p.at(-1).v>100-passo/2){p.at(-1).v=100-passo/2;mosse=true}
  if(!mosse)break;
 }
 const out=[];for(const x of p)out[x.i]=x.v;return out;
}

/** g: {titolo, didascalia, date: [vigilia, sedute…], linee: [{id, nome, tipo, valori}]}; la prima riga è chi ha vinto il mese. */
export function grafico(g){
 const linee=records(g.linee),n=g.date.length,tutti=linee.flatMap(l=>l.valori);let lo=Math.min(0,...tutti),hi=Math.max(0,...tutti);
 const passo=PASSI.find(p=>(hi-lo)/p<=4.6)||100,aria=(hi-lo||1)*.05;lo-=aria;hi+=aria;
 const X=i=>i/(n-1)*100,Y=v=>(hi-v)/(hi-lo)*100,campo=h('div','gz-campo'),scala=h('div','gz-scala'),piano=svg('gz-linee','0 0 100 100'),fili=svg('gz-fili','0 0 10 100'),nomi=h('div','gz-nomi');
 for(let v=Math.ceil(lo/passo)*passo;v<=hi;v+=passo){v=Math.abs(v)<1e-9?0:v;const y=Y(v).toFixed(2)+'%',t=h('span','gz-tacca'+(v?'':' is-zero')),n=h('span',null,v?pct(v,2):'0%');t.style.top=n.style.top=y;campo.append(t);scala.append(n)}
 // le altre AI hanno sempre lo stesso tratto, qualunque sia la classifica: pieno, grigio, sottile
 const altre=linee.filter((l,i)=>i&&l.tipo==='ai').sort((a,b)=>a.id.localeCompare(b.id)),tratto=(l,i)=>!i?'is-prima':l.tipo==='benchmark'?'is-indice':l.tipo==='casuale'?'is-scimmia':'is-altra-'+(altre.indexOf(l)+1);
 [...linee.keys()].reverse().forEach(i=>{const l=linee[i],d='M'+l.valori.map((v,k)=>X(k).toFixed(2)+' '+Y(v).toFixed(2)).join('L');
  if(!i)el(piano,'path',{d,class:'gz-tratto is-sotto','vector-effect':'non-scaling-stroke'});el(piano,'path',{d,class:'gz-tratto '+tratto(l,i),'vector-effect':'non-scaling-stroke'})});
 const vere=linee.map(l=>Y(l.valori.at(-1))),posti=scosta(vere,10.5);
 linee.forEach((l,i)=>{
  el(fili,'path',{d:`M0 ${vere[i].toFixed(2)}L3 ${vere[i].toFixed(2)}L7 ${posti[i].toFixed(2)}L10 ${posti[i].toFixed(2)}`,class:'gz-filo','vector-effect':'non-scaling-stroke'});
  const e=h('span','gz-capo'+(i?'':' is-prima'),h('span','gz-chiave '+tratto(l,i)),h('span',null,l.nome+' '),h('b',null,pct(l.valori.at(-1))));e.style.top=posti[i].toFixed(2)+'%';nomi.append(e);
 });
 campo.append(piano);
 const asse=h('div','gz-asse');for(const i of [...new Set([1,Math.round(n/2),n-1])]){const s=h('span',null,giorno(g.date[i]));s.style.left=X(i).toFixed(2)+'%';if(i===n-1)s.className='is-fine';asse.append(s)}
 const area=h('div','gz-grafico-area',scala,campo,fili,nomi,asse);
 area.setAttribute('role','img');area.setAttribute('aria-label',g.titolo+'. A fine mese: '+linee.map(l=>l.nome+' '+pct(l.valori.at(-1))).join(', ')+'.');
 return h('figure','gz-grafico',h('h3','gz-nome',g.titolo),area,h('figcaption',null,g.didascalia));
}
