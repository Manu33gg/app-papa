// Il grafico grande dell'andamento, in SVG fatto a mano (niente librerie): idea e disegno di Gemini, adattati ai dati della gara.
// Rendimento % dalla partenza per ogni conto, Indice spesso e tratteggiato, legenda toccabile per isolare un conto,
// dito o mouse per leggere il giorno. Si ridisegna da solo quando cambia la larghezza.
import {num,format,money,date,dash} from './dati.js';
import {h,signOf} from './ui.js';

const NS='http://www.w3.org/2000/svg',live=new WeakMap(),chosen=new Map();
const svgEl=(tag,attrs={})=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
const pctText=v=>format(v,2,true,2)+'%';
function axisText(v){const r=Math.round(v*10)/10||0;return (r>0?'+':'')+format(r,Number.isInteger(r)?0:1)+'%'}
function niceTicks(lo,hi,count){
 const span=Math.max(.5,hi-lo),raw=span/Math.max(2,count-1),mag=10**Math.floor(Math.log10(raw)),n=raw/mag;
 const step=(n<=1.2?1:n<=2.5?2:n<=5.5?5:10)*mag,low=Math.floor(lo/step)*step,high=Math.ceil(hi/step)*step,ticks=[];
 for(let v=low;v<=high+step*.01;v+=step)ticks.push(Math.round(v*1000)/1000);
 return {low,high,ticks};
}
function model(league,players){
 const capital=num(league?.capitale),days=new Set();
 for(const p of players)for(const x of Array.isArray(p.curva)?p.curva:[])if(Array.isArray(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x[0]))days.add(x[0]);
 const dates=[...days].sort();
 const series=players.map(p=>{
  const map=new Map((Array.isArray(p.curva)?p.curva:[]).filter(x=>Array.isArray(x)&&num(x[1])!==null).map(x=>[x[0],num(x[1])]));
  let last=null;
  const points=dates.map(d=>{if(map.has(d))last=map.get(d);return last===null?null:{date:d,val:last,pct:(last/capital-1)*100}});
  return {p,key:p._key,name:p._index?'Indice':p._label,bench:!!p._index,forte:!!p._forte,stroke:p._index?'#cbd5e1':p._line,points};
 }).filter(s=>s.points.some(Boolean));
 return {capital,dates,series};
}

export function releaseChart(host){live.get(host)?.();live.delete(host)}

/**
 * Disegna il grafico dentro host.
 * opzioni: compact (più basso, senza legenda), snello (nelle etichette solo la percentuale), memory (chiave per ricordare il conto isolato tra un aggiornamento e l'altro), currency.
 */
export function renderChart(host,league,players,opts={}){
 releaseChart(host);host.replaceChildren();
 const m=model(league,players);
 if(!(m.capital>0)||m.dates.length<2||!m.series.length){host.append(h('p','empty',m.dates.length<2?'Il grafico compare dopo il secondo giorno di gara.':'Dati insufficienti per il grafico.'));return}
 const memory=opts.memory||'',ccy=opts.currency||league?.valuta||'EUR';
 let isolated=memory&&m.series.some(s=>s.key===chosen.get(memory))?chosen.get(memory):null,hover=null,frame=0,width=0,onlyAi=!!chosen.get(memory+':ai');
 const readout=h('div','chart-readout'),stage=h('div','chart-stage'),svg=svgEl('svg',{class:'arena-chart',role:'img'});
 stage.tabIndex=0;stage.setAttribute('role','group');stage.setAttribute('aria-label','Grafico: usa le frecce per scorrere i giorni');stage.append(svg);
 // un solo elenco di nomi: i bottoni sopra il grafico danno il valore del giorno e, toccati, isolano quel conto
 const tools=opts.compact?null:h('div','chart-tools');
 const mode=(label,on)=>{const b=h('button','mode-btn',label);b.type='button';b.setAttribute('aria-pressed',String(on));return b};
 const allBtn=tools&&mode('Tutti',!onlyAi),aiBtn=tools&&mode(m.series.some(s=>s.bench)?'Solo le AI e l’indice':'Solo le AI',onlyAi);
 if(tools){allBtn.onclick=()=>{onlyAi=false;isolated=null;keep();draw()};aiBtn.onclick=()=>{onlyAi=true;isolated=null;keep();draw()};tools.append(allBtn,aiBtn)}
 host.append(...[tools,readout,stage].filter(Boolean));
 const keep=()=>{if(memory){if(isolated)chosen.set(memory,isolated);else chosen.delete(memory);if(onlyAi)chosen.set(memory+':ai',1);else chosen.delete(memory+':ai')}};
 const shown=()=>onlyAi?m.series.filter(s=>s.bench||s.p.tipo==='ai'):m.series;
 const visible=()=>isolated?m.series.filter(s=>s.key===isolated||s.bench):shown();
 let geo=null;
 function showReadout(i){
  const idx=i??m.dates.length-1,latest=i===null||i===undefined,vis=new Set(visible().map(s=>s.key));
  const items=(opts.compact?visible():shown()).map(s=>({s,pt:s.points[idx]})).filter(x=>x.pt).sort((a,b)=>b.pt.pct-a.pt.pct);
  readout.replaceChildren(
   h('div','readout-top',h('span','readout-date',date(m.dates[idx],'long')),h('span','readout-hint',latest?(opts.compact?'Ultimo giorno · tocca il grafico':'Tocca un nome per vederlo da solo, il grafico per leggere il giorno'):'Valori del giorno scelto')),
   h('div','readout-items',items.map(({s,pt})=>{
    const dot=h('span','readout-dot'+(s.bench?' is-dashed':''));if(!s.bench)dot.style.background=s.stroke;
    const chip=h(opts.compact||s.bench?'span':'button','readout-chip'+(isolated===s.key?' is-highlight':'')+(vis.has(s.key)?'':' is-dimmed'),dot,h('span','readout-name',s.name),h('span','readout-val '+signOf(pt.pct),pctText(pt.pct)),(isolated||opts.compact)&&vis.has(s.key)&&!opts.snello?h('span','readout-name num',money(pt.val,ccy)):null);
    if(chip.tagName==='BUTTON'){chip.type='button';chip.setAttribute('aria-pressed',String(isolated===s.key));chip.dataset.key=s.key;
     chip.onclick=()=>{isolated=isolated===s.key?null:s.key;keep();draw();readout.querySelector(`[data-key="${CSS.escape(s.key)}"]`)?.focus({preventScroll:true})}}
    return chip;
   }))
  );
 }
 function cross(i){
  if(!geo)return;geo.layer.replaceChildren();if(i===null||i===undefined)return;
  const x=geo.x(i);geo.layer.append(svgEl('line',{x1:x,x2:x,y1:geo.pad.top,y2:geo.H-geo.pad.bottom,stroke:'rgba(245,185,66,.75)','stroke-width':1.5,'stroke-dasharray':'4 3'}));
  for(const s of visible()){const pt=s.points[i];if(pt)geo.layer.append(svgEl('circle',{cx:x,cy:geo.y(pt.pct).toFixed(1),r:5.5,fill:s.stroke,stroke:'#060a12','stroke-width':2}))}
 }
 function draw(){
  const W=Math.max(300,Math.round(stage.clientWidth-12));width=stage.clientWidth;
  const radice=document.documentElement,wide=W>=620,hc=radice.dataset.contrast==='high',testo=parseFloat(getComputedStyle(radice).fontSize)||18;
  const H=opts.compact?(wide?300:250):(wide?420:330),fs=(wide?12:11)+(testo<20?0:testo<24?2:4);     // le scritte crescono con il testo della pagina
  const pad={top:22,right:wide&&!opts.compact?118:16,bottom:38,left:wide?62:Math.max(50,Math.round(fs*3.6+8))};
  const plotW=Math.max(120,W-pad.left-pad.right),plotH=Math.max(120,H-pad.top-pad.bottom),n=m.dates.length;
  let lo=0,hi=0;for(const s of visible())for(const pt of s.points)if(pt){lo=Math.min(lo,pt.pct);hi=Math.max(hi,pt.pct)}
  const extra=Math.max(.4,(hi-lo)*.1),{low,high,ticks}=niceTicks(lo-extra,hi+extra,wide?6:5);
  const x=i=>pad.left+i/(n-1)*plotW,y=v=>pad.top+(high-v)/Math.max(.001,high-low)*plotH;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width',W);svg.setAttribute('height',H);svg.replaceChildren();
  const last=s=>s.points.at(-1);
  svg.setAttribute('aria-label','Andamento in percentuale dalla partenza. '+m.series.map(s=>s.name+' '+(last(s)?pctText(last(s).pct):dash)).join(', '));
  const defs=svgEl('defs'),iso=m.series.find(s=>s.key===isolated);
  if(iso){const g=svgEl('linearGradient',{id:'grad-'+memory.replace(/\W/g,'')+'-iso',x1:0,y1:0,x2:0,y2:1});g.append(svgEl('stop',{offset:'0%','stop-color':iso.stroke,'stop-opacity':.28}),svgEl('stop',{offset:'100%','stop-color':iso.stroke,'stop-opacity':.02}));defs.append(g)}
  svg.append(defs);
  const grid=svgEl('g');
  for(const t of ticks){const yy=y(t).toFixed(1),zero=Math.abs(t)<.001;
   grid.append(svgEl('line',{x1:pad.left,x2:W-pad.right,y1:yy,y2:yy,stroke:zero?(hc?'rgba(255,255,255,.7)':'rgba(255,255,255,.36)'):(hc?'rgba(255,255,255,.24)':'rgba(255,255,255,.08)'),'stroke-width':zero?1.5:1,'stroke-dasharray':zero?'none':'3 4'}));
   const lab=svgEl('text',{x:pad.left-8,y:+yy+4,'text-anchor':'end',fill:zero?'#f5f8fd':'#a8b7d0','font-family':'JetBrains Mono, monospace','font-size':fs,'font-weight':zero?700:500});lab.textContent=axisText(t);grid.append(lab);
  }
  const xs=new Set([0,n-1]),cnt=Math.min(n,wide?6:fs>13?3:4);for(let k=1;k<cnt-1;k++)xs.add(Math.round(k/(cnt-1)*(n-1)));
  for(const i of [...xs].sort((a,b)=>a-b)){const lab=svgEl('text',{x:x(i).toFixed(1),y:H-12,'text-anchor':i===0?'start':i===n-1?'end':'middle',fill:'#9fb0ca','font-family':'Plus Jakarta Sans, sans-serif','font-size':fs,'font-weight':600});lab.textContent=date(m.dates[i],'short');grid.append(lab)}
  svg.append(grid);
  const order=[...m.series].sort((a,b)=>{const sc=s=>s.forte||isolated&&s.key===isolated?4:s.bench?3:isolated?1:2;return sc(a)-sc(b)}),lines=svgEl('g');
  for(const s of order){
   const isIso=isolated===s.key,dim=!!(isolated&&!isIso&&!s.bench);let d='',started=false;
   s.points.forEach((pt,i)=>{if(!pt){started=false;return}d+=(started?'L':'M')+x(i).toFixed(1)+','+y(pt.pct).toFixed(1)+' ';started=true});
   if(isIso){const first=s.points.findIndex(Boolean),base=y(Math.max(low,Math.min(high,0))).toFixed(1);lines.append(svgEl('path',{d:d+`L${x(n-1).toFixed(1)},${base} L${x(first).toFixed(1)},${base} Z`,fill:`url(#grad-${memory.replace(/\W/g,'')}-iso)`}))}
   const width=(isIso||s.forte?3.8:s.bench?3.4:dim?1.5:2.6)+(hc&&!dim?.8:0);
   lines.append(svgEl('path',{d,fill:'none',stroke:s.stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',opacity:dim?.14:.96,...(s.bench?{'stroke-dasharray':'9 6'}:{})}));
   const lp=last(s);if(lp&&!dim)lines.append(svgEl('circle',{cx:x(n-1).toFixed(1),cy:y(lp.pct).toFixed(1),r:isIso?5:s.bench?4.2:3.8,fill:s.stroke,stroke:'#080e1a','stroke-width':1.6}));
  }
  svg.append(lines);
  if(wide&&!opts.compact){
   const labels=visible().filter(last).map(s=>({s,y:y(last(s).pct)})).sort((a,b)=>a.y-b.y),gap=fs+7;
   for(let i=1;i<labels.length;i++)if(labels[i].y-labels[i-1].y<gap)labels[i].y=labels[i-1].y+gap;
   const over=labels.length?labels.at(-1).y-(H-pad.bottom):0;if(over>0)labels.forEach(l=>l.y-=over);
   const g=svgEl('g');for(const l of labels){const t=svgEl('text',{x:W-pad.right+10,y:(l.y+4).toFixed(1),fill:l.s.stroke,'font-family':'Plus Jakarta Sans, sans-serif','font-size':fs,'font-weight':700});t.textContent=l.s.name;g.append(t)}svg.append(g);
  }
  const layer=svgEl('g',{style:'pointer-events:none'});svg.append(layer);
  const hit=svgEl('rect',{x:pad.left,y:pad.top,width:plotW,height:plotH,fill:'transparent',style:'cursor:crosshair'});svg.append(hit);
  geo={x,y,pad,H,layer};
  const pick=cx=>{const r=svg.getBoundingClientRect();if(!r.width)return;const sx=(cx-r.left)/r.width*W;hover=Math.round(Math.max(0,Math.min(1,(sx-pad.left)/plotW))*(n-1));cross(hover);showReadout(hover)};
  hit.addEventListener('pointerdown',e=>pick(e.clientX));
  hit.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons>0)pick(e.clientX)});
  hit.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hover=null;cross(null);showReadout(null)}});
  cross(hover);showReadout(hover);
  if(tools){allBtn.setAttribute('aria-pressed',String(!onlyAi&&!isolated));aiBtn.setAttribute('aria-pressed',String(onlyAi&&!isolated))}
 }
 stage.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End','Escape'].includes(e.key))return;e.preventDefault();
  const n=m.dates.length;hover=e.key==='Escape'?null:e.key==='Home'?0:e.key==='End'?n-1:Math.max(0,Math.min(n-1,(hover??n-1)+(e.key==='ArrowLeft'?-1:1)));cross(hover);showReadout(hover);
 });
 draw();
 const ro=new ResizeObserver(()=>{if(Math.abs(stage.clientWidth-width)<2)return;cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)});ro.observe(stage);
 const redraw=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)};document.addEventListener('arena:aspetto',redraw);
 live.set(host,()=>{ro.disconnect();cancelAnimationFrame(frame);document.removeEventListener('arena:aspetto',redraw)});
}
