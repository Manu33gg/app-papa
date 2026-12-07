import {stage,records,date,format,str,roster} from './dati.js';
import {releaseChart} from './chart.js';
import {today,months,rules,idOf} from './pagine.js';
import {account} from './scheda.js';
import {source,localURL,fixture,localGet,localSet,remoteURL,previous,fetchData,remember,documentsFor,SPENTO,scelto,previsto} from './sorgente.js';
const $=s=>document.querySelector(s),view=$('#view');
const fallbackWarning=$('#warning').textContent;
let data,serialized='',league,players=[],selected=localGet('arena-sfida'),stadiumObserver,worker,offline=false,running=false,queued=false,noticeTimer;
const leadId=(l,i)=>str(l.id,'lega-'+i);
function toast(text){clearTimeout(noticeTimer);$('#notice').textContent=text;noticeTimer=setTimeout(()=>$('#notice').textContent='',3500)}
function current(){try{return decodeURIComponent(location.hash.slice(1))||'oggi'}catch{return 'oggi'}}
function foot(){
 $('#asof').textContent=(offline?(navigator.onLine===false?'Senza rete: dati del ':'Dati del '):'Aggiornato il ')+date(data?.aggiornato,'full');
 const atteso=Date.parse(data?.prossimo_giro_t||''),fermi=Number.isFinite(atteso)&&Date.now()-atteso>6*36e5;
 const giorni=Math.max(1,Math.round((Date.now()-Date.parse(data?.aggiornato||''))/864e5));
 $('#next').textContent=fermi?'Dati fermi da '+giorni+(giorni===1?' giorno':' giorni')+': i risultati nuovi arrivano con il prossimo aggiornamento.':'Prossimo giro: '+str(data?.prossimo_giro,'da definire');
 $('#warning').textContent=str(data?.avviso,fallbackWarning);
 $('#sample').hidden=data?.esempio!==true;
}
function tabs(){
 const bar=$('#leagues'),leagues=records(data?.leghe);
 if(!leagues.some((l,i)=>leadId(l,i)===selected))selected=leagues.length?leadId(leagues[0],0):'';
 bar.replaceChildren();
 leagues.forEach((l,i)=>{const id=leadId(l,i),button=stage('button',str(l.nome,'Sfida '+(i+1)));button.type='button';button.dataset.league=id;button.setAttribute('aria-pressed',String(id===selected));
  if(id===selected)league=l;
  button.onclick=()=>{if(selected===id)return;selected=id;localSet('arena-sfida',id);render();window.scrollTo(0,0);$('#leagues [aria-pressed=true]')?.focus({preventScroll:true})};bar.append(button);
 });
}
function connectForm(){
 const det=stage('details',null,'panel');det.id='collegamento';det.append(stage('summary','Collegamento ai dati della gara'));
 const form=stage('form'),label=stage('label','Indirizzo delle app'),input=stage('input');input.type='url';input.required=true;input.placeholder='https://…';input.value=scelto===SPENTO?'':(scelto||window.APP_CONFIG?.datiArena||'');label.append(input);
 const buttons=stage('div',null,'inline'),save=stage('button','Collega'),off=stage('button','Scollega'),msg=stage('p');off.type='button';msg.setAttribute('role','status');
 msg.textContent=source.href===localURL.href?'Non collegata: mostra i dati che ha dentro.':'Collegata: legge i risultati nuovi da sola.';
 off.onclick=()=>{localSet('arena-dati',previsto?SPENTO:'');location.reload()};
 form.onsubmit=async e=>{e.preventDefault();const url=remoteURL(input.value);if(!url||!url.startsWith('https://')){msg.textContent='Inserisci un indirizzo HTTPS valido.';return}
  save.disabled=true;try{await fetchData(url);localSet('arena-dati',input.value);location.reload()}catch{msg.textContent='Dati non disponibili a questo indirizzo.'}finally{save.disabled=false}};
 buttons.append(save,off);form.append(label,buttons,msg);det.append(form);view.append(det);
}
function fileLinks(root){
 const files=documentsFor(data,source),items=files.map(f=>{const el=stage('span',f.label+' · Non disponibile','file off');root.append(el);return el});
 if(fixture||data.esempio||offline||!window.Worker)return;
 worker=new Worker(new URL('./documenti-worker.js',import.meta.url));
 worker.onmessage=e=>{const i=e.data;if(!items[i]?.isConnected||!files[i]?.url)return;const a=stage('a',files[i].label+' ↗','file');a.href=files[i].url;items[i].replaceWith(a)};
 worker.postMessage(files.map(f=>f.url));
}
function render(){
 stadiumObserver?.disconnect();worker?.terminate();view.querySelectorAll('.chartHost,.smallChart').forEach(releaseChart);
 const route=current();league=null;tabs();foot();view.replaceChildren();$('#round').textContent=data?.giro?.numero!=null?'Giro '+format(data.giro.numero):'';
 for(const a of document.querySelectorAll('nav a')){if(a.hash==='#'+route||(a.hash==='#oggi'&&route.startsWith('conto/')))a.setAttribute('aria-current',route.startsWith('conto/')?'location':'page');else a.removeAttribute('aria-current')}
 if(!league){const h=stage('h1','Nessuna sfida disponibile');h.tabIndex=-1;view.append(h);return}
 players=roster(league);
 if(route==='mesi')months(view,league,players);
 else if(route==='regole'){fileLinks(rules(view,league,data));connectForm()}
 else if(route.startsWith('conto/')){
  const p=players.find(p=>idOf(p)===route.slice(6));
  if(p)account(view,league,p,players);else {const a=stage('a','Torna alla classifica','back');a.href='#oggi';view.append(stage('h1','Conto non disponibile per questa sfida'),a)}
 }else stadiumObserver=today(view,league,players,data);
 document.title='Arena AI · '+(route==='mesi'?'Mesi':route==='regole'?'Regole':route.startsWith('conto/')?'Il conto':'Oggi');
}
function repaint(){
 const y=window.scrollY,focus=document.activeElement,focused=focus?.id?{id:focus.id}:focus?.getAttribute('href')?{href:focus.getAttribute('href')}:focus?.dataset.league?{league:focus.dataset.league}:null;
 const open=Array.from(view.querySelectorAll('details[open][id]'),e=>e.id);
 const chosen=view.querySelector('.ar-chart-chip[aria-pressed=true] .ar-chart-name')?.textContent;
 const anchor=[...view.querySelectorAll('section,summary,.racer')].find(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.top<innerHeight});
 const hint=anchor&&{type:anchor.tagName,label:anchor.querySelector('h2')?.textContent||anchor.textContent,offset:anchor.getBoundingClientRect().top};
 render();open.forEach(id=>{const e=document.getElementById(id);if(e)e.open=true});
 if(chosen)[...view.querySelectorAll('.ar-chart-chip')].find(b=>b.querySelector('.ar-chart-name')?.textContent===chosen)?.click();
 if(focused){const el=focused.id?document.getElementById(focused.id):focused.href?[...document.links].find(a=>a.getAttribute('href')===focused.href):[...$('#leagues').children].find(b=>b.dataset.league===focused.league);el?.focus({preventScroll:true})}
 const next=hint&&[...view.querySelectorAll(hint.type)].find(e=>(e.querySelector('h2')?.textContent||e.textContent)===hint.label);
 window.scrollTo(0,next?window.scrollY+next.getBoundingClientRect().top-hint.offset:y);
}
async function refresh(manual=false){
 if(running){queued=true;return}running=true;$('#refresh').setAttribute('aria-busy','true');
 try{
  let packet;
  if(!navigator.onLine&&data){offline=true;foot();return}
  try{packet=await fetchData(source)}
  catch{const quando=j=>Date.parse(j?.aggiornato||'')||0;let best=data||previous();
   // l'indirizzo dei dati non risponde: vale la copia più recente fra quella salvata e quella dentro l'app
   if(!fixture&&source.href!==localURL.href){try{const dentro=(await fetchData(localURL)).j;if(!best||quando(dentro)>quando(best))best=dentro}catch{}}
   if(!best)throw Error();packet={j:best,offline:true}}
  const raw=JSON.stringify(packet.j),changed=raw!==serialized,had=!!data;
  offline=packet.offline;data=packet.j;if(!offline&&changed)remember(data);
  if(changed){serialized=raw;had?repaint():render();if(had&&!offline)toast('Dati aggiornati')}else{foot();if(manual&&!offline)toast('I dati sono già aggiornati.')}
 }catch{offline=true;foot();if(!data)view.replaceChildren(stage('h1','Dati non disponibili'),stage('p','Controlla la connessione e premi Aggiorna.'))}
 finally{running=false;$('#refresh').removeAttribute('aria-busy');if(queued){queued=false;void refresh()}}
}
function setSize(big){document.documentElement.classList.toggle('large',big);$('#size').setAttribute('aria-pressed',String(big));$('#size').textContent=big?'A−':'A+'}
setSize(localGet('arena-testo-grande')==='1');$('#size').onclick=()=>{const big=!document.documentElement.classList.contains('large');localSet('arena-testo-grande',big?'1':'0');setSize(big)};
$('#refresh').onclick=()=>refresh(true);window.addEventListener('hashchange',()=>{if(!data)return;render();window.scrollTo(0,0);view.querySelector('h1')?.focus({preventScroll:true})});
$('.skip').onclick=e=>{e.preventDefault();$('#content').focus();$('#content').scrollIntoView()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
window.addEventListener('online',()=>refresh());window.addEventListener('offline',()=>{offline=true;foot()});setInterval(()=>{if(!document.hidden)refresh()},300000);
new ResizeObserver(()=>document.body.style.setProperty('--footer',($('#foot').offsetHeight+18)+'px')).observe($('#foot'));
const cached=previous();if(cached){data=cached;serialized=JSON.stringify(data);offline=!navigator.onLine;render()}
await refresh();
if('serviceWorker' in navigator&&!(window.Android&&typeof Android.shareImage==='function'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
