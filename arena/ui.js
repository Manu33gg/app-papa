// Mattoncini comuni delle pagine (stile «Stadio di notte», disegnato da Gemini).
import {str,num,format,money,pct,points,date,records,dash} from './dati.js';

/** h('div','classe', figli...): crea un elemento; i figli possono essere testi, nodi o liste. */
export function h(tag,cls,...kids){
 const e=document.createElement(tag);if(cls)e.className=cls;
 for(const k of kids.flat(Infinity)){if(k===null||k===undefined||k===false||k==='')continue;e.append(k instanceof Node?k:String(k))}
 return e;
}
export function link(href,cls,...kids){const a=h('a',cls,...kids);a.href=href;return a}
export function button(text,cls,fn){const b=h('button',cls,text);b.type='button';if(fn)b.onclick=fn;return b}
export const signOf=v=>{const n=num(v);return n===null||Math.abs(n)<.005?'is-flat':n>0?'is-pos':'is-neg'};
export const arrow=v=>{const n=num(v);return n===null||Math.abs(n)<.005?'':n>0?'▲ ':'▼ '};
export const idOf=p=>str(p.id,p._key);
export const accountHref=p=>'#conto/'+encodeURIComponent(idOf(p));

// ---- le icone dell'app, tutte dello stesso tratto, e i titoli dei riquadri, tutti fatti allo stesso modo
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
 spade:'M4 4h4l11 11m-3 3 5-5m-3 3 3 3M20 4h-4L5 15m3 3-5-5m3 3-3 3',
 testa:'M9 3h6a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5h-1l-4 3v-3H9a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM8.5 9h7M8.5 12.5h4.5',
 podio:'M9 21V6h6v15M3 21v-9h6M15 14h6v7M2 21h20',linea:'M3 3v18h18M6.5 15l4-5 4 3 6-8',scambio:'M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4',
 bersaglio:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 12h.01',bilancia:'M12 4v16M7.5 20h9M4.5 7h15M4.5 7 2 13a3 3 0 0 0 5 0ZM19.5 7 17 13a3 3 0 0 0 5 0Z',
 radar:'M12 12 19 5M12 3a9 9 0 1 0 9 9M12 7.5a4.5 4.5 0 1 0 4.5 4.5',quadretti:'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',busta:'M3 6h18v12H3ZM3.5 7l8.5 6.5L20.5 7',
 bandiera:'M5 21V4h13l-3 4.5L18 13H5',torta:'M11 4a8.5 8.5 0 1 0 9 9h-9ZM15 3.2A9 9 0 0 1 20.8 9H15Z',lista:'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
 libro:'M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0 0 4h14v-4M9 7.5h7',lucchetto:'M5 11h14v10H5ZM8 11V7a4 4 0 0 1 8 0v4M12 15v2.5',polso:'M2.5 12H7l3-7 4 14 3-7h4.5',
 numeri:'M5 3h14v18H5ZM8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01',orologio:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3.5 2',
 moneta:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M15.5 8.6a4.4 4.4 0 1 0 0 6.8M7.5 11h5.2M7.5 13.2h5.2',
 onda:'M12 2.5v3m-5.5-1 1.4 2.4m9.6-2.4-1.4 2.4M7.5 11.5a4.5 4.5 0 0 1 9 0M2 14.5c2.2-2.2 4.4-2.2 6.6 0s4.5 2.2 6.7 0 4.4-2.2 6.7 0M2 19.5c2.2-2.2 4.4-2.2 6.6 0s4.5 2.2 6.7 0 4.4-2.2 6.7 0'};
export function svg(cls,box,d,extra={}){const s=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path');s.setAttribute('viewBox',box);s.setAttribute('class',cls);s.setAttribute('aria-hidden','true');p.setAttribute('d',d);
 for(const [k,v] of Object.entries(extra))(k==='preserveAspectRatio'?s:p).setAttribute(k,v);s.append(p);return s}
export const icona=nome=>svg('prev-icon','0 0 24 24',ICONE[nome]);
const ICONA_DI=[[/^Classifica/,'podio'],[/^(Andamento|Il conto (contro|e le))/,'linea'],[/^La borsa/,'banca'],[/^(Ultime mosse|Movimenti)/,'scambio'],[/^Colpi/,'bersaglio'],[/^Le mosse/,'bilancia'],[/^La testa/,'testa'],[/^Il radar/,'radar'],
 [/^(Quanto giocano|Il tabellone)/,'quadretti'],[/^(Ordini|L.ultima decisione)/,'busta'],[/^(Come si parte|Tappa per)/,'bandiera'],[/^(Dove investono|Com.è fatto)/,'torta'],[/^Accordi/,'spade'],[/^(I titoli|Titoli)/,'lista'],[/^(Le parole|Regole)/,'libro'],
 [/^La corsa/,'onda'],[/^(Mesi battuti|Tappe vinte)/,'coppa'],[/^Come funziona/,'info'],[/^Controlla/,'lucchetto'],[/^Come sta/,'polso'],[/^I numeri/,'numeri'],[/^Chi fa più/,'moneta'],[/^Promesse/,'bandiera'],[/^Che cosa è cambiato/,'storia']];
/** Il titolo di un riquadro: icona d'oro e nome. L'icona si sceglie dal nome; senza una sua, quella del calendario (i giorni della pagina Giri). */
export function titolo(nome,ico,tag='h2'){return h(tag,'panel-title',h('span','title-icon',icona(ico||(ICONA_DI.find(([r])=>r.test(nome))||[0,'calendario'])[1])),h('span',null,nome))}

export function panel(title,sub,...extra){
 const s=h('section','panel'),head=h('div','panel-header'),text=h('div','panel-head-text',titolo(title));
 if(sub)text.append(h('p','panel-sub',sub));head.append(text,...extra);s.append(head);return s;
}
export function pageTitle(title,kicker,sub){
 const e=h('div','page-title');if(kicker)e.append(h('p','eyebrow',kicker));
 const t=h('h1',null,title);t.tabIndex=-1;e.append(t);if(sub)e.append(h('p','page-sub',sub));return e;
}
export const empty=text=>h('p','empty',text);
export function swatch(p,cls='swatch'){const e=h('span',cls+(p?._index?' is-index':''));if(!p?._index)e.style.background=p?._line||'#99aaa6';e.setAttribute('aria-hidden','true');return e}
export function who(p,cls='who'){return h('span',cls,swatch(p),h('span',null,p._label))}

/** Vero per un valore da scrivere con le cifre a larghezza fissa: «+0,39%», «30.935,54 €». Parole e conteggi («3 su 4») restano nel carattere dei titoli. */
export const cifre=v=>/^[+−-]?[\d.]+(,\d+)?\s?(%|€)?$/.test(typeof v==='string'?v.trim():v?.textContent?.trim()??'');

/** Valore con segno e colore: «metric» è '%', 'pt' o una valuta. */
export function change(value,metric,cls='chg'){
 const n=num(value),text=n===null?dash:metric==='%'?pct(n):metric==='pt'?points(n):(n>0?'+':'')+money(n,metric);
 return h('span',cls+' '+signOf(n),text);
}
/** «▲ 0,40 punti davanti all’indice (+118 €)»: lo scarto dall'indice in punti percentuali e in euro. In «Chi fa più soldi»: quanto manca alla prima. */
export function vsPill(p){
 if(p._soldi){
  if(p._via)return h('span','vs-pill is-ref','Sulla linea di partenza');
  if(p.tipo==='casuale'&&!(p.movimenti||[]).length)return h('span','vs-pill is-ref','Non ha ancora comprato');
  const d=num(p.distacco);if(d===null)return h('span','vs-pill is-ref','—');
  return d<.005?h('span','vs-pill is-first','★ '+(p.tipo==='casuale'?'Davanti a tutte, a caso':'In testa')):h('span','vs-pill is-ref','A ',h('span','num',money(d,p.valuta||'EUR')),' dalla prima');
 }
 if(p._index)return h('span','vs-pill is-ref','Il traguardo');
 const n=num(p._gap);if(n===null)return h('span','vs-pill is-ref','—');
 const e=num(p._gapEuro),even=Math.abs(n)<.005;
 return h('span','vs-pill '+(even?'is-ref':n>0?'is-up':'is-down'),even?'Pari con l’indice':arrow(n)+format(Math.abs(n),2,false,2)+(n>0?' punti davanti all’indice':' punti dietro l’indice'),
  e!==null&&!even?h('span','vs-euro',' ('+(e>0?'+':'')+money(e,p.valuta||'EUR')+')'):null);
}
export function tag(text,kind=''){return h('span','tag '+kind,text)}
export function statusTags(p,giro){
 const box=h('span','tags');
 if(num(p.violazioni)>0)box.append(tag('⚠ '+format(p.violazioni)+(p.violazioni==1?' violazione':' violazioni'),'is-warn'));
 const missed=records(giro?.assenti).some(x=>x.giocatore===p.id);
 if(missed)box.append(tag('Assente in questo giro','is-bad'));
 if(records(p.ordini_in_attesa).length)box.append(tag('Ordini in attesa','is-wait'));
 else if(!missed&&p.ultima_decisione?.ferma){const f=tag('Ferma');f.title='In questo giro è rimasta ferma';box.append(f)}
 return box;
}
export function costante(p){const t=num(p.mesi_totali),w=num(p.mesi_battuti);return !p._index&&t>=3&&w!==null&&w/t>=.6}

/** Mini grafico della curva del conto (in %, dalla partenza). */
export function sparkline(p,capital,w=96,hgt=32){
 const ns='http://www.w3.org/2000/svg',curve=Array.isArray(p.curva)?p.curva:[];
 const pts=curve.filter(x=>Array.isArray(x)&&num(x[1])!==null).map(x=>(num(x[1])/capital-1)*100);
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${hgt}`);svg.setAttribute('class','sparkline-svg');svg.setAttribute('aria-hidden','true');
 if(pts.length<2||!(capital>0))return svg;
 let lo=Math.min(0,...pts),hi=Math.max(0,...pts);if(hi-lo<1){hi+=.5;lo-=.5}
 const x=i=>4+i/(pts.length-1)*(w-8),y=v=>4+(hi-v)/(hi-lo)*(hgt-8),col=p._index?'#cbd5e1':p._line;
 const el=(t,a)=>{const e=document.createElementNS(ns,t);for(const k in a)e.setAttribute(k,a[k]);svg.append(e);return e};
 el('line',{x1:4,x2:w-4,y1:y(0).toFixed(1),y2:y(0).toFixed(1),stroke:'rgba(255,255,255,.22)','stroke-width':1,'stroke-dasharray':'2 2'});
 el('polyline',{points:pts.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' '),fill:'none',stroke:col,'stroke-width':p._index?2.2:2,'stroke-linecap':'round','stroke-linejoin':'round',...(p._index?{'stroke-dasharray':'4 3'}:{})});
 el('circle',{cx:x(pts.length-1).toFixed(1),cy:y(pts.at(-1)).toFixed(1),r:3.2,fill:col});
 return svg;
}

/** Elenco «etichetta: valore» a griglia. */
export function facts(items,cls='facts'){
 const dl=h('dl',cls);
 for(const [k,v] of items){const d=h('div','fact',h('dt',null,k));const dd=h('dd');if(v instanceof Node)dd.append(v);else dd.textContent=v??dash;d.append(dd);dl.append(d)}
 return dl;
}
/** Tabella che sul telefono diventa una scheda per riga (ogni cella porta la sua etichetta). */
export function ledger(title,labels,rows){
 const t=h('table','ledger');t.setAttribute('aria-label',title);
 const tr=t.createTHead().insertRow();for(const lab of labels){const th=h('th',null,lab);th.scope='col';tr.append(th)}
 const body=t.createTBody();
 for(const data of rows){const row=body.insertRow();data.forEach((value,i)=>{const cell=h(i?'td':'th');if(!i)cell.scope='row';cell.dataset.label=labels[i];const inside=h('span','cell');if(value instanceof Node)inside.append(value);else inside.textContent=value??dash;cell.append(inside);row.append(cell)})}
 const wrap=h('div','ledger-wrap',t);wrap.tabIndex=0;return wrap;
}
export function details(id,summary,...content){const d=h('details','more');if(id)d.id=id;d.append(h('summary',null,summary),...content);return d}
/** Come details(), per gli elenchi che crescono tutto l'anno: `fai` costruisce il contenuto la prima volta che si apre. */
export function detailsPigro(id,summary,fai){
 const d=details(id,summary);let vuoto=true;
 d.riempi=()=>{if(vuoto){vuoto=false;d.append(fai())}};
 d.firstChild.addEventListener('click',d.riempi);d.addEventListener('toggle',()=>{if(d.open)d.riempi()});return d;
}
export function shortHash(s){return typeof s==='string'&&s.length>22?s.slice(0,12)+'…'+s.slice(-8):str(s)}
export const shortSymbol=s=>str(s,'').replace(/\.MI$/,'');

// Che tipo di titolo è (lo dice il programma della gara: arena/classi.py) e con che colore si mostra.
export const CLASSI={
 azioni:['Azioni singole','#4c8df6'],etf_azioni:['Fondi di azioni (ETF)','#2ee59d'],obbligazioni:['Obbligazioni','#a78bfa'],
 oro:['Oro','#f5b942'],materie:['Materie prime','#f59e6b'],cripto:['Criptovalute','#f472b6'],monetario:['Fondo monetario','#38bdf8'],
 leva:['A leva','#fb7185'],ribasso:['Al ribasso','#ff6b6b'],altro:['Altro','#94a3b8'],liquidita:['Soldi fermi','#64748b']
};
// Dove sono investiti i soldi (lo dice arena/classi.py, «area»).
export const AREE={mondo:['Tutto il mondo','#22d3ee'],italia:['Italia','#4ade80'],europa:['Europa','#818cf8'],usa:['Stati Uniti','#f472b6'],
 emergenti:['Paesi emergenti','#fb923c'],materie:['Oro e materie prime','#facc15'],cripto:['Criptovalute','#e879f9'],monetario:['Fondo monetario','#94a3b8'],liquidita:['Soldi fermi','#475569']};
export function areas(p){
 return records(p.analisi?.aree).map(a=>{const [label,color]=AREE[a.area]||[str(a.nome,a.area),'#94a3b8'];return {key:a.area,label,color,valore:num(a.valore),peso:num(a.peso_pct)}}).filter(x=>x.peso>=.05);
}
/** Barre a destra (guadagno) e a sinistra (perdita) intorno allo zero, per «da dove viene il risultato». */
export function divergingBars(items,ccy){
 const max=Math.max(...items.map(x=>Math.abs(num(x.euro)||0)),.01),ul=h('ul','diverging');
 for(const x of items){
  const v=num(x.euro)||0,w=(Math.abs(v)/max*50).toFixed(2)+'%',bar=h('span','div-bar '+(v>=0?'is-pos':'is-neg'));bar.style.width=w;
  ul.append(h('li',null,h('span','div-name',h('b',null,str(x.nome,shortSymbol(x.simbolo))),h('small',null,shortSymbol(x.simbolo)+(x.in_conto===false?' · venduto':''))),h('span','div-track',bar),change(v,ccy,'chg div-val')));
 }
 return ul;
}
export function composition(p){
 const valore=num(p.valore);if(!(valore>0))return [];
 const sums=new Map();
 for(const x of records(p.posizioni)){const k=CLASSI[x.classe]?x.classe:'altro';sums.set(k,(sums.get(k)||0)+(num(x.valore)||0))}
 const cash=num(p.liquidita);if(cash>0)sums.set('liquidita',(sums.get('liquidita')||0)+cash);
 return [...sums].map(([k,v])=>({key:k,label:CLASSI[k][0],color:CLASSI[k][1],valore:v,peso:v/valore*100})).filter(x=>x.peso>=.05).sort((a,b)=>b.peso-a.peso);
}
export function allocBar(parts,label){
 const bar=h('div','alloc-bar');bar.setAttribute('role','img');bar.setAttribute('aria-label',label+': '+parts.map(x=>x.label+' '+format(x.peso,1)+'%').join(', '));
 for(const x of parts){const s=h('span','alloc-seg');s.style.width=x.peso.toFixed(2)+'%';s.style.background=x.color;s.title=x.label+': '+format(x.peso,1)+'%';bar.append(s)}
 return bar;
}
export function allocLegend(parts,ccy){
 const ul=h('ul','alloc-legend');
 for(const x of parts){const dot=h('span','alloc-dot');dot.style.background=x.color;ul.append(h('li',null,dot,h('span',null,x.label),h('b','num',format(x.peso,1)+'%'),ccy?h('small','num',money(x.valore,ccy)):null))}
 return ul;
}
export const ACTIONS={compra:['Compra','is-buy'],vendi:['Vende','is-sell'],dividendo:['Dividendo','is-div'],frazionamento:['Frazionamento','is-div']};
export function actionTag(a){const [t,c]=ACTIONS[a]||[str(a,'Movimento'),''];return h('span','action-tag '+c,t)}
/** Quanto compra o vende un ordine, in parole: «tutto», «metà», «4 titoli», «1.250 €». Nei verbali dei giri ci sono modo e valore; nei conti la misura l'ha già
 *  scritta il programma («100% della posizione», «1.250,00 EUR») e qui diventa uguale all'altra. */
export function misura(o,ccy){
 const euro=v=>num(v)%1?money(v,ccy):format(v,0)+' '+(ccy==='EUR'?'€':ccy),t=str(o.misura,''),parte=/^(\d+(?:[.,]\d+)?)%/.exec(t),soldi=/^([\d.]+),(\d\d) ?(?:EUR|€)$/.exec(t);
 const q=o.modo==='percentuale'?num(o.valore):parte?Number(parte[1].replace(',','.')):null;
 if(q!==null)return o.azione==='compra'?(q>99.9?'tutti i soldi fermi':format(q,0)+'% dei soldi fermi'):q>99.9?'tutto':q===50?'metà':format(q,0)+'% di quelli che ha';
 if(o.modo==='tutto'||/^tutt[ao]\b/.test(t))return 'tutto';
 if(o.modo==='importo'&&num(o.valore)!==null)return euro(o.valore);
 if(soldi)return euro(Number(soldi[1].replace(/\./g,'')+'.'+soldi[2]));
 if(t)return t;
 if(num(o.valore)!==null)return format(o.valore,3)+(num(o.valore)===1?' titolo':' titoli');
 return num(o.importo)!==null?'circa '+euro(o.importo):'';
}
/** La fiducia: dal 4 gennaio 2027 in percento («55%»), prima un voto da 1 a 5. Cinque pallini in tutti e due i casi. */
export function trustMeter(f,prob=null){
 const q=num(prob);if(q!==null){const box=h('span','trust');box.setAttribute('aria-label','Fiducia '+format(q,0)+' su 100');
  for(let i=0;i<5;i++)box.append(h('i',q>=i*20+10?'on':''));box.append(h('b',null,format(q,0)+'%'));return box}
 const n=num(f);if(n===null||n<1||n>5)return null;
 const box=h('span','trust');box.setAttribute('role','img');box.setAttribute('aria-label','Fiducia '+n+' su 5');
 for(let i=1;i<=5;i++)box.append(h('i',i<=n?'on':''));box.append(h('b',null,n+'/5'));return box;
}
