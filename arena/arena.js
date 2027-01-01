import {records,date,format,str,roster,perSoldi,articolo} from './dati.js';
import {releaseChart} from './grafico.js';
import {today,months,rules,idOf} from './pagine.js';
import {rounds} from './giri.js';
import {market} from './mercato.js';
import {account} from './scheda.js';
import {forecasts} from './previsioni.js';
import {shareStandings} from './condividi.js';
import {segnala} from './segnala.js';
import {giornale} from './edicola.js';
import {h} from './ui.js';
import {proteggiDati,cercaVersioni,allaClassifica} from './telefono.js';
import {dimentica} from './archivio.js';
import {source,localURL,fixture,localGet,localSet,remoteURL,previous,fetchData,fetchNew,remember,documentsFor,SPENTO,scelto,previsto} from './sorgente.js';

const $=s=>document.querySelector(s),view=$('#view'),root=document.documentElement;
const SCALE=['small','normal','large','xlarge'];
let data,serialized='',corsa=null,sotto='oggi',league,players=[],selected=localGet('arena-sfida'),worker,offline=false,running=false,queued=false,noticeTimer,sharing=false;
const leagueId=(l,i)=>str(l.id,'lega-'+i);
function toast(text){clearTimeout(noticeTimer);$('#notice').textContent=text;noticeTimer=setTimeout(()=>$('#notice').textContent='',4000)}
document.addEventListener('arena:avviso',e=>toast(e.detail));     // i messaggi brevi delle altre pagine
function current(){try{return decodeURIComponent(location.hash.slice(1))||'oggi'}catch{return 'oggi'}}
// «#corsa» (la gara in 3D) e «#bar» (le battute della sera in grande) si aprono sopra l'app, a tutto schermo; sotto resta la pagina di prima, allo stesso punto. Il codice arriva solo adesso.
const sopra=()=>['corsa','bar'].includes(current()),pagina=()=>sopra()?sotto:(sotto=current());
const apriSopra=daQui=>current()==='bar'?apriIlBar(daQui):apriLaCorsa(daQui);
async function apriIlBar(daQui){
 if(corsa||!data)return;const mia=corsa={chiudi(){},aggiorna(){}},chiudi=()=>{if(daQui)history.back();else location.replace('#oggi')};
 try{const {apriBar}=await import('./bar/grande.js');if(corsa!==mia)return;const aperto=await apriBar({data,players,suChiudi:chiudi,dico:toast});
  if(corsa!==mia)aperto?.chiudi();else if(aperto)corsa=aperto;else{corsa=null;toast('Il bar apre la sera, dopo la chiusura della borsa.');if(current()==='bar')location.replace('#oggi')}
 }catch{if(corsa===mia){corsa=null;toast('Il bar non si apre. Controlla la connessione e riprova.');if(current()==='bar')chiudi()}}
}
// «#tuo-conto»: il conto di papà. Il suo codice si carica solo quando si apre; da lì in poi si disegna subito, come le altre pagine.
const CONTO=/^tuo-conto(\/|$)/;let mioConto=null;
function tuoConto(route){
 if(mioConto){mioConto.pagina(view,route,data,{dico:toast,rifai:()=>{if(CONTO.test(pagina()))repaint()}});return}
 view.append(h('p','empty','Apro il conto…'));
 import('./conto.js').then(async m=>{await m.pronto;mioConto=m;if(CONTO.test(pagina())){render();view.querySelector('h1')?.focus({preventScroll:true})}})
  .catch(()=>{if(!mioConto&&CONTO.test(pagina()))view.replaceChildren(h('p','empty','Il conto non si apre. Controlla la connessione e premi Aggiorna.'))});
}
async function apriLaCorsa(daQui){
 if(corsa||!data)return;const mia=corsa={chiudi(){},aggiorna(){}},chiudi=()=>{if(daQui)history.back();else location.replace('#oggi')};
 try{const {apriCorsa}=await import('./corsa/corsa.js');if(corsa!==mia)return;
  const aperta=await apriCorsa({data,sfida:selected,suChiudi:chiudi,suSfida:id=>{selected=id;localSet('arena-sfida',id);render()}});
  if(corsa===mia)corsa=aperta;else aperta.chiudi();
 }catch{if(corsa===mia){corsa=null;toast('La corsa non si apre. Controlla la connessione e riprova.');if(current()==='corsa')chiudi()}}
}

// ---- lettura: grandezza del testo e contrasto (restano salvati sul telefono)
function aspect(){document.dispatchEvent(new Event('arena:aspetto'))}
// Il passo più vicino che cambia davvero la misura: se il testo del telefono è già grande c'è un tetto (arena.css), e certi passi darebbero lo stesso risultato.
const PX=[16,18,20,22],misura=i=>Math.min(27,Math.max(16,PX[i]*(parseFloat(getComputedStyle(root).getPropertyValue('--sistema'))||1)));
function passo(verso){let i=SCALE.indexOf(root.dataset.fontScale);const ora=misura(i);do i+=verso;while(SCALE[i]&&misura(i)===ora);return SCALE[i]}
function setScale(s){
 if(!SCALE.includes(s))s='normal';root.dataset.fontScale=s;localSet('arena-testo',s);
 $('#testoMeno').disabled=!passo(-1);$('#testoPiu').disabled=!passo(1);$('#testoNormale').classList.toggle('is-active',s==='normal');
 $('#testoNormale').setAttribute('aria-pressed',String(s==='normal'));aspect();
}
function setContrast(high){root.dataset.contrast=high?'high':'standard';localSet('arena-contrasto',high?'high':'standard');$('#contrasto').setAttribute('aria-pressed',String(high));aspect()}
$('#testoMeno').onclick=()=>setScale(passo(-1)||root.dataset.fontScale);
$('#testoPiu').onclick=()=>setScale(passo(1)||root.dataset.fontScale);
$('#testoNormale').onclick=()=>setScale('normal');
$('#contrasto').onclick=()=>setContrast(root.dataset.contrast!=='high');
setScale(root.dataset.fontScale);setContrast(root.dataset.contrast==='high');

// Il bollino in alto dice tutto sull'aggiornamento: quando, se c'è rete, se la borsa è aperta e quando c'è il prossimo giro.
function foot(){
 const quando=date(data?.aggiornato,'time'),t=Date.parse(data?.prossimo_giro_t||''),oggi=new Date().toDateString();
 const fermi=Number.isFinite(t)&&Date.now()-t>6*36e5,giorni=Math.max(1,Math.round((Date.now()-Date.parse(data?.aggiornato||''))/864e5));
 const prossimo=Number.isFinite(t)&&!fermi?'· prossimo giro '+(new Date(t).toDateString()===oggi?'':date(data.prossimo_giro_t,'short')+' ')+date(data.prossimo_giro_t,'hour'):'';
 $('#sample').hidden=data?.esempio!==true;
 const pill=$('#stato'),prov=records(data?.leghe).find(l=>l.provvisorio)?.provvisorio;
 pill.classList.toggle('is-offline',offline||fermi);pill.classList.toggle('is-live',!offline&&!!prov);
 $('#statoTesto').textContent=offline?'Senza rete · dati '+articolo('del',quando):fermi?'Dati fermi da '+giorni+(giorni===1?' giorno':' giorni'):(prov?'Borsa aperta · prezzi delle '+str(prov.alle,''):'Aggiornato '+quando);
 $('#statoProssimo').textContent=offline?'':prossimo;
 pill.title=str(data?.avviso,'');
}
// Sul telefono i tasti del testo stanno dietro «Aa», per lasciare spazio alla classifica.
$('#lettura').onclick=()=>{const open=!$('#barra').classList.contains('is-open');$('#barra').classList.toggle('is-open',open);$('#lettura').setAttribute('aria-expanded',String(open))};
function tabs(){
 const bar=$('#leagues'),leagues=records(data?.leghe),meta=$('#leagueMeta');
 if(!leagues.some((l,i)=>leagueId(l,i)===selected))selected=leagues.length?leagueId(leagues[0],0):'';
 bar.replaceChildren();league=null;
 leagues.forEach((l,i)=>{
  const id=leagueId(l,i),on=id===selected;if(on)league=l;
  const sub=str(l.sottotitolo,''),leva=/anche a leva/i.test(sub)?'Anche a leva':/senza leva/i.test(sub)?'Senza leva':'';
  const soldi=perSoldi(l),b=h('button','league-tab'+(soldi?' is-soldi':''),h('span','league-tab-top',h('span','league-tab-name',str(l.nome,'Sfida '+(i+1))),h('span','league-tab-cap',format(l.capitale,0)+' '+(l.valuta==='EUR'?'€':str(l.valuta,'')))),
   h('span','league-tab-desc',[soldi?'vince chi ne ha di più, l’indice non conta':'contro '+str(l.benchmark?.nome,'l’indice'),leva].filter(Boolean).join(' · ')));
  b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(on));b.dataset.league=id;
  b.onclick=()=>{if(selected===id)return;selected=id;localSet('arena-sfida',id);render();$('#leagues [aria-selected=true]')?.focus({preventScroll:true})};
  bar.append(b);
 });
 bar.hidden=leagues.length<2;
 if(league){
  const bits=[h('span','league-meta-strong',str(league.sottotitolo,''))];
  if(league.ultima_data)bits.push(h('span',null,'Prezzi di Borsa Italiana del ',h('strong','league-meta-strong',date(league.ultima_data,'day'))));
  meta.replaceChildren(...bits.flatMap((b,i)=>i?[h('span','meta-sep','•'),b]:[b]));meta.hidden=false;
 }else meta.hidden=true;
}
function connectForm(){
 const det=h('details','panel more connect');det.id='collegamento';det.append(h('summary',null,'Collegamento ai dati della gara'));
 const form=h('form'),label=h('label',null,'Indirizzo delle app'),input=h('input');input.type='url';input.required=true;input.placeholder='https://…';input.value=scelto===SPENTO?'':(scelto||window.APP_CONFIG?.datiArena||'');label.append(input);
 const save=h('button','primary','Collega'),off=h('button',null,'Scollega'),msg=h('p','muted');off.type='button';msg.setAttribute('role','status');
 msg.textContent=source.href===localURL.href?'Non collegata: mostra i dati che ha dentro.':'Collegata: legge i risultati nuovi da sola.';
 off.onclick=()=>{localSet('arena-dati',previsto?SPENTO:'');location.reload()};
 form.onsubmit=async e=>{e.preventDefault();const url=remoteURL(input.value);if(!url||!url.startsWith('https://')){msg.textContent='Inserisci un indirizzo HTTPS valido.';return}
  save.disabled=true;try{await fetchData(url);localSet('arena-dati',input.value);location.reload()}catch{msg.textContent='Dati non disponibili a questo indirizzo.'}finally{save.disabled=false}};
 form.append(label,h('div','inline',save,off),msg);det.append(form);view.append(det);
}
function fileLinks(box){
 const files=documentsFor(data,source),items=files.map(f=>{const el=h('span','file off',f.label+' · non disponibile');box.append(el);return el});
 if(fixture||data.esempio||offline||!window.Worker)return;
 worker=new Worker(new URL('./documenti-worker.js',import.meta.url));
 worker.onmessage=e=>{const i=e.data;if(!items[i]?.isConnected||!files[i]?.url)return;const a=h('a','file',files[i].label+' ↗');a.href=files[i].url;a.target='_blank';a.rel='noopener';items[i].replaceWith(a)};
 worker.postMessage(files.map(f=>f.url));
}
async function share(l,list){
 if(sharing)return;sharing=true;toast('Preparo l’immagine della classifica…');
 try{await shareStandings(l,list,data,toast)}catch{toast('Impossibile preparare l’immagine. Riprova.')}finally{sharing=false}
}
function render(){
 worker?.terminate();view.querySelectorAll('.chart-host').forEach(releaseChart);
 const route=pagina(),carta=route==='giornale'||route.startsWith('giornale/');tabs();foot();view.replaceChildren();
 const scheda=route.startsWith('conto/')||CONTO.test(route);for(const a of document.querySelectorAll('.pages a')){const on=a.hash==='#'+route||(a.hash==='#oggi'&&scheda);if(on)a.setAttribute('aria-current',scheda?'location':'page');else if(carta&&a.hash==='#mesi')a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}
 if(!league){const t=h('h1',null,'Nessuna sfida disponibile');t.tabIndex=-1;view.append(t);return}
 players=roster(league);
 root.toggleAttribute('data-giornale',carta);
 $('#sfide').hidden=route==='previsioni'||carta||CONTO.test(route);     // le previsioni, il giornale e il conto di papà sono gli stessi per tutte le sfide
 if(carta)giornale(view,route.slice(9),data,toast);
 else if(route==='mesi')months(view,league,players,data);
 else if(route==='giri')rounds(view,league,players,data);
 else if(route==='mercato')market(view,league,players,data);
 else if(route==='previsioni')forecasts(view,league,players,data);
 else if(route==='regole'){fileLinks(rules(view,league,data));connectForm();view.append(segnala(data,league,toast))}
 else if(CONTO.test(route))tuoConto(route);
 else if(route.startsWith('conto/')){
  const p=players.find(p=>idOf(p)===route.slice(6));
  if(p)account(view,league,p,players,data);else{const a=h('a','back','‹ Torna alla classifica');a.href='#oggi';const t=h('h1',null,'Conto non disponibile in questa sfida');t.tabIndex=-1;view.append(a,t)}
 }else today(view,league,players,data,{share,toast});
 const p=route.startsWith('conto/')&&players.find(p=>idOf(p)===route.slice(6));
 if(!corsa)document.title='Arena AI · '+({mesi:'Mesi',giri:'Giri',regole:'Regole',mercato:'Mercato',previsioni:'Previsioni'}[route]||(CONTO.test(route)?'Il tuo conto':carta?'La Voce dell’Arena':p?p._label:'Oggi'));
}
function repaint(){
 const y=window.scrollY,focus=document.activeElement;
 const focused=focus?.id?{id:focus.id}:focus?.getAttribute?.('href')?{href:focus.getAttribute('href')}:focus?.dataset?.league?{league:focus.dataset.league}:null;
 const open=Array.from(view.querySelectorAll('details[open][id]'),e=>e.id);
 const anchor=[...view.querySelectorAll('section,details')].find(e=>{const b=e.getBoundingClientRect();return b.top>=0&&b.top<innerHeight});
 const hint=anchor&&{label:anchor.querySelector('h1,h2,summary')?.textContent||'',offset:anchor.getBoundingClientRect().top};
 render();open.forEach(id=>{const e=document.getElementById(id);if(e){e.riempi?.();e.open=true}});
 if(focused){const el=focused.id?document.getElementById(focused.id):focused.href?[...document.links].find(a=>a.getAttribute('href')===focused.href):[...$('#leagues').children].find(b=>b.dataset.league===focused.league);el?.focus({preventScroll:true})}
 const next=hint&&hint.label&&[...view.querySelectorAll('section,details')].find(e=>(e.querySelector('h1,h2,summary')?.textContent||'')===hint.label);
 window.scrollTo(0,next?window.scrollY+next.getBoundingClientRect().top-hint.offset:y);
}
async function refresh(manual=false){
 if(running){queued=true;return}running=true;$('#refresh').setAttribute('aria-busy','true');
 try{
  let packet;
  if(!navigator.onLine&&data){offline=true;foot();if(manual)toast('Senza rete: restano i dati di prima.');return}
  try{packet=await fetchNew(data)}
  catch{const quando=j=>Date.parse(j?.aggiornato||'')||0;let best=data||(await previous())?.j;
   // l'indirizzo dei dati non risponde: vale la copia più recente fra quella salvata e quella dentro l'app
   if(!fixture&&source.href!==localURL.href){try{const dentro=(await fetchData(localURL)).j;if(!best||quando(dentro)>quando(best))best=dentro}catch{}}
   if(!best)throw Error();packet={j:best,offline:true}}
  const had=!!data,raw=packet.uguale||packet.j===data?serialized:packet.testo||JSON.stringify(packet.j),changed=raw!==serialized;
  offline=packet.offline;if(changed){data=packet.j;dimentica();corsa?.aggiorna(data)}if(!offline&&changed)remember(raw);
  if(changed){serialized=raw;had?repaint():render();if(had&&!offline)toast('Dati aggiornati.')}else{foot();if(manual)toast(offline?'Senza rete: restano i dati di prima.':'I dati sono già aggiornati.')}
 }catch{offline=true;foot();if(!data){const t=h('h1',null,'Dati non disponibili');view.replaceChildren(t,h('p','empty','Controlla la connessione e premi Aggiorna.'))}}
 finally{running=false;$('#refresh').removeAttribute('aria-busy');if(queued){queued=false;void refresh()}}
}
$('#refresh').onclick=()=>refresh(true);
window.addEventListener('hashchange',()=>{
 if(!data)return;if(sopra()){void apriSopra(true);return}
 if(corsa){corsa.chiudi();corsa=null;if(current()===sotto)return}     // chiusa la corsa, o il bar, si torna alla pagina di prima, dov'era
 render();window.scrollTo(0,0);view.querySelector('h1')?.focus({preventScroll:true})});
$('.skip-link').onclick=e=>{e.preventDefault();$('#content').focus();$('#content').scrollIntoView()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
window.addEventListener('online',()=>refresh());window.addEventListener('offline',()=>{offline=true;foot()});
setInterval(()=>{if(!document.hidden)refresh()},300000);setInterval(()=>{if(data&&!document.hidden)foot()},60000);
new ResizeObserver(()=>document.body.style.setProperty('--footer',($('#foot').offsetHeight+18)+'px')).observe($('#foot'));
new ResizeObserver(()=>document.body.style.setProperty('--topbar',(getComputedStyle($('#top')).position==='sticky'?$('#top').offsetHeight:0)+'px')).observe($('#top'));
proteggiDati();
const cached=await previous();if(cached&&!data){data=cached.j;serialized=cached.testo;offline=!navigator.onLine;render();allaClassifica();if(cached.diPrima)remember(serialized)}
await refresh();allaClassifica();if(sopra())void apriSopra(false);
// Quando arriva una versione nuova dell'app (il service worker nuovo prende il controllo) lo si dice subito, con il tasto per caricarla.
if('serviceWorker' in navigator&&!(window.Android&&typeof Android.shareImage==='function')){
 const had=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register('./sw.js').then(cercaVersioni).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)$('#aggiornata').hidden=false});
}
$('#ricarica').onclick=()=>location.reload();
