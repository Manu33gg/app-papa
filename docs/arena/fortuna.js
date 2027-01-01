// «Bravura o fortuna?»: mille scimmie che comprano e vendono a caso e, in mezzo a loro, le quattro AI. I numeri li calcola il programma della
// gara una volta al giorno, dopo la chiusura (arena/fortuna.py e arena/bravura.py), e stanno in data/arena/fortuna.json.
// Questo file e i suoi dati si caricano solo quando si apre «Mesi» o la scheda di un conto. Se i dati mancano, il riquadro non compare.
import {records,list,num,str,format,pct,date,dash,perSoldi} from './dati.js';
import {h,svg,icona,tag,details,signOf,swatch,empty} from './ui.js';
import {source,localURL,fixture,fetchData} from './sorgente.js';

const NS='http://www.w3.org/2000/svg',el=(t,a={},testo)=>{const e=document.createElementNS(NS,t);for(const [k,v] of Object.entries(a))e.setAttribute(k,String(v));if(testo!==undefined)e.textContent=testo;return e};
const DADO='M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01';
const n0=v=>format(v,0),suMille=(v,f,cosa='')=>n0(v)+cosa+' su '+n0(f.scimmie),punti=v=>format(v,2,true,2)+' punti';
const nomeDi=p=>p._index?'Indice':p._label,soggetto=p=>p._index?'l’Indice':p.tipo==='casuale'?'la nostra Scimmia':p.tipo==='squadra'?'la Squadra':p._label;
/** Le frasi che arrivano già scritte dal programma (arena/fortuna.py e bravura.py): apostrofi giusti e «giornata» al posto di «seduta», come nel resto dell'app. */
const bello=t=>str(t,'').replace(/'/g,'’').replace(/\bseduta\b/g,'giornata').replace(/\bsedute\b/g,'giornate');
const giornate=n=>n===1?'una giornata':n0(n)+' giornate';
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1);
const nomeAi=p=>{const e=h('span','tt-name',nomeDi(p));e.style.setProperty('--c',p._index?'#cbd5e1':p._line||'#99aaa6');return e};
/** «85 volte su 100», «meno di 1 volta su 100»: arrotondato ai cinque, perché la precisione qui sarebbe finta. */
export function volte(v){const x=num(v);if(x===null)return dash;if(x<1)return 'meno di 1 volta su 100';const r=x<10?Math.round(x):Math.min(99,Math.round(x/5)*5);return r+(r===1?' volta':' volte')+' su 100'}

// ---- i dati: si rileggono quando cambiano i conti; intanto valgono gli ultimi letti e, senza rete, la copia che sta dentro l'app
let ultimi=null,chiave=null,attesa=null;
async function prendi(){
 for(const da of ultimi||source.href===localURL.href?[source]:[source,localURL])try{return (await fetchData(new URL('fortuna.json',da))).j}catch{}
 return ultimi;
}
function leggi(data){
 const k=str(data?.aggiornato,'');
 if(!attesa||chiave!==k){chiave=k;attesa=prendi().then(f=>{if(!f)attesa=null;return ultimi=f})}      // se non c'era niente, alla prossima si riprova
 return attesa;
}
/** La parte di quella sfida, solo se i dati sono della gara in corso. */
const sfidaDi=(f,l,data)=>f?.versione===2&&num(f.scimmie)>0&&f.inizio===data?.inizio?records(f.sfide).find(s=>s.id===l.id)||null:null;

// ---- i disegni si fanno quando il riquadro è già nella pagina (serve la sua larghezza) e si rifanno se cambiano larghezza, testo o contrasto
let daFare=[];
function disegno(posto,fai){
 const d={rifai(){}};
 daFare.push(()=>{
  let largo=0,f=0;
  const ora=()=>{if(!posto.isConnected){ro.disconnect();document.removeEventListener('arena:aspetto',ancora);return}const w=posto.clientWidth;if(w&&Math.abs(w-largo)>1){largo=w;fai(w)}};
  const dopo=()=>{cancelAnimationFrame(f);f=requestAnimationFrame(ora)},ancora=()=>{largo=0;dopo()},ro=new ResizeObserver(dopo);
  ora();ro.observe(posto);document.addEventListener('arena:aspetto',ancora);document.fonts?.ready.then(()=>{if(largo)d.rifai()});
  d.rifai=()=>{largo=0;ora()};
 });
 return d;
}
/** Riempie il posto lasciato vuoto nella pagina: tutto il riquadro per «Mesi», quello di un conto solo nella sua scheda. */
export async function riempi(posto,l,players,data,p=null){
 if(fixture)return;
 const metti=f=>{const s=sfidaDi(f,l,data);if(!s)return;
  daFare=[];const pezzi=(p?unConto(f,s,l,players,p):tutti(f,s,l,players)).filter(Boolean);if(!pezzi.length||!posto.isConnected)return;
  posto.replaceChildren(...pezzi);posto.hidden=false;for(const fai of daFare)fai();daFare=[]};
 const prima=ultimi;if(prima)metti(prima);
 const f=await leggi(data);if(f&&f!==prima)metti(f);
}

const riquadro=(nome,segno,sotto)=>h('section','panel fort-panel',h('div','panel-header',h('div','panel-head-text',
 h('h2','panel-title',h('span','title-icon',segno===DADO?svg('prev-icon fort-dado','0 0 24 24',DADO):icona(segno)),h('span',null,nome)),sotto?h('p','panel-sub',sotto):null)));
const rem=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)||18;
const altoContrasto=()=>document.documentElement.dataset.contrast==='high';
let tela;const largoTesto=(t,font)=>{tela??=document.createElement('canvas').getContext('2d');tela.font=font;return tela.measureText(t).width};
/** Sposta le etichette quanto basta perché non si tocchino, restando il più vicino possibile al loro punto. */
export function stendi(punti,larghi,W,aria=6){
 const c=[...punti];
 for(let k=0;k<400;k++){let fermo=true;
  for(let i=1;i<c.length;i++){const d=(larghi[i-1]+larghi[i])/2+aria-(c[i]-c[i-1]);if(d>.25){c[i-1]-=d/2;c[i]+=d/2;fermo=false}}
  for(let i=0;i<c.length;i++)c[i]=Math.max(larghi[i]/2,Math.min(W-larghi[i]/2,c[i]));
  if(fermo)break}
 return c;
}
/** Tacche tonde per un asse: [-4,-2,0,2,4] in punti percentuali. */
export function tacche(lo,hi,quante){const g=(hi-lo)/Math.max(1,quante),m=10**Math.floor(Math.log10(g)),passo=[1,2,5,10].map(x=>x*m).find(x=>x>=g*.8)||10*m,out=[];for(let v=Math.ceil(lo/passo)*passo;v<=hi+1e-9;v+=passo)out.push(Math.round(v*100)/100+0);return out}
/** Quanti puntini per colonna: la grandezza più comoda che sta nell'altezza data. Le scimmie arrivano in ordine di guadagno. */
export function colonne(valori,lo,hi,W,alto){
 for(let passo=9;passo>=2.5;passo-=.25){
  const n=Math.floor(W/passo),col=valori.map(v=>Math.min(n-1,Math.max(0,Math.floor((v-lo)/(hi-lo)*n)))),pila=new Array(n).fill(0),posti=col.map(c=>pila[c]++);
  if(Math.max(...pila)*passo<=alto||passo<=2.5)return {passo,n,col,posti,alta:Math.max(...pila)*passo};
 }
}

/** La nuvola: un puntino per scimmia, più a destra chi ha guadagnato di più. Sopra i nomi delle AI, ognuno collegato al suo posto; sotto l'Indice e la nostra Scimmia. */
function nuvola(f,s,players,sopra,sotto,l){
 const chi=id=>players.find(p=>p.id===id),conto=id=>s.conti[id],N=f.scimmie,valori=list(s.nuvola).map(v=>num(v)/100);
 const pin=sopra.filter(id=>chi(id)&&conto(id)).map(id=>({id,p:chi(id),x:num(conto(id).rendimento),n:num(conto(id).battute)})).sort((a,b)=>a.x-b.x),piedi=sotto.filter(id=>chi(id)&&conto(id)).map(id=>({id,p:chi(id),x:num(conto(id).rendimento),n:num(conto(id).battute)}));
 const box=h('div','chart-stage fort-stage'),didascalia=h('p','hint fort-didascalia'),indice=piedi.find(x=>x.p._index)||pin.find(x=>x.p._index);
 let acceso=pin.length===1&&!pin[0].p._index?pin[0].id:null,mira=null;
 const parole=()=>{
  if(mira!==null){const sottoDi=valori.filter(v=>v<mira).length;return [h('b',null,'A '+pct(mira)),': '+n0(sottoDi)+' scimmie hanno guadagnato di meno, '+n0(N-sottoDi)+' di più.']}
  const x=pin.find(y=>y.id===acceso);
  if(x)return x.n<2?[soggetto(x.p).replace(/^./,c=>c.toUpperCase())+(x.n?' ha battuto una scimmia sola.':' non ha battuto nessuna scimmia.')]:['Accese le ',h('b',null,n0(x.n)),' scimmie che '+soggetto(x.p)+' ha battuto; '+(N===x.n?'nessuna ha':n0(N-x.n)+(N-x.n===1?' ha':' hanno'))+' fatto meglio.'];
  return ['Ogni puntino è una scimmia: più è a destra, più ha guadagnato. ',...(pin.length>1?['Sotto ogni nome, quante ne ha battute. ']:[]),...(!indice||num(s.battono_indice)===null?[]:s.battono_indice===0?['Nessuna batte l’Indice. ']:s.battono_indice===1?['Più chiara l’unica che batte l’Indice. ']:['Più chiare le ',h('b',null,n0(s.battono_indice)),' che battono l’Indice. ']),pin.length>1?'Tocca un nome per accendere le sue.':''];
 };
 const dici=()=>didascalia.replaceChildren(...parole().map(x=>x instanceof Node?x:document.createTextNode(x)));
 box.tabIndex=0;box.setAttribute('role','group');
 box.setAttribute('aria-label','La nuvola delle '+n0(N)+' scimmie, dal guadagno più basso al più alto. '+[...pin,...piedi].map(x=>nomeDi(x.p)+' ne ha battute '+n0(x.n)).join(', ')+'. Con le frecce si legge un punto alla volta.');
 const disegnata=disegno(box,()=>{
  const r=rem(),stile=getComputedStyle(box),W=Math.floor(box.clientWidth-parseFloat(stile.paddingLeft)-parseFloat(stile.paddingRight)),largo=W>=620;
  const marchi=[...pin,...piedi].map(x=>x.x),min=Math.min(valori[0],...marchi),max=Math.max(valori.at(-1),...marchi),aria=(max-min)*.015||.5,lo=min-aria,hi=max+aria,dove=v=>(v-lo)/(hi-lo)*W;
  const altoNomi=pin.length?Math.max(48,r*2.75):0,fili=pin.length?r*1.5:8,altoCollina=largo?230:190,c=colonne(valori,lo,hi,W,altoCollina),cima=altoNomi+fili,base=cima+Math.max(c.alta,60)+6,fs=Math.max(11,r*.68),rigaAsse=base+fs+9,altoPiede=r*1.35;
  const H=Math.ceil(rigaAsse+8+piedi.length*altoPiede),x0=(W-c.n*c.passo)/2,g=el('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,'aria-hidden':'true',class:'fort-svg'});
  // i puntini: tratti lunghi zero con la punta tonda, tutti in due disegni soli (accesi e spenti)
  const scelto=pin.find(x=>x.id===acceso),battute=scelto?scelto.n:indice?indice.n:N,punto=i=>'M'+(x0+(c.col[i]+.5)*c.passo).toFixed(1)+' '+(base-6-(c.posti[i]+.5)*c.passo).toFixed(1)+'h0';
  const prima=[],dopo=[];for(let i=0;i<valori.length;i++)(i<battute?prima:dopo).push(punto(i));
  const puntini=(d,cls)=>el('path',{d:d.join(''),class:cls,'stroke-width':(c.passo*.78).toFixed(2)}),luce=scelto?prima:dopo,ombra=scelto?dopo:prima;
  g.append(puntini(ombra,'fort-spente'),puntini(luce,'fort-accese'));if(scelto)g.lastChild.style.stroke=scelto.p._line;
  // l'asse
  g.append(el('line',{x1:0,x2:W,y1:base,y2:base,class:'fort-asse'}));
  // l'indice, tratteggiato, e la nostra Scimmia: scendono fino alla loro etichetta
  const filiSotto=piedi.map((x,i)=>{const X=dove(x.x).toFixed(1),y=rigaAsse+8+i*altoPiede;return [el('line',{x1:X,x2:X,y1:x.p._index?cima-2:base,y2:y+2,class:'fort-filo'+(x.p._index?' is-indice':''),style:x.p._index?'':'stroke:'+x.p._line}),x.p._index?null:el('circle',{cx:X,cy:base,r:4.5,fill:x.p._line,class:'fort-perno'})].filter(Boolean)});
  for(const t of tacche(lo,hi,Math.min(12,Math.max(3,Math.floor(W/(fs*3.7)))))){const X=dove(t),m=fs*1.5;g.append(el('line',{x1:X.toFixed(1),x2:X.toFixed(1),y1:base,y2:base+5,class:'fort-asse'}));if(X>m&&X<W-m)g.append(el('text',{x:X.toFixed(1),y:rigaAsse,'font-size':fs,'text-anchor':'middle',class:'fort-tacca'+(t===0?' is-zero':'')},(t>0?'+':'')+format(t,2)+'%'))}
  // i nomi, stesi perché non si tocchino, e i fili fino al loro posto
  const f1='700 '+(r*.86)+'px Outfit',stretti=pin.map(x=>Math.max(44,largoTesto(nomeDi(x.p),f1)+10,largoTesto(n0(x.n),'700 '+(r*.86)+'px "JetBrains Mono"')+8)),centri=stendi(pin.map(x=>dove(x.x)),stretti,W,2);
  const bottoni=pin.map((x,i)=>{
   const X=dove(x.x),C=centri[i],y0=altoNomi-2,y1=cima+4;
   g.append(el('path',{d:`M${C.toFixed(1)} ${y0}C${C.toFixed(1)} ${(y0+fili*.6).toFixed(1)} ${X.toFixed(1)} ${(y1-fili*.6).toFixed(1)} ${X.toFixed(1)} ${y1}V${base}`,class:'fort-filo',style:'stroke:'+(x.p._index?'#cbd5e1':x.p._line)}),el('circle',{cx:X.toFixed(1),cy:base,r:x.id===acceso?6.5:5.5,fill:x.p._index?'#cbd5e1':x.p._line,class:'fort-perno'}));
   const b=h(pin.length>1?'button':'span','fort-nome',h('b',null,nomeDi(x.p)),' ',h('span','num',n0(x.n)));b.style.left=(parseFloat(stile.paddingLeft)+C)+'px';b.style.width=stretti[i]+'px';b.style.setProperty('--c',x.p._index?'#cbd5e1':x.p._line);
   if(b.tagName==='BUTTON'){b.type='button';b.dataset.id=x.id;b.setAttribute('aria-pressed',String(x.id===acceso));b.setAttribute('aria-label',nomeDi(x.p)+' '+n0(x.n)+' scimmie battute su '+n0(N)+'. Tocca per accenderle.');b.onclick=()=>{acceso=acceso===x.id?null:x.id;mira=null;disegnata.rifai();box.querySelector(`[data-id="${CSS.escape(x.id)}"]`)?.focus({preventScroll:true})}}
   return b});
  g.append(...filiSotto.flat());for(const t of g.querySelectorAll('.fort-tacca'))g.append(t);     // i numeri dell'asse restano sopra i fili
  const righe=piedi.map((x,i)=>{const e=h('span','fort-piede',h('b',null,x.p._index?'Indice':soggetto(x.p)),' ',h('span','num',n0(x.n))),w=largoTesto((x.p._index?'Indice':soggetto(x.p))+' '+n0(x.n),'700 '+(r*.78)+'px "JetBrains Mono"');
   e.style.left=(parseFloat(stile.paddingLeft)+Math.max(w/2,Math.min(W-w/2,dove(x.x))))+'px';e.style.top=(parseFloat(stile.paddingTop)+rigaAsse+8+i*altoPiede)+'px';return e});
  // il dito o il mouse: quante scimmie stanno sotto e sopra quel punto
  const linea=el('line',{y1:cima,y2:base,class:'fort-mira'}),segna=()=>{linea.style.display=mira===null?'none':'';if(mira!==null){linea.setAttribute('x1',dove(mira).toFixed(1));linea.setAttribute('x2',dove(mira).toFixed(1))}dici()};
  const zona=el('rect',{x:0,y:cima,width:W,height:base-cima,fill:'transparent',style:'cursor:crosshair'}),leggiPunto=e=>{const q=g.getBoundingClientRect();if(!q.width)return;mira=Math.round((lo+Math.max(0,Math.min(1,(e.clientX-q.left)/q.width))*(hi-lo))*10)/10;segna()};
  g.append(linea,zona);zona.addEventListener('pointerdown',leggiPunto);zona.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)leggiPunto(e)});zona.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){mira=null;segna()}});
  box.onkeydown=e=>{if(e.target!==box||!['ArrowLeft','ArrowRight','Escape'].includes(e.key))return;e.preventDefault();const passo=(hi-lo)/40;mira=e.key==='Escape'?null:Math.round(Math.max(lo,Math.min(hi,(mira??0)+(e.key==='ArrowLeft'?-passo:passo)))*10)/10;segna()};
  box.replaceChildren(g,...bottoni,...righe);segna();
 });
 const sotto_=h('figcaption',null,didascalia);sotto_.setAttribute('aria-live','polite');
 return h('figure','fort-figura',box,sotto_);
}

/** Il posto di ogni conto fra le scimmie, giorno per giorno. L'Indice è tratteggiato, come negli altri grafici. */
function giornoPerGiorno(f,s,players,chi){
 const date_=list(s.giorni?.date),serie=chi.map(id=>({p:players.find(p=>p.id===id),v:list(s.giorni?.battute?.[id]).map(num)})).filter(x=>x.p&&x.v.some(v=>v!==null));
 if(date_.length<3||!serie.length)return null;
 const lettura=h('div','chart-readout'),box=h('div','chart-stage'),N=f.scimmie,ultimo=date_.length-1;let mira=null;
 box.tabIndex=0;box.setAttribute('role','group');box.setAttribute('aria-label','Il posto fra le scimmie giorno per giorno. Con le frecce si scorrono i giorni.');
 const dici=()=>{const i=mira??ultimo;lettura.replaceChildren(h('div','readout-top',h('span','readout-date',date(date_[i],'long')),h('span','readout-hint',mira===null?'Scimmie battute su '+n0(N)+' · tocca il grafico':'Valori del giorno scelto')),
  h('div','readout-items',serie.map(x=>({x,v:x.v[i]})).filter(y=>y.v!==null&&y.v!==undefined).sort((a,b)=>b.v-a.v).map(({x,v})=>{const d=h('span','readout-dot'+(x.p._index?' is-dashed':''));if(!x.p._index)d.style.background=x.p._line;return h('span','readout-chip',d,h('span','readout-name',nomeDi(x.p)),h('span','readout-val',n0(v)))})))};
 disegno(box,()=>{
  const st=getComputedStyle(box),W=Math.floor(box.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight)),r=rem(),fs=Math.max(11,r*.68),largo=W>=620,H=largo?300:240,hc=altoContrasto(),fn='700 '+fs+'px "Plus Jakarta Sans"';
  const destra=Math.ceil(Math.max(...serie.map(x=>largoTesto(nomeDi(x.p),fn)))+14),su=12,giu=fs+16,sx=Math.ceil(n0(N).length*fs*.62+11),x=i=>sx+i/ultimo*(W-sx-destra),y=v=>su+(1-v/N)*(H-su-giu);
  const g=el('svg',{viewBox:`0 0 ${W} ${H}`,width:W,height:H,class:'arena-chart','aria-hidden':'true'});
  for(const t of [0,.25,.5,.75,1])g.append(el('line',{x1:sx,x2:W-destra,y1:y(t*N).toFixed(1),y2:y(t*N).toFixed(1),class:'fort-griglia'+(t===.5?' is-mezzo':'')}),el('text',{x:sx-7,y:(y(t*N)+fs*.35).toFixed(1),'font-size':fs,'text-anchor':'end',class:'fort-tacca'},n0(t*N)));
  const giorni=new Set([0,ultimo]),quanti=Math.min(date_.length,largo?6:Math.max(2,Math.floor((W-sx-destra)/(fs*5.5))));for(let k=1;k<quanti-1;k++)giorni.add(Math.round(k/(quanti-1)*ultimo));
  for(const i of [...giorni].sort((a,b)=>a-b))g.append(el('text',{x:x(i).toFixed(1),y:H-5,'font-size':fs,'text-anchor':i===0?'start':i===ultimo?'end':'middle',class:'fort-tacca'},date(date_[i],'short')));
  for(const s_ of [...serie].sort((a,b)=>(a.p._index?1:0)-(b.p._index?1:0))){let d='',via=false;s_.v.forEach((v,i)=>{if(v===null){via=false;return}d+=(via?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1);via=true});
   g.append(el('path',{d,fill:'none',stroke:s_.p._index?'#cbd5e1':s_.p._line,'stroke-width':(s_.p._index?2.6:2.2)+(hc?.8:0),'stroke-linecap':'round','stroke-linejoin':'round',...(s_.p._index?{'stroke-dasharray':'7 5'}:{})}))}
  // i nomi in fondo alle righe, staccati se si toccano, con un filo se si sono spostati
  const fine=serie.filter(q=>q.v[ultimo]!==null&&q.v[ultimo]!==undefined).map(q=>({q,y:y(q.v[ultimo])})).sort((a,b)=>a.y-b.y),posti=stendi(fine.map(q=>q.y),fine.map(()=>fs+1),H-giu+fs,1);
  fine.forEach((q,i)=>{const X=x(ultimo),col=q.q.p._index?'#cbd5e1':q.q.p._line;g.append(el('path',{d:`M${X.toFixed(1)} ${q.y.toFixed(1)}L${(X+9).toFixed(1)} ${posti[i].toFixed(1)}`,stroke:col,'stroke-width':1.2,fill:'none'}),el('circle',{cx:X.toFixed(1),cy:q.y.toFixed(1),r:4,fill:col,class:'fort-perno'}),el('text',{x:(X+12).toFixed(1),y:(posti[i]+fs*.35).toFixed(1),'font-size':fs,class:'fort-etichetta'},nomeDi(q.q.p)))});
  const linea=el('line',{y1:su,y2:H-giu,class:'fort-mira'}),segna=()=>{linea.style.display=mira===null?'none':'';if(mira!==null){linea.setAttribute('x1',x(mira));linea.setAttribute('x2',x(mira))}dici()};
  const zona=el('rect',{x:sx,y:su,width:Math.max(1,W-sx-destra),height:H-su-giu,fill:'transparent',style:'cursor:crosshair'}),leggiGiorno=e=>{const q=g.getBoundingClientRect();if(q.width){mira=Math.round(Math.max(0,Math.min(1,((e.clientX-q.left)/q.width*W-sx)/(W-sx-destra)))*ultimo);segna()}};
  g.append(linea,zona);zona.addEventListener('pointerdown',leggiGiorno);zona.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)leggiGiorno(e)});zona.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){mira=null;segna()}});
  box.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Escape'].includes(e.key))return;e.preventDefault();mira=e.key==='Escape'?null:Math.max(0,Math.min(ultimo,(mira??ultimo)+(e.key==='ArrowLeft'?-1:1)));segna()};
  box.replaceChildren(g);segna();
 });
 return h('div','fort-giorni',lettura,box);
}

/** Una frase sul grafico dei giorni: se le righe vanno tutte con l'Indice conta la borsa, non le scelte. */
function comeVanno(s,ai){
 const b=s.giorni?.battute||{},i=list(b.indice).map(num),legame=v=>{const c=v.map((x,k)=>[num(x),i[k]]).filter(([x,y])=>x!==null&&y!==null),n=c.length;if(n<5)return null;const mx=c.reduce((a,x)=>a+x[0],0)/n,my=c.reduce((a,x)=>a+x[1],0)/n,sxy=c.reduce((a,x)=>a+(x[0]-mx)*(x[1]-my),0),sx=c.reduce((a,x)=>a+(x[0]-mx)**2,0),sy=c.reduce((a,x)=>a+(x[1]-my)**2,0);return sx&&sy?sxy/Math.sqrt(sx*sy):null};
 const r=ai.map(id=>legame(list(b[id]))).filter(x=>x!==null),noti=i.filter(x=>x!==null),estremi=noti.length>2?' L’Indice, che non fa niente, un giorno batteva '+n0(Math.min(...noti))+' scimmie e un altro '+n0(Math.max(...noti))+'.':'';
 return (r.length&&r.reduce((a,x)=>a+x,0)/r.length>.6?'Le righe vanno su e giù quasi insieme: contano i giorni della borsa più delle scelte.':'Più una riga è in alto, più scimmie aveva battuto quella sera.')+estremi;
}
/** «L'Indice non sceglie niente e batte 803 scimmie»: perché battere le scimmie non basta. */
function notaIndice(f,s){
 const b=num(s.conti?.indice?.battute),fermi=Math.round((num(s.fermi_pct)||0)/10);if(b===null||!fermi)return null;
 const tengono='le scimmie tengono fermi in media '+fermi+' euro su 10, e quando la borsa ';
 return h('p','note',h('b',null,'Il numero da superare è quello dell’Indice.'),' Non sceglie niente, eppure ne batte '+n0(b)+': '+tengono+(b*2>=f.scimmie?'sale restano indietro.':'scende perdono meno.'));
}
/** Quante volte un conto si muove più di una scimmia, da un giorno all'altro. */
const rischio=(s,id)=>{const suo=num(s.conti?.[id]?.movimento),loro=num(s.movimento);return suo!==null&&loro>0?suo/loro:0};
const RISCHIA=2.5;
/** Con la leva o con pochi titoli si finisce in cima o in fondo alle scimmie per quanto si rischia, non per quanto si è bravi: va detto. */
function notaRischio(s,players,chi){
 const x=chi.map(id=>({p:players.find(p=>p.id===id),v:rischio(s,id)})).filter(x=>x.p&&x.v>=RISCHIA).sort((a,b)=>b.v-a.v);if(!x.length)return null;
 return h('p','note',h('b',null,'Qui conta quanto si rischia.'),' Da un giorno all’altro '+elenco(x.map((y,i)=>(i?'quello':'il conto')+' di '+nomeDi(y.p)+(i?' ':' si muove ')+n0(y.v)+(i?'':' volte quello di una scimmia')))+'. Chi rischia tanto finisce facilmente in cima o in fondo, anche senza bravura.');
}
/** Una corsia per AI: quanti dei suoi mille sosia ha battuto. In mezzo sta chi sceglie come viene, la riga d'oro segna la soglia dei 950. */
function corsieSosia(f,s,players,chi){
 const righe=chi.map(id=>({p:players.find(p=>p.id===id),n:num(s.conti[id]?.sosia)})).filter(x=>x.p&&x.n!==null).sort((a,b)=>b.n-a.n);if(!righe.length)return null;
 const box=h('div','fort-corsie');
 for(const x of righe){const riga=h('div','tt-lane fort-corsia',nomeAi(x.p),h('b','tt-tip',n0(x.n)),h('span','tt-line',h('i','tt-mark')));riga.style.setProperty('--at',Math.max(1,Math.min(99,x.n/f.scimmie*100)).toFixed(1)+'%');riga.style.setProperty('--real','95%');riga.style.setProperty('--c',x.p._line);
  riga.setAttribute('role','img');riga.setAttribute('aria-label',nomeDi(x.p)+': ha battuto '+suMille(x.n,f)+' sosia');box.append(riga)}
 box.append(h('div','fort-scala',h('span',null,'0'),h('span',null,'a caso'),h('span',null,n0(f.scimmie))));
 return box;
}
const GIUDIZI={presto:['Non si può dire',''],pari:['Non si vede differenza',''],aiuta:['Ha aiutato','is-good'],pesa:['Pesa','is-warn']};
// le righe aperte restano aperte quando la pagina si ridisegna con i dati nuovi
const aperte=new Set();
function apribile(id,testa,...dentro){const d=details(id,testa,...dentro);d.open=aperte.has(id);d.addEventListener('toggle',()=>d.open?aperte.add(id):d.isConnected&&aperte.delete(id));return d}
/** Una riga per domanda, con il giudizio già in vista; i numeri si aprono toccandola. */
function cheCosaHaReso(s){
 const righe=records(s.reso);if(!righe.length)return null;
 return h('div','fort-reso',righe.map(r=>{const [t,c]=GIUDIZI[r.esito]||GIUDIZI.presto;return apribile('fort-'+str(r.titolo).toLowerCase().replace(/\W+/g,'-'),h('span','fort-reso-testa',h('b',null,str(r.titolo)),' ',tag(t,c)),h('p',null,bello(r.testo)))}));
}
function tabella(teste,righe){
 const t=h('table','tt-table fort-tabella'),tr=t.createTHead().insertRow(),body=t.createTBody();
 teste.forEach((x,i)=>{const th=h('th',i?'is-num':'',x);th.scope='col';tr.append(th)});
 for(const [prima,...altre] of righe){const r=body.insertRow(),th=h('th',null,...[prima].flat());th.scope='row';r.append(th,...altre.map(v=>h('td','is-num',v)))}
 return t;
}
// ---- lo scettico: parte con 1 gettone e ogni sera ne punta una parte sull'AI contro l'indice; a 20 la bravura è provata (arena/bravura.py)
const PROVA=20;
/** «0,7 gettoni», «più di 1.000 gettoni». */
export function quantiGettoni(v){if(v>1000)return 'più di '+n0(1000)+' gettoni';if(v<.1)return 'quasi zero gettoni';const t=format(v,v<10?1:0);return t+(t==='1'?' gettone':' gettoni')}
/** Venti posti da riempire: quelli pieni sono i gettoni che ha adesso. */
function gettoni(v,colore){
 const g=h('div','fort-gettoni');g.style.setProperty('--c',colore);g.setAttribute('aria-hidden','true');
 for(let i=0;i<PROVA;i++){const resto=v-i,e=h('i',resto>=1?'is-pieno':resto>0?'is-mezzo':'');if(resto>0&&resto<1)e.style.setProperty('--pieno',Math.round(resto*100)+'%');g.append(e)}
 return g;
}
/** «ci vuole ancora circa un anno e mezzo», «ci vogliono più di dieci anni». */
export function ciVuole(manca){const t=str(manca,'');return !t?'':(/^circa un/.test(t)?'ci vuole ancora ':t.startsWith('circa')?'ci vogliono ancora ':'ci vogliono ')+t}
const allaPari=c=>Math.abs(num(c.distacco)||0)<.05;
/** A che punto è un'AI, in poche parole: «avanti di 0,60 punti · ancora circa 9 anni». */
function aChePunto(c,soldi){
 const q=format(Math.abs(num(c.distacco)||0),2,false,2)+' punti';
 if(allaPari(c)&&c.esito!=='forte')return 'alla pari con '+(soldi?'le altre':'l’indice');
 if(!c.davanti)return 'indietro di '+q+(c.esito==='forte'||c.esito==='segno'?': troppo per dare la colpa solo alla sfortuna':'');
 return 'avanti di '+q+(c.esito==='forte'?' · bravura provata':c.esito==='segno'?' · ci siamo quasi':c.esito==='presto'?'':' · '+(str(c.manca,'').startsWith('circa')?'ancora ':'')+str(c.manca,''));
}
function scettico(s,l,players,chi){
 const soldi=perSoldi(l),righe=chi.map(id=>({p:players.find(p=>p.id===id),c:s.conti[id]})).filter(x=>x.p&&num(x.c?.scettico)!==null).sort((a,b)=>b.c.scettico-a.c.scettico);if(!righe.length)return null;
 const provate=righe.filter(x=>x.c.davanti&&x.c.esito==='forte'),davanti=righe.filter(x=>x.c.davanti),prima=[...davanti].filter(x=>num(x.c.servono)!==null).sort((a,b)=>a.c.servono-b.c.servono)[0];
 const frase=righe[0].c.esito==='presto'?'Con '+giornate(s.sedute)+' di borsa è troppo presto per dirlo.':provate.length?elenco(provate.map(x=>nomeDi(x.p)))+(provate.length===1?' è arrivata a ':' sono arrivate a ')+PROVA+': la bravura è provata.':!davanti.length?(soldi?'Nessuna AI si stacca dalle altre: ':'Nessuna AI è davanti all’indice: ')+'per ora non c’è bravura da provare.':prima?'Di questo passo la prima a dare la prova sarebbe '+nomeDi(prima.p)+', fra '+str(prima.c.manca)+'.':'Di questo passo non basterebbero dieci anni.';
 const box=h('div','fort-scettici');
 for(const {p,c} of righe){const riga=h('div','fort-scettico',h('div','fort-riga-testa',nomeAi(p),h('b',null,quantiGettoni(c.scettico))),gettoni(c.scettico,p._line),h('small',null,aChePunto(c,soldi)));
  riga.setAttribute('role','img');riga.setAttribute('aria-label',nomeDi(p)+': '+quantiGettoni(c.scettico)+' su '+PROVA+'; '+aChePunto(c,soldi));box.append(riga)}
 return [h('p','prev-lead is-small',frase),box,prima&&!provate.length&&righe[0].c.esito!=='presto'?h('p','hint','Il tempo è solo un’idea: immagina che i giorni visti finora si ripetano uguali.'):null].filter(Boolean);
}
/** Chi era prima fra le AI ogni sera: una riga per AI, piena nelle sere in cui era prima. */
function chiEraPrima(s,players,chi){
 const prima=list(s.testa?.prima),N=prima.length,date_=list(s.giorni?.date);if(N<3||N!==date_.length)return null;
 const cambi=num(s.testa.cambi)||0,sorpassi=num(s.testa.sorpassi)||0,volte_=x=>x===1?'1 volta':n0(x)+' volte',box=h('div','fort-prime');
 const righe=chi.map(id=>({p:players.find(p=>p.id===id),sere:prima.filter(x=>x===id).length,id})).filter(x=>x.p).sort((a,b)=>b.sere-a.sere);
 for(const {p,sere,id} of righe){const striscia=h('div','fort-striscia'),quante=sere?n0(sere)+(sere===1?' sera':' sere'):'mai';striscia.style.setProperty('--c',p._line);
  for(let i=0;i<N;i++){if(prima[i]!==id)continue;let j=i;while(j+1<N&&prima[j+1]===id)j++;const e=h('i');e.style.left=(i/N*100).toFixed(2)+'%';e.style.width=((j-i+1)/N*100).toFixed(2)+'%';striscia.append(e);i=j}
  const riga=h('div','fort-prima',h('div','fort-riga-testa',nomeAi(p),h('b',null,quante)),striscia);riga.setAttribute('role','img');riga.setAttribute('aria-label',nomeDi(p)+': '+(sere?'prima fra le AI '+quante+' su '+n0(N):'mai prima'));box.append(riga)}
 box.append(h('div','fort-riga-testa fort-prime-date',h('span',null,date(date_[0],'short')),h('span',null,date(date_[N-1],'short'))));
 const pan=riquadro('Chi era prima ogni sera','bandiera','In '+n0(N)+' sere '+(cambi?'la prima delle AI è cambiata '+volte_(cambi):'la prima delle AI è sempre stata la stessa')+(sorpassi?', con '+n0(sorpassi)+(sorpassi===1?' sorpasso':' sorpassi')+' in tutto':'')+'. Essere prima oggi non dice chi è più brava.');
 pan.append(box);return pan;
}
function previsioni(f,players){
 const d=f.previsioni,chi=Object.entries(d?.chi||{}).map(([id,v])=>({p:players.find(p=>p.id===id)||null,id,v})).filter(x=>x.p&&x.p.tipo==='ai').sort((a,b)=>b.v.giuste/b.v.giudicate-a.v.giuste/a.v.giudicate);if(!chi.length)return null;
 const g=num(d.giornate)||0,meglio=chi.filter(x=>x.v.giuste>x.v.moneta),battono=chi.filter(x=>x.v.giuste>x.v.sempre_sale),nomi=x=>elenco(x.map(y=>nomeDi(y.p))),prove=chi.map(x=>num(x.v.prove)).filter(x=>x!==null),media=prove.length?Math.max(5,Math.round(prove.reduce((a,b)=>a+b,0)/prove.length/5)*5):null,solite=Math.round(chi.reduce((a,x)=>a+x.v.giudicate,0)/chi.length/10)*10;
 const box=riquadro('Le previsioni contro la moneta','moneta','Quante volte hanno indovinato se un titolo saliva o scendeva, e quante ne avrebbero prese una moneta lanciata in aria e chi dice sempre «sale di poco».');
 box.append(h('p','prev-lead is-small',battono.length===chi.length?'Tutte fanno meglio di chi dice sempre «sale».':battono.length?nomi(battono)+(battono.length===1?' fa':' fanno')+' meglio di chi dice sempre «sale», le altre no.':!meglio.length?'Per ora nessuna fa meglio di una moneta.':(meglio.length===chi.length?'Meglio della moneta':nomi(meglio)+' meglio della moneta')+', ma nessuna fa meglio di chi dice sempre «sale».'));
 box.append(tabella(['AI','Giuste','Moneta','Sempre «sale»'],chi.map(({p,v})=>[nomeAi(p),h('span',null,h('b',null,n0(v.giuste)),' ',h('small',null,'su '+n0(v.giudicate))),n0(v.moneta),h('b',v.sempre_sale>v.giuste?'fort-piu':'',n0(v.sempre_sale))])));
 box.append(h('p','note',h('b',null,'Tante previsioni, poche prove.'),' In un giorno i mercati vanno quasi tutti dalla stessa parte: '+(media?n0(solite)+' previsioni valgono più o meno come '+n0(media)+' lanci di moneta':'le previsioni di un giorno valgono quasi una prova sola')+'. E le giornate giudicate finora sono '+n0(g)+(g<20?': poche per parlare di bravura.':'.')+(num(d.accordo?.su)?' Anche le AI si somigliano: sui mercati uguali per tutte hanno detto la stessa cosa '+n0(d.accordo.uguali)+' volte su '+n0(d.accordo.su)+'.':'')));
 return box;
}
/** Come si fanno i conti, per chi vuole controllare. */
function metodo(f,s,l){
 const soldi=perSoldi(l),metro=soldi?'dalle altre AI':'dall’indice';
 return apribile('fort-metodo','Come abbiamo fatto i conti',h('ul','steps',
  h('li',null,'Ogni scimmia tira i dadi con un numero suo, pubblico: chi vuole può rifare la partita. Per controllo il programma rifà anche la nostra Scimmia, e deve tornare al centesimo.'),
  h('li',null,'I sosia comprano e vendono quando lo fa la loro AI e spendono gli stessi soldi, ma il titolo lo pescano fra quelli del foglio di mercato.'),
  h('li',null,'Lo scettico punta alla pari, e più il distacco '+metro+' di quel giorno è grande, più punta. Se è solo fortuna, a '+PROVA+' gettoni arriva meno di 1 volta su 20, anche guardandolo ogni sera per anni.'),
  h('li',null,'Con quattro AI sotto esame, che almeno una ci arrivi per fortuna può succedere fino a 1 volta su 5: per crederci bisogna vederla brava in più di una sfida.'),
  h('li',null,'Chi rischia di più, se la borsa sale, sembra più bravo di quello che è: lo scettico non se ne accorge.'),
  h('li',null,'Gli acquisti dell’indice stesso non contano: non sono una scelta contro l’indice.'),
  h('li',null,'«Il caso fa distacchi così», nella pagina di ogni AI: si gira a caso il segno del distacco di ogni giorno, tante volte, e si conta quante volte ne viene uno almeno così grande, davanti o dietro.')));
}

/** Tutto il riquadro, per la pagina «Mesi». */
function tutti(f,s,l,players){
 const soldi=perSoldi(l),primo=riquadro('Bravura o fortuna?',DADO,'Mille scimmie giocano come la nostra: comprano e vendono a caso, con le stesse regole, gli stessi prezzi e gli stessi costi.');
 primo.append(h('p','prev-lead is-small',bello(s.risposta)));
 if(s.stato!=='gara'){const prev=previsioni(f,players);return [primo,prev]}
 const ai=players.filter(p=>p.tipo==='ai'&&s.conti[p.id]).map(p=>p.id),q=s.quattro_scimmie,qp=q&&players.find(p=>p.id===q.giocatore);
 primo.append(nuvola(f,s,players,ai,['indice','scimmia'],l));
 const presto=ai.some(id=>s.conti[id].esito==='presto');for(const nota of [notaIndice(f,s),notaRischio(s,players,ai)])if(nota)primo.append(nota);
 if(qp&&!presto)primo.append(h('p','story','Se al posto delle '+(ai.length===4?'quattro':n0(ai.length))+' AI ci fossero '+(ai.length===4?'quattro':n0(ai.length))+' scimmie, la migliore arriverebbe in alto come '+nomeDi(qp)+' '+volte(q.su_100)+'.'));
 primo.append(h('p','hint','Alla chiusura di '+date(s.data,'long').toLowerCase()+', dopo '+giornate(s.sedute)+' di borsa.'),metodo(f,s,l));
 const quando=riquadro('Quanto tempo serve per dirlo?','orologio','Uno scettico parte con 1 gettone e ogni sera ne punta una parte su «oggi l’AI ha battuto '+(soldi?'la media delle altre':'l’indice')+'». Se è solo fortuna, a '+PROVA+' gettoni non arriva quasi mai: se ci arriva, la bravura è provata.');
 quando.append(...scettico(s,l,players,ai)||[]);
 const g=giornoPerGiorno(f,s,players,[...ai,'indice']),giorni=g?riquadro('Il posto fra le scimmie, giorno per giorno','calendario',comeVanno(s,ai)):null;if(giorni)giorni.append(g);
 const scelta=riquadro('Sanno scegliere i titoli?','bersaglio','Per essere giusti ogni AI ha anche mille sosia: comprano e vendono nei suoi stessi momenti e con gli stessi soldi, ma pescano i titoli a caso.');
 const c=corsieSosia(f,s,players,ai),r=cheCosaHaReso(s);
 if(c)scelta.append(h('p','hint','Quanti ne ha battuti ognuna: a metà strada vuol dire scegliere come viene. Dalla riga d’oro, '+n0(f.scimmie*.95)+', si comincia a parlare di bravura.'),c);
 if(r)scelta.append(h('h3',null,'Che cosa ha reso finora'),h('p','hint','Tocca una riga per i numeri.'),r);
 // in vista la risposta e chi era prima; il resto è per chi vuole andare a fondo (un parere di GPT e di Gemini, chiesto il 31 dicembre 2026: a chi non è del mestiere tutti questi numeri insieme pesano)
 const fondo=apribile('fort-tutto','Per chi vuole tutti i numeri',h('div','duo',h('div','stack',scelta),h('div','stack',quando,previsioni(f,players))),...(giorni?[giorni]:[]));fondo.classList.add('fort-tutto');
 return [primo,chiEraPrima(s,players,ai),fondo];
}

/** La risposta su un conto solo. Decide lo scettico; quante volte ci riesce il caso si dice solo quando serve a spiegare. */
function verdetto(c,soldi){
 if(num(c.caso)===null)return '';if(c.esito==='presto')return 'È troppo presto per giudicare.';
 const su=soldi?'Il vantaggio sulle altre':'Il vantaggio sull’Indice',giu=soldi?'Il ritardo dalle altre':'Il ritardo dall’Indice';
 if(c.esito==='forte')return c.davanti?su+' non si spiega più con la fortuna: è bravura.':giu+' non si spiega più con la sfortuna.';
 if(c.esito==='segno')return c.davanti?su+' comincia a essere troppo grande per la sola fortuna.':giu+' comincia a essere troppo grande per la sola sfortuna.';
 return allaPari(c)?'Per ora è alla pari con '+(soldi?'le altre.':'l’Indice.'):(c.davanti?su+' può essere solo fortuna':giu+' può essere solo sfortuna')+(c.caso>=10?': il caso fa distacchi così '+volte(c.caso)+'.':', anche se è grande: non è ancora provato.');
}
/** Il riquadro di un conto solo, per la sua scheda. */
function unConto(f,s,l,players,p){
 const c=s.conti?.[p.id],soldi=perSoldi(l),nome=nomeDi(p),box=riquadro('Bravura o fortuna?',DADO,p.tipo==='casuale'?'La nostra Scimmia in mezzo ad altre mille che giocano a caso come lei.':(p._index?'L’Indice':nome)+' in mezzo a mille scimmie che comprano e vendono a caso, con le stesse regole e gli stessi prezzi.');
 if(s.stato!=='gara'||!c){box.append(h('p','story',bello(s.risposta)));return s.stato==='gara'?[]:[box]}
 const b=num(c.battute),N=f.scimmie,ib=num(s.conti.indice?.battute);
 const quante=b===0?'Tutte le '+n0(N)+' scimmie hanno fatto meglio':'Ha fatto meglio di '+(b===1?'una sola scimmia su '+n0(N):suMille(b,f,' scimmie'));
 const frase=p.tipo==='casuale'?quante+': '+(b>=N*.7?'è stata fortunata.':b<=N*.3?'è stata sfortunata.':'è nella media.'):p._index?'Non sceglie niente. '+quante+'.':quante+(ib!==null?'; l’Indice, che non sceglie niente, ne batte '+n0(ib)+'.':'.');
 box.append(h('p','prev-lead is-small',h('span',null,frase),p.tipo==='ai'||p.tipo==='squadra'?h('span',null,verdetto(c,soldi)):null),
  nuvola(f,s,players,[p.id],p._index?['scimmia']:p.tipo==='casuale'?['indice']:['indice','scimmia'],l));
 const carta=(k,v,x)=>h('div','kpi-card',h('div','kpi-label',k),h('div','kpi-val',h('span','is-word',v)),x?h('div','kpi-help',x):null),carte=[];
 if(num(c.sosia)!==null)carte.push(carta('Sosia battuti',suMille(c.sosia,f),'Comprano e vendono quando lo fa lei, ma pescano i titoli a caso. '+(c.esito==='presto'?'Dopo pochi giorni il numero salta ancora molto.':c.sosia>=N*.95?'A caso ci arriva una su venti: è un buon indizio, se dura.':c.sosia>=N/2?'Più della metà: non basta per dire che sa scegliere.':'Meno della metà: per ora scegliere a caso rendeva di più.')));
 if(num(c.scettico)!==null&&p.tipo==='ai'){const v=carta('Lo scettico',quantiGettoni(c.scettico)+' su '+PROVA,'Parte con 1 gettone e ogni sera ne punta una parte su di lei contro '+(soldi?'la media delle altre':'l’indice')+'. Se arriva a '+PROVA+' la bravura è provata.'+(c.davanti&&c.esito==='caso'&&!allaPari(c)?' Di questo passo '+ciVuole(c.manca)+'.':''));v.querySelector('.kpi-val').after(gettoni(c.scettico,p._line));carte.push(v)}
 if(carte.length)box.append(h('div','kpi-grid fort-carte',carte));
 if(p.tipo==='ai'){const nota=notaRischio(s,players,[p.id]);if(nota)box.append(nota)}
 const m=c.mosse;
 if(m&&(m.compra||m.vendi)){const riga=k=>['1','3','5'].map(q=>m[k]?.[q]?h('span',null,h('b',null,n0(m[k][q].bene)),' ',h('small',null,'su '+n0(m[k][q].mosse))):dash);
  const caso=[['compra','acquisto','acquisti'],['vendi','vendita','vendite']].map(([k,una,tante])=>[num(m[k]?.['5']?.a_caso),una,tante]).filter(x=>x[0]>0).map(([n,una,tante])=>n0(n)+' '+(n===1?una:tante));
  box.append(h('h3',null,'Le sue mosse contro l’indice'),h('p','hint','Quanti acquisti, dopo 1, 3 e 5 giornate di borsa, andavano meglio dell’indice; e quanti titoli venduti erano andati peggio, quindi era giusto venderli.'+(caso.length?' Pescando i titoli a caso, dopo 5 giornate sarebbero stati circa '+elenco(caso)+'.':'')),
   tabella(['Mosse','Dopo 1','Dopo 3','Dopo 5'],[['Acquisti',...riga('compra')],['Vendite',...riga('vendi')]]))}
 const pr=f.previsioni?.chi?.[p.id];
 if(pr&&p.tipo==='ai')box.append(h('p','note',h('b',null,'Le previsioni: '),n0(pr.giuste)+' giuste su '+n0(pr.giudicate)+'. Una moneta ne avrebbe prese '+n0(pr.moneta)+', chi dice sempre «sale» '+n0(pr.sempre_sale)+'.'));
 box.append(h('p','hint','Alla chiusura di '+date(s.data,'long').toLowerCase()+', dopo '+giornate(s.sedute)+' di borsa. Tutte le AI insieme sono nella pagina «Mesi».'));
 return [box];
}
