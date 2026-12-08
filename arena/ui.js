import {stage,str,num,format,money,pct,tone,dash} from './dati.js';
export const cashGain=(p,l)=>num(p.valore)!==null&&num(l.capitale)!==null?num(p.valore)-num(l.capitale):null;
export function change(value,metric){
 const n=num(value),sign=n===null||n===0?'':n>0?'↗ ':'↘ ';
 const text=n===null?dash:metric==='%'?pct(n):metric==='pt'?format(n,2,true)+' punti':(n>0?'+':'')+money(n,metric);
 return stage('span',sign+text,'change '+tone(n));
}
export function section(title,sub){
 const el=stage('section',null,'panel'),head=stage('div',null,'panelHead');
 head.append(stage('h2',title));if(sub)head.append(stage('p',sub));el.append(head);return el;
}
export function empty(s){return stage('p',s,'empty')}
export function pair(label,value){
 const e=stage('div',null,'pair');e.append(stage('dt',label));const dd=stage('dd');
 if(value instanceof Node)dd.append(value);else dd.textContent=value??dash;
 e.append(dd);return e;
}
export function facts(items,cls='facts'){
 const dl=stage('dl',null,cls);for(const [k,v] of items)dl.append(pair(k,v));return dl;
}
export function gridTable(title,labels,rows){
 const t=stage('table',null,'ledger');t.setAttribute('aria-label',title);
 const tr=t.createTHead().insertRow();for(const lab of labels){const th=stage('th',lab);th.scope='col';tr.append(th)}
 const body=t.createTBody();for(const data of rows){
  const row=body.insertRow();data.forEach((value,i)=>{const cell=stage(i?'td':'th');if(!i)cell.scope='row';
   cell.dataset.label=labels[i];const inside=stage('span',null,'cell');if(value instanceof Node)inside.append(value);else inside.textContent=value??dash;cell.append(inside);row.append(cell)})
 }return t;
}
export function instrument(o){const e=stage('span',null,'instrument');e.append(stage('b',str(o.simbolo)),stage('small',str(o.nome,'')));return e}
export function titlePage(name,kicker,description=''){
 const e=stage('div',null,'pageTitle');if(kicker)e.append(stage('p',kicker,'eyebrow'));const h=stage('h1',name);h.tabIndex=-1;e.append(h);if(description)e.append(stage('p',description,'sub'));return e;
}
export function chip(text,kind=''){return stage('span',text,'tag '+kind)}
export function shortHash(s){return typeof s==='string'&&s.length>22?s.slice(0,12)+'…'+s.slice(-8):str(s)}
export function badgeList(p,giro){
 const el=stage('span',null,'tags');
 if(num(p.violazioni)>0)el.append(chip(format(p.violazioni)+(p.violazioni==1?' violazione':' violazioni'),'bad'));
 const missed=(giro?.assenti||[]);const absent=Array.isArray(missed)&&missed.some(x=>x===p.id||x===p.nome||x?.giocatore===p.id);
 if(absent)el.append(chip('Assente','bad'));
 else if(num(p.giri)!==null&&num(p.risposte)!==null&&p.giri>p.risposte)el.append(chip(format(p.giri-p.risposte)+(p.giri-p.risposte===1?' assenza':' assenze'),'bad'));
 if(Array.isArray(p.ordini_in_attesa)&&p.ordini_in_attesa.length)el.append(chip('Ordini in attesa','wait'));
 else if(p.ultima_decisione?.ferma)el.append(chip('Ferma in questo giro'));
 return el;
}