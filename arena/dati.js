export const dash='—';
export const list=x=>Array.isArray(x)?x:[];
export const records=x=>list(x).filter(v=>v&&typeof v==='object'&&!Array.isArray(v));
export const str=(v,fallback=dash)=>typeof v==='string'&&v.trim()?v.trim():fallback;
export function num(v){
 if(typeof v!=='number'&&(typeof v!=='string'||!v.trim()))return null;
 const n=Number(v);
 return Number.isFinite(n)?n:null;
}
// Il meno tipografico (−) è largo come il più: le colonne di numeri restano allineate.
const minus=s=>s.replace(/^-|(\s)-/,(m,sp)=>(sp||'')+'−');
export function format(v,places=2,sign=false,min=0){
 const n=num(v);
 return n===null?dash:minus(new Intl.NumberFormat('it-IT',{minimumFractionDigits:Math.min(min,places),maximumFractionDigits:places,useGrouping:'always',signDisplay:sign?'exceptZero':'auto'}).format(n));
}
export function pct(v,sign=true){return num(v)===null?dash:format(v,2,sign,2)+'%'}
export function points(v){return num(v)===null?dash:format(v,2,true,2)+' punti'}
export function money(v,ccy){
 if(num(v)===null)return dash;
 try{return minus(new Intl.NumberFormat('it-IT',{style:'currency',currency:ccy,currencyDisplay:'narrowSymbol',minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'}).format(num(v)))}
 catch{return format(v)}
}
export function date(v,kind='day'){
 if(typeof v!=='string'||!v.trim())return dash;
 const s=kind==='month'?v+'-01T12:00:00Z':/^\d{4}-\d{2}-\d{2}$/.test(v)?v+'T12:00:00Z':v;
 const d=new Date(s);
 if(!Number.isFinite(d.getTime()))return dash;
 const options={month:{month:'long',year:'numeric'},full:{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'},
  time:{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'},hour:{hour:'2-digit',minute:'2-digit'},long:{weekday:'long',day:'numeric',month:'long'},
  short:{day:'numeric',month:'short'},day:{day:'numeric',month:'short',year:'numeric'}}[kind]||{day:'numeric',month:'short',year:'numeric'};
 const t=new Intl.DateTimeFormat('it-IT',{...options,timeZone:'Europe/Rome'}).format(d);
 return kind==='long'||kind==='month'?t.charAt(0).toUpperCase()+t.slice(1):t;
}
export const stage=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
export function action(text,fn){const b=stage('button',text);b.type='button';b.onclick=fn;return b}
export function stat(label,value){const e=stage('div',null,'stat');e.append(stage('span',label),stage('strong',value));return e}
export function tone(v){const n=num(v);return n===null||n===0?'neutral':n>0?'pos':'neg'}
export function consistent(p){
 const total=num(p.mesi_totali),won=num(p.mesi_battuti);
 return Number.isInteger(total)&&Number.isInteger(won)&&total>=3&&won>=0&&won<=total&&won/total>=.6;
}
function readable(hex){
 let rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const lum=rgb.reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
 if(lum<135){const target=lum<48?218:153;const factor=(target-lum)/(255-lum);rgb=rgb.map(n=>Math.round(n+(255-n)*factor))}
 return 'rgb('+rgb.join(',')+')';
}
export function roster(l){
 const rows=records(l.giocatori).map(p=>({...p}));
 const ref=p=>p.tipo==='benchmark'||p.id==='indice'||p.id==='benchmark';
 if(!rows.some(ref)&&l.benchmark&&typeof l.benchmark==='object'){
  rows.push({id:'indice',tipo:'benchmark',nome:'Indice',rendimento_pct:l.benchmark.rendimento_pct});
 }
 const benchmark=num(l.benchmark?.rendimento_pct)??num(rows.find(ref)?.rendimento_pct);
 return rows.map((p,i)=>{
  const raw=/^#[0-9a-f]{6}$/i.test(p.colore)?p.colore:'#99aaa6';
  const n=num(p.rendimento_pct);
  return {...p,_key:String(i),_index:ref(p),_raw:raw,_line:readable(raw),_label:str(p.nome,ref(p)?'Indice':'Giocatore '+(i+1)),
    _gap:num(p.vs_benchmark_pct)??(n!==null&&benchmark!==null?n-benchmark:null)};
 }).sort((a,b)=>(num(b.valore)??-Infinity)-(num(a.valore)??-Infinity));
}
export function dot(p){const e=stage('span',null,'dot');e.style.background=p._raw;e.setAttribute('aria-hidden','true');return e}
export function table(heads,rows,cls=''){
 const wrap=stage('div',null,'scroller');wrap.tabIndex=0;
 const t=stage('table',null,cls),thead=t.createTHead(),r=thead.insertRow();
 for(const h of heads){const th=stage('th',h);th.scope='col';r.append(th)}
 const body=t.createTBody();
 for(const row of rows){const tr=body.insertRow();row.forEach((v,i)=>{const td=stage(i?'td':'th');if(!i)td.scope='row';if(v instanceof Node)td.append(v);else td.textContent=v;tr.append(td)})}
 wrap.append(t);return wrap;
}