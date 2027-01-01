// La pagina di chi scrive le lettere (scrivi.html). Le bozze e quelle già mandate restano nella memoria di questo telefono; il collegamento lo fa
// lettere.js e l'anteprima è quella vera: lo stesso foglio e lo stesso trenino che vede papà (trenino.js).
import {DISEGNI,LUNGO,PACCHETTO,lettera,dataVera,nuovoCodice,scriviCollegamento} from './lettere.js';
import {arrivo,apriLettera,condividi,foglio,togliStriscia} from './trenino.js';
import {disegno} from './disegni.js';
import {oraRoma} from './locale.js';
import {conIl} from './giorni.js';
const $=s=>document.querySelector(s),MEMORIA='buongiorno-scrivi',RIGA='C’è posta alla stazione 🚂',MANDATI=60;
const oggi=()=>oraRoma().iso,crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e},tasto=(t,fa,nome)=>{const b=crea('button',t);b.type='button';b.onclick=fa;if(nome)b.setAttribute('aria-label',nome);return b};
const lunga=iso=>new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(iso+'T12:00:00Z'));
const vuoto=()=>({codice:nuovoCodice(),testo:'',disegno:'caffe',giorno:false,quando:''});

// ---- le bozze
const bozza=x=>x&&typeof x==='object'&&/^[0-9a-z]{4,24}$/.test(x.codice||'')?{codice:x.codice,testo:typeof x.testo==='string'?x.testo.slice(0,LUNGO):'',disegno:Object.hasOwn(DISEGNI,x.disegno)?x.disegno:'caffe',giorno:!!x.giorno,quando:dataVera(x.quando)?x.quando:''}:null;
let S={firma:'Manu',lista:[],qui:0,mandati:[]};
try{const j=JSON.parse(localStorage.getItem(MEMORIA))||{};S={firma:typeof j.firma==='string'?j.firma.slice(0,24):'Manu',lista:(Array.isArray(j.lista)?j.lista:[]).map(bozza).filter(Boolean).slice(0,PACCHETTO),qui:j.qui|0,mandati:(Array.isArray(j.mandati)?j.mandati:[]).map(x=>{const b=bozza(x);return b&&{...b,il:typeof x.il==='string'?x.il:''}}).filter(Boolean).slice(0,MANDATI)}}catch{/* si comincia da capo */}
if(!S.lista.length)S.lista=[vuoto()];S.qui=Math.min(Math.max(0,S.qui),S.lista.length-1);
const salva=()=>{try{localStorage.setItem(MEMORIA,JSON.stringify(S))}catch{dire('Non riesco a tenere la bozza: la memoria del telefono è piena.')}},dire=t=>{$('#esito').textContent=t};
const ora=()=>S.lista[S.qui],scritti=()=>S.lista.filter(b=>b.testo.trim()),apre=b=>b.giorno&&b.quando?b.quando:'';
/** Come la riceve papà: stesse parole, stessa firma, stesso giorno. */
const vera=b=>lettera({...b,quando:apre(b),firma:S.firma,scritto:oggi()});

// ---- la pagina
for(const [k,nome] of Object.entries(DISEGNI)){const l=crea('label'),i=crea('input');i.type='radio';i.name='disegno';i.value=k;l.innerHTML=disegno(k);l.append(crea('span',nome));l.prepend(i);$('#figure').append(l)}
$('#giorno').min=oggi();$('#giorno').max=(+oggi().slice(0,4)+3)+'-12-31';
/** Il modulo mostra la lettera che si sta scrivendo. */
function riempi(){
 const b=ora();$('#testo').value=b.testo;$('#firma').value=S.firma;$('#giorno').value=b.quando;for(const r of document.getElementsByName('disegno'))r.checked=r.value===b.disegno;for(const r of document.getElementsByName('quando'))r.checked=(r.value==='giorno')===b.giorno;mostra();
}
function mostra(){
 const b=ora(),resta=LUNGO-b.testo.length,q=$('#resta'),n=scritti().length,v=vera(b),f=foglio(v||{testo:'Es. Domenica passo col caffè',disegno:b.disegno,firma:S.firma,quando:apre(b),scritto:oggi()});
 q.textContent=!b.testo?`Al massimo ${LUNGO} caratteri.`:resta===0?'È pieno: più di così non ci sta.':resta===1?'Resta un carattere.':`Restano ${resta} caratteri.`;q.classList.toggle('poco',resta<20);
 $('#giorno').hidden=!b.giorno;if(!v)f.classList.add('esempio');$('#vista').replaceChildren(f);$('#prova').disabled=!v;
 $('#manda').textContent=n>1?`Manda ${n} lettere su WhatsApp`:'Manda su WhatsApp';
 $('#titoloPacco').textContent=S.lista.length>1?`Il pacchetto: ${S.lista.length} lettere`:'Vuoi mandarne più di una?';$('#spiega').textContent=`Fino a ${PACCHETTO} in un collegamento solo, ognuna con il suo giorno: papà lo tocca una volta, e il trenino torna quando è ora.`;
 $('#altro').disabled=S.lista.length>=PACCHETTO||!b.testo.trim();
 $('#pacco').replaceChildren(...(S.lista.length<2?[]:S.lista.map((x,i)=>{
  const r=crea('article',null,i===S.qui?'qui':''),p=crea('div'),breve=x.testo.trim().replace(/\s+/g,' ')||'Ancora vuota';p.append(crea('strong',breve.length>70?breve.slice(0,69).trim()+'…':breve),crea('small',(apre(x)?'Si apre '+conIl(lunga(apre(x))):x.giorno?'Manca il giorno':'Si apre subito')+(i===S.qui?' · la stai scrivendo':'')));
  const t=crea('span',null,'scriviTasti');r.insertAdjacentHTML('afterbegin',disegno(x.disegno));r.append(p,t);if(i!==S.qui)t.append(tasto('Apri',()=>{S.qui=i;salva();riempi();$('#testo').focus()},'Apri la lettera: '+breve));
  t.append(tasto('Togli',()=>{S.lista.splice(i,1);if(!S.lista.length)S.lista=[vuoto()];if(S.qui>=i&&S.qui>0)S.qui--;salva();riempi();dire('Lettera tolta dal pacchetto.')},'Togli la lettera: '+breve));return r;
 })));
 $('#mandati').hidden=!S.mandati.length;$('#storia').replaceChildren(...S.mandati.map((x,i)=>{
  const r=crea('article'),p=crea('div'),breve=x.testo.trim().replace(/\s+/g,' '),il=x.il&&new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',timeZone:'Europe/Rome'}).format(new Date(x.il));p.append(crea('strong',breve.length>70?breve.slice(0,69).trim()+'…':breve),crea('small',(apre(x)?'Si apre '+conIl(lunga(apre(x))):'Si apriva subito')+(il?' · mandata '+conIl(il):'')));
  const t=crea('span',null,'scriviTasti');r.insertAdjacentHTML('afterbegin',disegno(x.disegno));r.append(p,t);t.append(tasto('Riprendi',()=>{
   if(ora().testo.trim()&&S.lista.length>=PACCHETTO){dire('Il pacchetto è pieno: prima togli una lettera.');return}
   S.mandati.splice(i,1);const {il:_,...b}=x;if(ora().testo.trim()){S.lista.push(b);S.qui=S.lista.length-1}else S.lista[S.qui]=b;salva();riempi();dire('Eccola: correggila e rimandala.');$('#testo').focus()},'Riprendi la lettera: '+breve),
   tasto('Togli',()=>{S.mandati.splice(i,1);salva();mostra()},'Togli dall’elenco: '+breve));return r;
 }));
}
const cambia=()=>{salva();mostra()};
$('#testo').addEventListener('input',e=>{ora().testo=e.target.value;dire('');cambia()});
$('#firma').addEventListener('input',e=>{S.firma=e.target.value;cambia()});
$('#figure').addEventListener('change',e=>{ora().disegno=e.target.value;cambia()});
for(const r of document.getElementsByName('quando'))r.addEventListener('change',()=>{ora().giorno=r.value==='giorno'&&r.checked;cambia();if(ora().giorno){$('#giorno').focus();try{if(!ora().quando)$('#giorno').showPicker()}catch{/* il calendario si apre toccando il campo */}}});
$('#giorno').addEventListener('change',e=>{ora().quando=dataVera(e.target.value)?e.target.value:'';dire('');cambia()});
$('#modulo').addEventListener('submit',e=>e.preventDefault());
$('#altro').onclick=()=>{if(S.lista.length>=PACCHETTO||!ora().testo.trim())return;S.lista.push({...vuoto(),giorno:ora().giorno});S.qui=S.lista.length-1;salva();riempi();$('#testo').focus();$('#testo').scrollIntoView({block:'center'});dire('')};
$('#prova').onclick=async()=>{
 const b=vera(ora());if(!b)return;const {esito,da}=await arrivo({sera:oraRoma().ora>=17,no:'Basta così'});
 if(esito==='apri')await apriLettera(b,{da,rispondi:false,nota:'Così la vede papà. Lui ha anche il tasto «Rispondi».'});
};
addEventListener('pagehide',()=>togliStriscia());

// ---- mandare
/** Il messaggio pronto, oppure niente se manca qualcosa (e lo dice). */
async function messaggio(){
 const lista=scritti();if(!lista.length){dire('Scrivi prima qualcosa.');S.qui=0;$('#testo').focus();return ''}
 const senza=lista.find(b=>b.giorno&&!b.quando),passato=lista.find(b=>apre(b)&&apre(b)<oggi()),storto=senza||passato;
 if(storto){S.qui=S.lista.indexOf(storto);riempi();dire(senza?'Scegli il giorno in cui si apre.':'Quel giorno è già passato: scegline un altro, oppure «Si apre subito».');$('#giorno').focus();return ''}
 return RIGA+'\n'+await scriviCollegamento(location.href,lista.map(b=>({...b,quando:apre(b)})),{firma:S.firma,scritto:oggi()});
}
/** Quelle partite passano in «Già mandate» e il modulo torna vuoto. */
function partiti(testo){
 const il=new Date().toISOString(),via=scritti(),codici=new Set(via.map(b=>b.codice));S.mandati=[...via.map(b=>({...b,il})),...S.mandati.filter(b=>!codici.has(b.codice))].slice(0,MANDATI);S.lista=[vuoto()];S.qui=0;salva();riempi();dire(testo);
}
let occupata=false;
$('#manda').onclick=async()=>{
 if(occupata)return;occupata=true;
 try{const m=await messaggio();if(!m)return;const quanti=scritti().length,r=await condividi(m),arriva=(quanti>1?'Il trenino le porta una alla volta, ognuna il suo giorno.':'Quando papà tocca il collegamento, parte il trenino.')+(m.length>700?' Il messaggio è lungo: se in chat si vede solo l’inizio, papà tocca prima «Leggi tutto».':'');
  if(r==='mandato')partiti('Fatto. '+arriva);else if(r==='copiato')partiti('Messaggio copiato: apri WhatsApp e incollalo nella chat di papà. '+arriva);else if(r==='niente')dire('Qui non riesco né a condividere né a copiare: prova dal telefono, con Chrome.');
 }catch(e){console.error(e);dire('Non riesco a preparare il collegamento. Riprova.')}finally{occupata=false}
};
$('#copia').onclick=async()=>{try{const m=await messaggio();if(!m)return;await navigator.clipboard.writeText(m);dire('Copiato: incollalo nella chat di papà. La bozza resta qui.')}catch{dire('Qui non si può copiare: usa «Manda su WhatsApp».')}};
riempi();
