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
/** L'articolo giusto davanti a un numero o a una data, in tutta l'app: «l’8 gennaio», «dall’11 gen», «il 1° febbraio», «dello 0,6%», «l’1,5%».
 *  prima: il, al, dal, del, nel, sul (anche con la maiuscola). Otto, undici e uno vogliono l'apostrofo; il primo del mese no. */
export function articolo(prima,testo){
 const t=String(testo).replace(/^1 (?=[a-z])/,'1° '),il=/^il$/i.test(prima),L=prima.charAt(0)==='I'?'L':'l';
 if(/^(8|11(?!\d)|1(?![\d.°]))/.test(t))return (il?L:prima+'l')+'’'+t;
 if(/^0/.test(t))return (il?L:prima+'l')+'o '+t;
 return prima+' '+t;
}
const GIORNO=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'});
/** In quale giro è stato scritto qualcosa, dal nome del giro («2026-12-30-1815»): «mercoledì 30 dicembre alle 18:15», oppure «oggi alle 13:00» e «ieri alle 18:15».
 *  Le AI scrivono «stasera» e «lunedì»: senza la data, due giorni dopo non si capisce. Vuota se il nome non si legge. */
export function quandoGiro(id,adesso=Date.now()){
 const m=/^(\d{4}-\d{2}-\d{2})-(\d{2})(\d{2})/.exec(str(id,''));if(!m)return '';
 const oggi=GIORNO.format(adesso),ieri=new Date(Date.parse(oggi+'T12:00:00Z')-864e5).toISOString().slice(0,10);
 return (m[1]===oggi?'oggi':m[1]===ieri?'ieri':date(m[1],'long').toLowerCase())+' alle '+Number(m[2])+':'+m[3];
}
/** «oggi» se la giornata di borsa è di oggi (ora di Roma), altrimenti il giorno («mer») o, se è lontana, la data («23 dic»): a borsa chiusa la variazione non è di oggi. */
export const quale=giorno=>{const g=String(giorno||'').slice(0,10),oggi=GIORNO.format(new Date());if(!g||g===oggi)return 'oggi';
 const d=new Date(g+'T12:00:00Z');return Date.parse(oggi)-Date.parse(g)<6*864e5?new Intl.DateTimeFormat('it-IT',{weekday:'short',timeZone:'UTC'}).format(d):date(g,'short')};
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
/** «Chi fa più soldi»: la sfida in cui l'indice non conta e vince chi ha più soldi sul conto. */
export const perSoldi=l=>l?.obiettivo==='soldi';
/** Sulla linea di partenza: la borsa non ha ancora eseguito i primi ordini, quindi tutte hanno i soldi dell'inizio. */
export const allaPartenza=l=>l?.fase==='partenza'&&(!!l.provvisorio||!records(l.giocatori).some(p=>records(p.movimenti).length));
export function roster(l){
 // finché gli ordini della partenza non sono eseguiti nessuna ha ancora comprato niente: tutte hanno i soldi dell'inizio
 const soldi=perSoldi(l),via=soldi&&allaPartenza(l),rows=records(l.giocatori).map(p=>({...p,...(via?{valore:num(l.capitale),rendimento_pct:0,rendimento_lordo_pct:0,costi_pagati:0,operazioni:0}:{})}));
 const ref=p=>p.tipo==='benchmark'||p.id==='indice'||p.id==='benchmark';
 if(!soldi&&!rows.some(ref)&&l.benchmark&&typeof l.benchmark==='object'){
  rows.push({id:'indice',tipo:'benchmark',nome:'Indice',rendimento_pct:l.benchmark.rendimento_pct});
 }
 const benchmark=num(l.benchmark?.rendimento_pct)??num(rows.find(ref)?.rendimento_pct),benchValue=num(rows.find(ref)?.valore);
 const fila=rows.map((p,i)=>{
  let raw=/^#[0-9a-f]{6}$/i.test(p.colore)?p.colore:'#99aaa6';
  // un colore quasi bianco o grigio si confonde con l'Indice (grigio chiaro tratteggiato): sul tema scuro lo si cambia
  if(!ref(p)&&grayish(raw))raw='#f472b6';
  const n=num(p.rendimento_pct);
  return {...p,_key:String(i),_index:ref(p),_raw:raw,_line:readable(raw),_label:str(p.nome,ref(p)?'Indice':'Giocatore '+(i+1)),
    _role:str(p.modello,'').replace(/\s*\([^)]*\)/g,'').trim(),
    _soldi:soldi,_via:via,_gap:soldi?null:num(p.vs_benchmark_pct)??(n!==null&&benchmark!==null?n-benchmark:null),
    _gapEuro:num(p.valore)!==null&&benchValue!==null&&!ref(p)?num(p.valore)-benchValue:null};
 }).sort((a,b)=>(soldi?(a.tipo==='casuale')-(b.tipo==='casuale'):0)||(num(b.valore)??-Infinity)-(num(a.valore)??-Infinity)||(via?a._label.localeCompare(b._label):0));
 // il posto in classifica: in «Chi fa più soldi» la Scimmia è fuori gara, quindi sta in fondo e senza numero
 let posto=0;for(const p of fila)p._posto=p._index||(soldi&&p.tipo==='casuale')?null:++posto;
 return fila;
}
function grayish(hex){const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);return mx-mn<.12&&(mx+mn)/2>.6}
/** Il nome semplice di un titolo («Azioni di tutto il mondo»), dalla tabella che pubblica la gara; se manca, il nome lungo. */
export function nice(symbol,data,fallback=''){return str(data?.nomi?.[symbol],str(fallback,String(symbol||'').replace(/\.MI$/,''))).replace(/ per (\d)/g,' per $1')}
export function dot(p){const e=stage('span',null,'dot');e.style.background=p._raw;e.setAttribute('aria-hidden','true');return e}
export function table(heads,rows,cls=''){
 const wrap=stage('div',null,'scroller');wrap.tabIndex=0;
 const t=stage('table',null,cls),thead=t.createTHead(),r=thead.insertRow();
 for(const h of heads){const th=stage('th',h);th.scope='col';r.append(th)}
 const body=t.createTBody();
 for(const row of rows){const tr=body.insertRow();row.forEach((v,i)=>{const td=stage(i?'td':'th');if(!i)td.scope='row';if(v instanceof Node)td.append(v);else td.textContent=v;tr.append(td)})}
 wrap.append(t);return wrap;
}