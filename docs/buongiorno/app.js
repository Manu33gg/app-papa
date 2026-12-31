import {names,drawCard,thumbnail,picture} from './art.js';
import {cardWords,BLOCCHI,DISPOSIZIONI as PRESET} from './papa.js';
import {caricaLibrerie,opzioniSfondo,nomeSfondo,fotoRecenti,ricordaFoto,temaValido} from './sfondi.js';
import {markSent,sent,rapidoOra,salutoCarta,welcome} from './avvio.js';
import {pensieri,augurio} from './dediche.js';
import {caricaFregio} from './fregi.js';
import {edizioneLocale,oraRoma,momentoDi} from './locale.js';
const normDati=u=>{u=(u||'').trim();if(!u)return'';u=u.replace(/\/+$/,'').replace(/\/(buongiorno|arena)$/,'');return/\/data\/buongiorno$/.test(u)?u+'/':u+'/data/buongiorno/'};
// Indirizzo dei dati pubblicati: quello scritto a mano nelle impostazioni, altrimenti quello già dentro l'APK; «nessuno» = scollegata apposta.
const datiRemoti=(()=>{let u='';try{u=localStorage.getItem('buongiorno-dati')||''}catch{}return u==='nessuno'?'':normDati(u)||normDati(window.APP_CONFIG&&APP_CONFIG.datiBuongiorno)})();
const inApp=!!(window.Android&&typeof Android.shareImage==='function');
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],localRoot=new URL('../data/buongiorno/',location.href),dataRoot=datiRemoti?new URL(datiRemoti):localRoot,key='buongiorno-papa-v1';
const icons={dice:'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z M8.5 8.5h.01 M15.5 8.5h.01 M12 12h.01 M8.5 15.5h.01 M15.5 15.5h.01',move:'M12 3v18 M3 12h18 M9 6l3-3 3 3 M9 18l3 3 3-3 M6 9l-3 3 3 3 M18 9l3 3-3 3',cycle:'M3 9a9 9 0 0 1 15-4l2 2 M20 3v5h-5 M21 15a9 9 0 0 1-15 4l-2-2 M4 21v-5h5',card:'M3 5h18v14H3z M6 15l4-4 3 3 2-2 3 3',book:'M5 3h14v18H5z M3 7h4 M3 12h4 M3 17h4 M10 9h6 M10 13h5',archive:'M3 4h18v5H3z M5 10v10h14V10 M9 13h6',settings:'M4 6h7 M15 6h5 M4 12h2 M10 12h10 M4 18h10 M18 18h2 M11 3v6 M7 9v6 M15 15v6',menu:'M3 6h18 M3 12h18 M3 18h18',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',user:'M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M4 20c0-8 16-8 16 0',send:'M21 11.6a9 9 0 0 1-13.2 8L3 21l1.4-4.6A9 9 0 1 1 21 11.6z M8.1 7.3c-.9.4-.8 2.4.4 4.1 1.5 2.1 4.3 4.6 6.3 4 1.1-.3 1.7-1.6 1.4-2l-2-1-1 1c-1.2-.5-2.7-1.9-3.1-3l.7-.9-.9-2.2z',copy:'M8 8h12v13H8z M16 5V3H4v13h1',download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',award:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M9 12l-2 8 5-3 5 3-2-8',image:'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M15.5 9.5h.01',film:'M3 6h12v12H3z M15 10.5l6-3.5v10l-6-3.5'};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
all('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',svg(e.dataset.icon)));
const basePrefs={firma:'',modello:'auto',size:'1',contrast:false,libreria:true,tema:'vario',testi:'misto',salutoSera:'auto',auguri:true,rapido:false,disposizione:'classica'};let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}let prefs={...basePrefs,...saved.prefs,libreria:true},contacts=Array.isArray(saved.contacts)?saved.contacts:[],votes=saved.votes instanceof Object?saved.votes:{};
// Dalla versione 1.3 il tema di partenza è «un po' di tutto»: chi aveva «treni» (era l'unica scelta di partenza) passa al nuovo una volta sola.
if(!(saved.v>=13)&&prefs.tema==='treni')prefs.tema='vario';prefs.tema=temaValido(prefs.tema);
let today,d,leader={},librerie={treni:[],sfondi:[],vignette:[]},index=0,model,recipient='',occasion='',editing='',revision=0,ready=Promise.resolve(),currentFile='oggi.json',busy=false;
const c=()=>d.candidati[index],cap=s=>({claude:'Claude',grok:'Grok',gpt:'GPT',gemini:'Gemini',riserva:'Riserva di Claude'})[s]||(s?s[0].toLocaleUpperCase('it-IT')+s.slice(1):''),fmt=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:1}).format(n),entryKey=()=>d.data+'-'+d.momento;
const create=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
function save(){try{localStorage.setItem(key,JSON.stringify({v:13,prefs,contacts,votes}));return true}catch{say('Memoria locale non disponibile. Le modifiche valgono per questa visita.');return false}}
let timer;function say(s){clearTimeout(timer);$('#notice').textContent=s;timer=setTimeout(()=>$('#notice').textContent='',4500)}
function opt(sel,value,label){sel.add(new Option(label,value))}
function action(title,fn){const b=create('button',title);b.type='button';b.onclick=fn;return b}
function applyPrefs(){document.documentElement.style.setProperty('--testo',18*Number(prefs.size)+'px');dispatchEvent(new Event('resize'));document.body.classList.toggle('contrast',prefs.contrast);const f=$('#prefs').elements;for(const k of ['firma','size','modello','tema','testi','salutoSera'])if(f[k])f[k].value=prefs[k];f.contrast.checked=prefs.contrast;if(f.auguri)f.auguri.checked=prefs.auguri!==false;f.rapido.checked=!!prefs.rapido;$('#quickPref').hidden=!inApp}
function route(){const where=location.hash.slice(1),page=['rubrica','archivio','impostazioni'].includes(where)?where:'carta';all('.view').forEach(x=>x.hidden=x.id!==page);all('nav a').forEach(a=>{const on=a.hash==='#'+page;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');window.scrollTo(0,0)}
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',String($('#nav').classList.toggle('open')));window.addEventListener('hashchange',route);all('nav a').forEach(a=>a.addEventListener('click',()=>{if(a.hash===location.hash)route()}));
const sceltaSfondo=new Map(),chiaveSfondo=()=>entryKey()+'/'+prefs.tema+'/'+c().id;
// Memoria delle foto uscite: quelle dei giorni scorsi passano in fondo al loro gruppo, quelle di oggi non cambiano l'ordine.
const FOTO_USATE='buongiorno-foto-usate';
function fotoUsate(){try{const l=JSON.parse(localStorage.getItem(FOTO_USATE));return Array.isArray(l)?l.filter(u=>u&&typeof u.f==='string'&&typeof u.d==='string'):[]}catch{return []}}
function segnaFoto(p){if(d!==today)return;const prima=fotoUsate(),dopo=ricordaFoto(prima,p,entryKey());if(dopo!==prima){try{localStorage.setItem(FOTO_USATE,JSON.stringify(dopo))}catch{}}}
function fotoDisponibili(){return opzioniSfondo(d,index,librerie,prefs,fotoRecenti(fotoUsate(),entryKey()))}
async function fotoDi(p){
 const roots=/^(treni|sfondi|vignette)\//.test(p)?[localRoot.href,dataRoot.href]:[dataRoot.href];
 for(const root of new Set(roots)){const img=await picture(new URL(p,root).href);if(img)return img}
 return null;
}
function autoModel(){return Object.hasOwn(names,prefs.modello)?prefs.modello:'papa'}
function person(){return contacts.find(p=>p.id===recipient)}
const scritti=new Map();
// ---- Disposizione dei testi sulla cartolina di papà.
// La disposizione dei riquadri (prefs.disposizione: classica, tutto in alto, frase in alto…) vale tutti i giorni finché papà non la cambia.
// Gli spostamenti a mano valgono per la cartolina che ha davanti: se cambia la frase o il personaggio si riparte dalla disposizione scelta,
// perché i riquadri hanno un'altra altezza e i centimetri di prima non tornerebbero più.
const DISPOSIZIONI='buongiorno-disposizioni';
let disposizioni={};try{disposizioni=JSON.parse(localStorage.getItem(DISPOSIZIONI))||{}}catch{}
let sposta=false,scelto='',ultimo=null,natoIndice=0;
const firmaCarta=()=>[c().id,d.nato?.nome||'',words().length,dedication()].join('|');
const aMano=()=>{const v=disposizioni[entryKey()];return v&&v.per===firmaCarta()&&v.blocchi?v.blocchi:{}};
const disposizione=()=>({preset:Object.hasOwn(PRESET,prefs.disposizione)?prefs.disposizione:'classica',blocchi:aMano()});
// il posto dove scrivere lo spostamento di un riquadro (creandolo, e buttando via gli spostamenti di un'altra cartolina)
function manoDi(id){const k=entryKey(),per=firmaCarta();if(!disposizioni[k]||disposizioni[k].per!==per)disposizioni[k]={per,blocchi:{}};const b=disposizioni[k].blocchi;return b[id]||(b[id]={})}
function salvaDisposizioni(){
 const tieni={};for(const k of Object.keys(disposizioni).sort().reverse().slice(0,8))if(disposizioni[k]?.blocchi&&Object.keys(disposizioni[k].blocchi).length)tieni[k]=disposizioni[k];
 disposizioni=tieni;try{localStorage.setItem(DISPOSIZIONI,JSON.stringify(tieni))}catch{}
}
const segni=()=>sposta&&ultimo?.model==='papa'?{scelto}:null;
// ridisegna subito la cartolina già pronta (stessa foto, stesse parole) con i testi dove sono adesso: serve mentre si trascina
function ridisegna(){if(ultimo)drawCard($('#card'),{...ultimo,layout:disposizione(),mark:segni()})}
function aggiornaBarra(){
 $('#moveBar').hidden=!sposta;$('#card').classList.toggle('moving',sposta);$('#muovi').setAttribute('aria-pressed',String(sposta));
 $('#moveHint').textContent=scelto?'Scelto: '+BLOCCHI[scelto]+'. Trascinalo, oppure fallo più grande o più piccolo.':'Tocca un riquadro e trascinalo dove vuoi. Disposizione: '+PRESET[Object.hasOwn(PRESET,prefs.disposizione)?prefs.disposizione:'classica'].split(':')[0].toLowerCase()+'.';
 $('#piu').disabled=$('#meno').disabled=!scelto;
}
function originalWords(){return c().testo.replace(/'/g,'’')}
function draftKey(){return [entryKey(),c().id,recipient,occasion].join('/')}
function words(){return scritti.get(draftKey())?.testo||(occasion?augurio(occasion):originalWords())}
function cardTitle(){return scritti.get(draftKey())?.titolo||occasion||c().titolo}
function editWords(){
 const select=$('#thought'),choices=pensieri[d.momento]||pensieri.mattina;
 select.replaceChildren();opt(select,'','Testo della carta');choices.forEach((v,i)=>opt(select,String(i),v.nome));$('#draft').value=words();
 select.onchange=()=>{$('#draft').value=select.value===''?words():choices[Number(select.value)].testo};
}
$('#useDraft').onclick=()=>{
 const testo=$('#draft').value.trim().replace(/'/g,'’');
 if(!testo){$('#draft').focus();say('Scrivi almeno una parola.');return}
 const options=pensieri[d.momento]||pensieri.mattina;
 const titolo=options.find(v=>v.testo===testo)?.nome||'Un pensiero per te';
 scritti.set(draftKey(),{testo,titolo});$('.wordEditor').open=false;update();say('Parole aggiornate sulla carta.')
};
$('#original').onclick=()=>{scritti.delete(draftKey());occasion='';scritti.delete(draftKey());$('.wordEditor').open=false;update();say('Testo originale ripristinato.')};
function dedication(){return person()&&(person().dedica||occasion)?'Per '+person().nome+' ♥':''}
let renderedPhoto='',renderedGreeting='';
function accessible(greeting){
 const t=cardWords(d);
 const parts=model==='papa'?[greeting,t.date,t.weather,dedication(),t.saint,words(),t.name&&'Oggi nasceva: '+[t.name,t.bio].filter(Boolean).join(', '),prefs.firma]:
 [greeting,d.etichetta_giorno,dedication()||cardTitle(),words(),d.santo?.principale,t.weather&&d.meteo?.citta,t.weather,prefs.firma];
 return parts.filter(Boolean).map(x=>/[.!?…:»]$/.test(x.trim())?x.trim():x.trim()+'.').join(' ');
}
function refreshCanvas(){
 const rev=++revision,selected=c(),cardModel=model,options=fotoDisponibili(),keyFoto=chiaveSfondo();
 $('#share').disabled=$('#download').disabled=true;
 ready=(async()=>{
  let foto='',img=null;
  if(cardModel!=='manifesto'){
   const first=sceltaSfondo.get(keyFoto)||0;
   for(let j=0;j<options.length;j++){
    const slot=(first+j)%options.length,p=options[slot];
    img=await fotoDi(p);if(rev!==revision)return;
    if(img){foto=p;sceltaSfondo.set(keyFoto,slot);segnaFoto(p);break}
   }
  }
  if(rev!==revision)return;
  // le lettere rare dei nomi (Čechov, da Kęty) stanno in un file a parte: si aspetta al massimo tre secondi
  const nomi=cardWords(d);await Promise.race([document.fonts.load('700 48px Lora',nomi.name+nomi.saint).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);if(rev!==revision)return;
  const greeting=salutoCarta(d,prefs),canvas=$('#card');renderedPhoto=foto;renderedGreeting=greeting;
  // la sera di San Silvestro i fuochi nel cielo, se la foto è all'aperto
  const fuochi=d.data.endsWith('12-31')&&d.momento==='sera'&&!/interno|candela|lucine/.test(foto);
  // nei giorni di festa, e per un compleanno, il disegno dorato sotto il saluto: si spegne insieme agli auguri
  const fregio=cardModel==='papa'&&prefs.auguri!==false?await caricaFregio({...d,fuochi},occasion):null;if(rev!==revision)return;
  ultimo={d:{...d,saluto:greeting,fuochi,fregio},c:{...selected,immagine:foto,titolo:cardTitle()},img,model:cardModel,dedication:dedication(),signature:prefs.firma,message:words(),contrast:prefs.contrast};
  if(cardModel!=='papa'&&sposta){sposta=false;scelto='';aggiornaBarra()}
  drawCard(canvas,{...ultimo,layout:disposizione(),mark:segni()});
  canvas.setAttribute('aria-label',accessible(greeting));$('#share').disabled=$('#download').disabled=false;
  $('#loading').hidden=true;
 })();return ready;
}
function update(){const selected=c();$('#story').textContent=cardTitle();$('#verse').textContent=words();$('#by').textContent=cap(selected.autore)+' · '+cap(selected.tipo);const badge=$('#winner');badge.replaceChildren();if(selected.id===d.vincitore){badge.innerHTML=svg('award');badge.append((d.gara&&(d.gara.giudici||[]).length)?'Scelta della giuria':'Testo del giorno')}else badge.textContent='Proposta '+(index+1);if(occasion||scritti.has(draftKey())){badge.textContent='Dedica personale';$('#by').textContent=person()?.nome||'Per tutti'}editWords();$('#position').textContent='Carta '+(index+1)+' di '+d.candidati.length;all('.model').forEach(b=>b.setAttribute('aria-pressed',String(b.value===model)));$('#bg').disabled=model==='manifesto'||fotoDisponibili().length<2;$('#dado').disabled=$('#muovi').disabled=$('#video').disabled=false;$('#chi').disabled=model!=='papa'||!(Array.isArray(d.nati)&&d.nati.length>1);$('#next').disabled=d.candidati.length<2;$('#sent').hidden=!sent(entryKey());$('#recipient').value=recipient;showDuels();refreshCanvas()}
function choose(i,reset=true){index=(i+d.candidati.length)%d.candidati.length;if(reset)model=autoModel();update()}
for(const [v,label] of Object.entries(names)){const b=create('button',null,'model');b.value=v;const pic=create('canvas');pic.setAttribute('aria-hidden','true');thumbnail(pic,v);b.append(pic,label);b.onclick=()=>{if(d){model=v;update()}};$('#models').append(b)}
$('#bg').onclick=async()=>{const key=chiaveSfondo();sceltaSfondo.set(key,(sceltaSfondo.get(key)||0)+1);await refreshCanvas();say('Foto: '+nomeSfondo(renderedPhoto,librerie)+'.')};
$('#next').onclick=()=>{choose(index+1,false);say('Frase cambiata: '+words().split('\n')[0])};
let start,presa=null,attesa=false;
const puntoCarta=e=>{const r=$('#card').getBoundingClientRect(),k=$('#card').width/r.width;return [(e.clientX-r.left)*k,(e.clientY-r.top)*k]};
$('#card').addEventListener('pointerdown',e=>{
 if(sposta){
  // si prende il riquadro sotto il dito (l'ultimo disegnato sta sopra); toccando fuori non si sceglie niente
  const [x,y]=puntoCarta(e),b=[...($('#card')._blocchi||[])].reverse().find(b=>x>=b.x-14&&x<=b.x+b.w+14&&y>=b.y-14&&y<=b.y+b.h+14);
  scelto=b?b.id:'';presa=null;
  if(b){const o=aMano()[b.id]||{};presa={id:b.id,x,y,dx:+o.dx||0,dy:+o.dy||0,b};e.target.setPointerCapture(e.pointerId)}
  aggiornaBarra();ridisegna();e.preventDefault();return;
 }
 start=[e.clientX,e.clientY];e.target.setPointerCapture(e.pointerId)});
$('#card').addEventListener('pointermove',e=>{
 if(!sposta||!presa)return;
 const [x,y]=puntoCarta(e),o=manoDi(presa.id),b=presa.b,canvas=$('#card');
 // il riquadro resta dentro la cartolina: il suo centro non può uscire di più della sua mezza misura
 const mezzoW=b.w/2,mezzoH=b.h/2,cx=b.bx+b.bw/2,cy=b.by+b.bh/2,tra=(v,a,z)=>a>z?0:Math.max(a,Math.min(z,v));
 o.dx=Math.round(tra(presa.dx+x-presa.x,mezzoW-cx,canvas.width-mezzoW-cx));o.dy=Math.round(tra(presa.dy+y-presa.y,mezzoH-cy,canvas.height-mezzoH-cy));
 if(!attesa){attesa=true;requestAnimationFrame(()=>{attesa=false;ridisegna()})}
});
$('#card').addEventListener('pointerup',e=>{
 if(sposta){if(presa){presa=null;salvaDisposizioni()}return}
 if(start){const dx=e.clientX-start[0],dy=e.clientY-start[1];if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)choose(index+(dx<0?1:-1),false)}start=null});
$('#card').addEventListener('pointercancel',()=>{start=null;presa=null});
$('#muovi').onclick=()=>{if(!d)return;sposta=!sposta;scelto='';if(sposta&&model!=='papa'){model='papa';update()}aggiornaBarra();ridisegna();if(sposta)$('#card').scrollIntoView({block:'start',behavior:'smooth'})};
$('#fatto').onclick=()=>{sposta=false;scelto='';aggiornaBarra();ridisegna();salvaDisposizioni();say(Object.keys(aMano()).length?'Fatto: i testi restano dove li hai messi.':'Fatto.')};
const scala=f=>{if(!scelto)return;const o=manoDi(scelto),b=($('#card')._blocchi||[]).find(x=>x.id===scelto),tetto=b?Math.min(1.6,($('#card').width-24)/b.bw,($('#card').height-24)/b.bh):1.6;const nuova=Math.round(Math.min(tetto,Math.max(.6,(+o.s||1)*f))*100)/100;if(f>1&&nuova<=(+o.s||1))say('Più grande di così esce dalla cartolina.');o.s=nuova;ridisegna();salvaDisposizioni()};
$('#piu').onclick=()=>scala(1.08);$('#meno').onclick=()=>scala(1/1.08);
$('#posto').onclick=()=>{delete disposizioni[entryKey()];prefs.disposizione='classica';save();scelto='';salvaDisposizioni();aggiornaBarra();refreshCanvas();say('Testi rimessi al loro posto.')};
// «Disposizione a caso»: un tocco e i riquadri cambiano posto (una delle disposizioni pronte, mai la stessa di prima). Resta anche nei giorni dopo.
$('#caso').onclick=()=>{const altre=Object.keys(PRESET).filter(k=>k!==prefs.disposizione);prefs.disposizione=altre[Math.floor(Math.random()*altre.length)];save();delete disposizioni[entryKey()];scelto='';salvaDisposizioni();aggiornaBarra();refreshCanvas();say('Disposizione: '+PRESET[prefs.disposizione].toLowerCase()+'.')};
// «A caso»: un tocco e cambiano insieme frase, foto e personaggio del giorno. I testi restano dove li ha messi papà.
$('#dado').onclick=async()=>{
 if(!d)return;const n=d.candidati.length;
 if(n>1){let i;do{i=Math.floor(Math.random()*n)}while(i===index);index=i}
 const nati=(d.nati||[]).filter(x=>!x.fondo);if(nati.length>1){let k;do{k=Math.floor(Math.random()*nati.length)}while(k===natoIndice);natoIndice=k;d.nato=nati[k]}
 const quante=fotoDisponibili().length;if(quante>1)sceltaSfondo.set(chiaveSfondo(),Math.floor(Math.random()*quante));
 update();await ready;say('Cartolina nuova, scelta a caso.');
};
$('#chi').onclick=()=>{if(!d||!Array.isArray(d.nati)||d.nati.length<2)return;natoIndice=(natoIndice+1)%d.nati.length;d.nato=d.nati[natoIndice];update();say('Oggi nasceva: '+d.nato.nome+'.')};
function rank(id,counts,empty){const dest=$(id);dest.replaceChildren();const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]);if(!sorted.length){dest.textContent=empty;return}for(const [name,n] of sorted){const e=create('span',cap(name)+' ');e.append(create('b',fmt(n)));dest.append(e)}}
function showDuels(){const root=$('#entries');root.replaceChildren();$('#summary').textContent=d.gara?.riassunto||'';$('#raceTitle').textContent=d.fonte_edizione==='telefono'?'Le frasi di oggi':'La gara di oggi';d.candidati.forEach((v,i)=>{const a=create('article',null,'entry'+(i===index?' current':''));a.append(create('strong',cap(v.autore)+(v.punteggio!=null?' · '+fmt(v.punteggio)+'/10':'')),create('h3',v.titolo),create('small',Object.entries(v.voti||{}).map(([k,n])=>cap(k)+' '+fmt(n)).join(' · ')),create('p',v.commento));const actions=create('div',null,'entryActions');actions.append(action(i===index?'Carta in anteprima':'Apri la carta',()=>{choose(i);$('.preview').scrollIntoView()}));const voted=votes[entryKey()]?.id===v.id;const b=action(voted?'♥ La tua preferita':'♡ Preferisco questa',()=>{if(voted)delete votes[entryKey()];else votes[entryKey()]={id:v.id,author:v.autore};if(save())say(voted?'Voto rimosso.':'Preferenza salvata.');showDuels()});b.setAttribute('aria-pressed',String(voted));actions.append(b);a.append(actions);root.append(a)});rank('#jury',leader.vittorie||{},'Classifica indisponibile.');const counts={};Object.values(votes).forEach(v=>counts[v.author]=(counts[v.author]||0)+1);rank('#myVotes',counts,'Ancora nessun voto.')}
function setPerson(id,greet=''){recipient=id;occasion=greet;if(!d){location.hash='carta';return}const p=person(),best=p?.stile?d.candidati.findIndex(v=>v.stile===p.stile):-1;if(best>=0&&best!==index)choose(best);else update();location.hash='carta'}
$('#recipient').onchange=e=>{if(e.target.value==='add'){e.target.value=recipient;newContact();location.hash='rubrica';$('#contactDetails').open=true}else setPerson(e.target.value)};
function newContact(){editing='';$('#contactForm').reset();$('#contactHeading').textContent='Aggiungi una persona'}
function renderPeople(){const sel=$('#recipient');sel.replaceChildren();opt(sel,'','Per tutti');contacts.forEach(p=>opt(sel,p.id,p.nome));opt(sel,'add','＋ Aggiungi una persona…');sel.value=recipient;const list=$('#contactList');list.replaceChildren();if(!contacts.length)list.append(create('p','La rubrica è ancora vuota.'));contacts.forEach(p=>{const a=create('article'),title=create('div');title.append(create('strong',p.nome),create('small',[p.legame,p.compleanno,p.stile].filter(Boolean).join(' · ')));a.append(title,action('Scegli',()=>setPerson(p.id)),action('Modifica',()=>{editing=p.id;const f=$('#contactForm').elements;for(const k of ['nome','legame','compleanno','stile'])f[k].value=p[k]||'';f.dedica.checked=p.dedica;$('#contactDetails').open=true;$('#contactHeading').textContent='Modifica persona';f.nome.focus()}));list.append(a)});
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();const banners=$('#birthdays');banners.replaceChildren();if(!today||d!==today)return;const now=new Date(),day=String(now.getDate()).padStart(2,'0')+'/'+String(now.getMonth()+1).padStart(2,'0'),sameDate=today.data===now.getFullYear()+'-'+day.slice(3)+'-'+day.slice(0,2);for(const p of contacts){const saint=sameDate&&(today.santo?.nomi||[]).some(n=>norm(p.nome).split(/\s+/).includes(norm(n)));const birthday=p.compleanno===day;if(!saint&&!birthday)continue;const greeting=birthday&&saint?'Buon compleanno e buon onomastico':birthday?'Buon compleanno':'Buon onomastico';const a=create('div',null,'occasion');a.append(create('strong',greeting+', '+p.nome+'!'),action('Apri gli auguri',()=>setPerson(p.id,greeting)));banners.append(a)}}
$('#contactForm').onsubmit=e=>{e.preventDefault();const f=e.target.elements,n=f.nome.value.trim(),b=f.compleanno.value;if(!n){say('Inserisci il nome.');return}if(b){const [day,m]=b.split('/').map(Number),t=new Date(2000,m-1,day);if(t.getMonth()!==m-1||t.getDate()!==day){say('Controlla giorno e mese del compleanno.');return}}const p={id:editing||crypto.randomUUID(),nome:n,legame:f.legame.value.trim(),compleanno:b,stile:f.stile.value,dedica:f.dedica.checked};contacts=[...contacts.filter(x=>x.id!==p.id),p].sort((a,b)=>a.nome.localeCompare(b.nome,'it'));const ok=save();newContact();$('#contactDetails').open=false;renderPeople();setPerson(p.id);if(ok)say('Persona salvata e carta pronta.')};
opt($('#contactForm').elements.stile,'','Qualsiasi');['affettuoso','spiritoso','saggio','festoso'].forEach(s=>opt($('#contactForm').elements.stile,s,cap(s)));opt($('#prefs').elements.modello,'auto','Automatico');Object.entries(names).forEach(([v,l])=>opt($('#prefs').elements.modello,v,l));
$('#prefs').onsubmit=async e=>{
 e.preventDefault();const f=e.target.elements,changed=prefs.tema!==f.tema.value||(f.testi&&prefs.testi!==f.testi.value);
 Object.assign(prefs,{firma:f.firma.value.trim(),size:f.size.value,modello:f.modello.value,contrast:f.contrast.checked,tema:f.tema.value,testi:f.testi?f.testi.value:prefs.testi,salutoSera:f.salutoSera.value,auguri:f.auguri?f.auguri.checked:prefs.auguri,rapido:inApp&&f.rapido.checked,libreria:true});
 const ok=save();applyPrefs();if(changed)await reloadEdition();else if(d){model=autoModel();update()}
 if(ok)say('Impostazioni salvate.')
};
$('#reset').onclick=()=>{for(const key of ['buongiorno-inviate','buongiorno-rapide','buongiorno-benvenuto','buongiorno-foto-usate']){try{localStorage.removeItem(key)}catch{}}scritti.clear();contacts=[];votes={};prefs={...basePrefs};recipient=occasion='';const ok=save();applyPrefs();newContact();renderPeople();choose(d.candidati.findIndex(x=>x.id===d.vincitore));if(ok)say('Dati personali cancellati.')};
const testName=new URL(location.href).searchParams.get('prova');
const fixture=['oggi-mattina','oggi-sera','oggi-testi-lunghi','oggi-senza-dati'].includes(testName)?testName:'';
async function caricaEdizione(){if(fixture){const r=await fetch(new URL('prove/'+fixture+'.json',localRoot));if(!r.ok)throw Error('Prova non disponibile');return r.json()}const adesso=oraRoma(),momento=momentoDi(adesso.ora);let remoto=null;try{remoto=await json('oggi.json')}catch{}if(remoto&&remoto.data===adesso.iso&&(remoto.momento===momento||(momento==='sera'&&remoto.momento==='mattina'&&adesso.ora<20)))return remoto;try{const r=await fetch(new URL('riserva.json',localRoot));const locale=await edizioneLocale(await r.json(),{momento,tema:prefs.tema,remoto:datiRemoti,testi:prefs.testi,foto:x=>opzioniSfondo(x,0,librerie,prefs,fotoRecenti(fotoUsate(),x.data+'-'+x.momento))[0]});if(remoto&&Array.isArray(remoto.archivio))locale.archivio=remoto.archivio;if(remoto&&remoto.data&&!locale.archivio.some(a=>a.data===remoto.data&&a.momento===remoto.momento))locale.archivio=[{data:remoto.data,momento:remoto.momento,file:'oggi.json',remoto:true},...locale.archivio];return locale}catch(e){if(remoto)return remoto;throw e}}
async function json(file){const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),7000);try{const r=await fetch(new URL(file,dataRoot),{signal:ctl.signal});if(!r.ok)throw Error('File indisponibile');const payload=await r.json();if(!payload)throw Error('Edizione assente');return payload}finally{clearTimeout(timer)}}
function activate(data,file){d=data;currentFile=file;occasion='';natoIndice=0;sposta=false;scelto='';aggiornaBarra();renderPeople();choose(Math.max(0,d.candidati.findIndex(v=>v.id===d.vincitore)))}
function renderArchive(){const dest=$('#history');dest.replaceChildren();const records=[{file:'oggi.json',title:'Edizione di oggi',desc:today.etichetta_giorno},...(today.archivio||[]).filter(a=>!(a.remoto&&a.file==='oggi.json'&&today.fonte_edizione!=='telefono')).map(a=>({file:a.file,remoto:a.remoto,title:new Intl.DateTimeFormat('it-IT',{dateStyle:'long'}).format(new Date(a.data+'T12:00:00')),desc:cap(a.momento)}))];for(const row of records){const a=create('article'),label=create('div');label.append(create('strong',row.title),create('small',row.desc));const b=action('Apri',async()=>{b.disabled=true;$('#archiveMsg').textContent='';try{const packet=row.file==='oggi.json'&&!row.remoto?today:await json(row.file);activate(packet,row.file);location.hash='carta'}catch{$('#archiveMsg').textContent='Questa edizione non è disponibile.'}finally{b.disabled=false}});a.append(label,b);dest.append(a)}}
async function png(){await ready;return new Promise((ok,fail)=>$('#card').toBlob(b=>b?ok(b):fail(Error()),'image/png'))}
function download(blob,name){const url=URL.createObjectURL(blob),a=create('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
async function exportCard(share){
 if(busy||!d)return;busy=true;
 try{
  if(sposta){sposta=false;scelto='';aggiornaBarra();ridisegna()}      // i contorni tratteggiati non devono finire nell'immagine
  if(salutoCarta(d,prefs)!==renderedGreeting)refreshCanvas();
  let frame;do{frame=ready;await frame}while(frame!==ready);
  const edition=entryKey(),name=[salutoCarta(d,prefs).replace(/!/g,'').replace(/ /g,'-'),d.data,c().id,model].join('-')+'.png';
  const success=()=>{markSent(edition);if(entryKey()===edition)$('#sent').hidden=false};
  if(inApp){
   const b64=$('#card').toDataURL('image/png').split(',')[1];
   const esito=share?Android.shareImage(b64,name,''):Android.saveImage(b64,name);
   if(esito&&!/^(errore|error|annullat|cancel|false)/i.test(String(esito))){if(share)success();else say('Immagine salvata nelle foto.')}
   else say(share?'Condivisione non riuscita.':'Salvataggio non riuscito.');
   return;
  }
  const blob=await png(),file=new File([blob],name,{type:'image/png'});
  if(share&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file]});success();return}catch(err){if(err.name==='AbortError')return}
  }
  download(blob,name);say('Cartolina pronta da salvare.')
 }catch{say('Impossibile preparare la cartolina. Riprova.')}finally{busy=false}
}
$('#share').onclick=()=>exportCard(true);$('#download').onclick=()=>exportCard(false);$('#copy').onclick=async()=>{const s=accessible(salutoCarta(d,prefs));try{await navigator.clipboard.writeText(s);say('Testo copiato.')}catch{const t=create('textarea');t.value=s;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();say(ok?'Testo copiato.':'Copia non disponibile in questo browser.')}};
// «Fai un video»: la stessa cartolina che si muove per otto secondi, preparata sul telefono (video.js, che si carica solo a questo tocco).
// Il tasto compare a cartolina pronta, solo dove il browser sa fare un MP4; mai nelle APK, che le immagini le mandano per conto loro.
async function mostraVideo(){if(window.Android)return;try{const {strade}=await import('./video-codec.js');$('#video').hidden=!(await strade()).length}catch{/* senza tasto si manda l'immagine */}}
$('#video').onclick=async()=>{
 if(busy||!d)return;busy=true;
 try{
  if(sposta){sposta=false;scelto='';aggiornaBarra();ridisegna()}
  if(salutoCarta(d,prefs)!==renderedGreeting)refreshCanvas();
  let frame;do{frame=ready;await frame}while(frame!==ready);
  const edition=entryKey(),{apriVideo}=await import('./video.js');
  await apriVideo({...ultimo,layout:disposizione()},{occasione:occasion,carta:$('#card'),nome:[renderedGreeting.replace(/!/g,'').replace(/ /g,'-'),d.data].join('-'),dire:say,scarica:download,
   icone:{invia:svg('send'),salva:svg('download')},mandata:()=>{markSent(edition);if(entryKey()===edition)$('#sent').hidden=false}});
 }catch(err){console.error(err);say('Il video non si apre. Manda la cartolina come sempre.')}finally{busy=false}
};
let loadId=0,fattaPer='',ultimoTocco=0;
const momentoAdesso=()=>{const a=oraRoma();return a.iso+'-'+momentoDi(a.ora)};
for(const e of ['pointerdown','keydown','input'])document.addEventListener(e,()=>{ultimoTocco=Date.now()},{capture:true,passive:true});
const prepareAssets=async()=>{
 const fonts=['400 48px Lora','600 48px Lora','700 48px Lora','italic 400 48px Lora','italic 600 48px Lora','600 48px Caveat','400 48px Playball'];
 [leader,librerie]=await Promise.all([json('classifica.json').catch(()=>({})),caricaLibrerie([localRoot,dataRoot]),Promise.all(fonts.map(f=>document.fonts.load(f).catch(()=>{})))]);      // meglio la cartolina con un altro carattere che nessuna cartolina
 if(librerie.vignette.some(v=>!v.tema))for(const sel of all('select[name="tema"]'))if(![...sel.options].some(o=>o.value==='paesaggi')){sel.add(new Option('Solo paesaggi','paesaggi'),sel.options[2]||null);if(prefs.tema==='paesaggi')sel.value='paesaggi'}
};
const assets=prepareAssets();
async function reloadEdition(){
 const id=++loadId;await assets;if(id!==loadId)return;fattaPer=momentoAdesso();const edition=await caricaEdizione();if(id!==loadId)return;
 today=edition;activate(today,'oggi.json');renderArchive();await ready;
}
applyPrefs();route();renderPeople();
const first=welcome(prefs,inApp,async values=>{
 if(values){const changed=prefs.tema!==values.tema;Object.assign(prefs,values);save();applyPrefs();if(changed){await reloadEdition();return}if(d)update()}
});
try{
 await reloadEdition();
 // Il telefono tiene l'app aperta per giorni: quando arriva la sera o cambia il giorno la cartolina si rifà da sola.
 // Mai sotto le dita di papà: si aspettano due minuti senza tocchi e, se sta spostando i testi, che abbia finito.
 let rifaccio=false;
 const controllaOra=async()=>{
  if(document.hidden||!d||busy||rifaccio)return;
  if(!fixture&&fattaPer!==momentoAdesso()&&!sposta&&Math.abs(Date.now()-ultimoTocco)>120000){
   rifaccio=true;$('#loading').hidden=false;$('#share').disabled=$('#download').disabled=true;
   try{await reloadEdition();say(today.momento==='sera'?'È pronta la cartolina della sera.':'È pronta la cartolina di oggi.')}
   catch(err){console.error(err);refreshCanvas()}
   finally{rifaccio=false}
   return;
  }
  if(salutoCarta(d,prefs)!==renderedGreeting)refreshCanvas();
 };
 document.addEventListener('visibilitychange',controllaOra);setInterval(controllaOra,60000);
 if(!first&&!fixture&&(!location.hash||location.hash==='#carta')&&rapidoOra(d,prefs,inApp))await exportCard(true);
 mostraVideo();
 if('serviceWorker' in navigator&&!inApp)navigator.serviceWorker.register('./sw.js').catch(()=>say('Modalità offline non disponibile.'));
}catch(err){console.error(err);$('#loading').hidden=false;$('#loading').textContent='Carta non disponibile. Riapri la pagina per riprovare.'}
