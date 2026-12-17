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

export function panel(title,sub,...extra){
 const s=h('section','panel'),head=h('div','panel-header'),text=h('div','panel-head-text',h('h2','panel-title',title));
 if(sub)text.append(h('p','panel-sub',sub));head.append(text,...extra);s.append(head);return s;
}
export function pageTitle(title,kicker,sub){
 const e=h('div','page-title');if(kicker)e.append(h('p','eyebrow',kicker));
 const t=h('h1',null,title);t.tabIndex=-1;e.append(t);if(sub)e.append(h('p','page-sub',sub));return e;
}
export const empty=text=>h('p','empty',text);
export function swatch(p,cls='swatch'){const e=h('span',cls+(p?._index?' is-index':''));if(!p?._index)e.style.background=p?._line||'#99aaa6';e.setAttribute('aria-hidden','true');return e}
export function who(p,cls='who'){return h('span',cls,swatch(p),h('span',null,p._label))}

/** Valore con segno e colore: «metric» è '%', 'pt' o una valuta. */
export function change(value,metric,cls='chg'){
 const n=num(value),text=n===null?dash:metric==='%'?pct(n):metric==='pt'?points(n):(n>0?'+':'')+money(n,metric);
 return h('span',cls+' '+signOf(n),text);
}
/** «▲ 0,40 punti davanti all’indice (+118 €)»: lo scarto dall'indice in punti percentuali e in euro. */
export function vsPill(p){
 if(p._index)return h('span','vs-pill is-ref','Traguardo da battere');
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
 else if(!missed&&p.ultima_decisione?.ferma)box.append(tag('Ferma in questo giro'));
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
 const wrap=h('div','ledger-wrap',t);return wrap;
}
export function details(id,summary,...content){const d=h('details','more');if(id)d.id=id;d.append(h('summary',null,summary),...content);return d}
export function shortHash(s){return typeof s==='string'&&s.length>22?s.slice(0,12)+'…'+s.slice(-8):str(s)}
export const shortSymbol=s=>str(s,'').replace(/\.MI$/,'');

// Che tipo di titolo è (lo dice il programma della gara: arena/classi.py) e con che colore si mostra.
export const CLASSI={
 azioni:['Azioni singole','#4c8df6'],etf_azioni:['Fondi di azioni (ETF)','#2ee59d'],obbligazioni:['Obbligazioni','#a78bfa'],
 oro:['Oro','#f5b942'],materie:['Materie prime','#f59e6b'],cripto:['Criptovalute','#f472b6'],monetario:['Fondo monetario','#38bdf8'],
 leva:['A leva','#fb7185'],ribasso:['Al ribasso','#ff6b6b'],altro:['Altro','#94a3b8'],liquidita:['Liquidità','#64748b']
};
// Dove sono investiti i soldi (lo dice arena/classi.py, «area»).
export const AREE={mondo:['Tutto il mondo','#22d3ee'],italia:['Italia','#4ade80'],europa:['Europa','#818cf8'],usa:['Stati Uniti','#f472b6'],
 emergenti:['Paesi emergenti','#fb923c'],materie:['Oro e materie prime','#facc15'],cripto:['Criptovalute','#e879f9'],monetario:['Liquidità parcheggiata','#94a3b8'],liquidita:['Liquidità','#475569']};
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
export const ACTIONS={compra:['Compra','is-buy'],vendi:['Vende','is-sell'],dividendo:['Dividendo','is-div'],frazionamento:['Frazionamento','']};
export function actionTag(a){const [t,c]=ACTIONS[a]||[str(a,'Movimento'),''];return h('span','action-tag '+c,t)}
export function trustMeter(f){
 const n=num(f);if(n===null||n<1||n>5)return null;
 const box=h('span','trust');box.setAttribute('aria-label','Fiducia '+n+' su 5');
 for(let i=1;i<=5;i++)box.append(h('i',i<=n?'on':''));box.append(h('b',null,n+'/5'));return box;
}
