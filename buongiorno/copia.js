// «Copia di sicurezza», nella pagina Rubrica: la rubrica, la firma, le impostazioni, le lettere ricevute e i giorni del plastico in un file che resta sul telefono.
// Il file nasce e si rilegge solo quando papà tocca il tasto; non va da nessuna parte. Dentro non finisce mai la chiave del «Ritocco con Claude».
import {lettera,leggiLista,mettiVia,nelCassetto,salvaLista} from './lettere.js';
import {oraRoma} from './locale.js';
import {conIl} from './giorni.js';
export const TIPO='copia-buongiorno',VERSIONE=1;
const CHIAVE='buongiorno-papa-v1',QUANDO='buongiorno-copia',STILI=['','affettuoso','spiritoso','saggio','festoso'],TROPPO=2e6;
const pulito=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,max):'';
const uguale=n=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
/** Giorno e mese che esistono davvero, 29 febbraio compreso. */
export function giornoVero(v){const m=/^(\d{2})\/(\d{2})$/.exec(v);if(!m)return false;const g=new Date(2000,m[2]-1,+m[1]);return g.getMonth()===m[2]-1&&g.getDate()===+m[1]}
const persona=p=>{if(!p||typeof p!=='object')return null;const nome=pulito(p.nome,45),compleanno=pulito(p.compleanno,5);return nome?{nome,legame:pulito(p.legame,40),compleanno:giornoVero(compleanno)?compleanno:'',stile:STILI.includes(p.stile)?p.stile:'',dedica:p.dedica!==false}:null};
// le impostazioni che si copiano e com'è fatto un valore buono; «lecito» dice se la scelta c'è ancora nell'app
const IMPOSTAZIONI={firma:'testo',size:v=>/^\d(\.\d{1,2})?$/.test(v)&&+v>=.5&&+v<=1.5,modello:'scelta',tema:'scelta',testi:'scelta',salutoSera:'scelta',disposizione:v=>/^[a-z-]{1,24}$/i.test(v),contrast:'si-no',auguri:'si-no'};
function impostazioni(x,lecito=()=>true){
 const out={};if(!x||typeof x!=='object')return out;
 for(const [k,prova] of Object.entries(IMPOSTAZIONI)){const v=x[k];if(v===undefined||v===null)continue;
  if(prova==='si-no'){if(typeof v==='boolean')out[k]=v}else if(prova==='testo'){if(pulito(v,42))out[k]=pulito(v,42)}else if(prova==='scelta'){if(typeof v==='string'&&v.length<25&&lecito(k,v))out[k]=v}else if(prova(String(v)))out[k]=String(v)}
 return out;
}

// le lettere si copiano tutte, anche quelle che devono ancora arrivare: su un telefono nuovo le sorprese dell'anno andrebbero perse
const data=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?v:'',daCopiare=x=>{const b=lettera(x);return b&&{...b,arrivato:data(x.arrivato),letto:data(x.letto)}};
// il conto dei pezzi del plastico (plastico/conta.js, che index.html legge prima di tutto): nel file vanno solo i giorni in cui sono arrivati
const conto=()=>globalThis.ContaPlastico;
/** Il contenuto del file: quello che c'è sul telefono adesso. */
export function componi(salvati,adesso=new Date(),lettere=[],plastico=null){
 const sue=lettere.map(daCopiare).filter(Boolean);
 return {tipo:TIPO,versione:VERSIONE,app:'Buongiorno di papà',creata:adesso.toISOString(),rubrica:(salvati?.contacts||[]).map(persona).filter(Boolean),impostazioni:impostazioni(salvati?.prefs),...(sue.length?{lettere:sue}:{}),...(plastico?{plastico}:{})};
}
/** Rilegge un file: {copia} se va bene, {errore} con parole semplici se no. Si tiene solo quello che è fatto come deve. */
export function rileggi(testo,lecito){
 const no='Questo file non è una copia del Buongiorno. Cerca quello che si chiama «buongiorno-copia».';let j;
 if(typeof testo!=='string'||testo.length>TROPPO)return {errore:no};
 try{j=JSON.parse(testo.replace(/^\uFEFF/,''))}catch{return {errore:no}}
 if(!j||typeof j!=='object'||j.tipo!==TIPO||typeof j.versione!=='number'||!Array.isArray(j.rubrica))return {errore:no};
 if(j.versione>VERSIONE)return {errore:'Questa copia è stata fatta con un’app più nuova. Aggiorna l’app e riprova.'};
 const viste=new Set(),rubrica=[];for(const x of j.rubrica.slice(0,1000)){const p=persona(x);if(p&&!viste.has(uguale(p.nome))){viste.add(uguale(p.nome));rubrica.push(p)}}
 const lettere=(Array.isArray(j.lettere)?j.lettere:[]).slice(0,400).map(daCopiare).filter(Boolean),copia={creata:Number.isFinite(Date.parse(j.creata))?j.creata:'',rubrica,impostazioni:impostazioni(j.impostazioni,lecito),...(lettere.length?{lettere}:{})};
 const C=conto(),plastico=C?.dalFile(j.plastico,[C.oggi(),copia.creata&&C.oggi(new Date(copia.creata))].sort().at(-1));if(plastico)copia.plastico=plastico;
 return rubrica.length||lettere.length||plastico||Object.keys(copia.impostazioni).length?{copia}:{errore:'In questa copia non c’è niente da riprendere.'};
}
/** Mette insieme quello che c'è e la copia. Nessuno sparisce: chi c'è già resta com'è (si riempiono solo i campi vuoti), gli altri si aggiungono. */
export function unisci(salvati,copia,nuovoId=()=>crypto.randomUUID()){
 const ora=(salvati?.contacts||[]).map(p=>({...p})),per=new Map(ora.map(p=>[uguale(String(p.nome||'')),p]));let aggiunte=0;
 for(const p of copia.rubrica){const gia=per.get(uguale(p.nome));if(gia){for(const k of ['legame','compleanno','stile'])if(!gia[k]&&p[k])gia[k]=p[k]}else{ora.push({id:nuovoId(),...p});aggiunte++}}
 ora.sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'it'));
 return {dati:{...salvati,v:salvati?.v||13,prefs:{...salvati?.prefs,...copia.impostazioni},contacts:ora,votes:salvati?.votes||{}},aggiunte,gia:copia.rubrica.length-aggiunte};
}

const persone=n=>n===1?'una persona':n+' persone',carte=n=>n===1?'una lettera':n+' lettere',pezzi=n=>n===1?'un pezzo del plastico':n+' pezzi del plastico';
/** Quante lettere si possono nominare: di quelle che devono ancora arrivare non si dice niente, sono una sorpresa. */
const visibili=l=>nelCassetto(l||[],oraRoma().iso).length;
const giorno=iso=>new Intl.DateTimeFormat('it-IT',{dateStyle:'long'}).format(new Date(iso));
export function monta(){
 const rubrica=document.querySelector('#rubrica');if(!rubrica||document.querySelector('#copia'))return;
 const box=document.createElement('details');box.id='copia';box.className='subcard';
 box.innerHTML='<summary>Copia di sicurezza</summary><p>La rubrica, la firma, le impostazioni'+(visibili(leggiLista())?', le lettere ricevute':'')+' e i pezzi del plastico in un file che resta a te. Serve se cambi telefono o se qualcosa si cancella. Le foto che hai scelto tu non ci entrano: restano sul telefono.</p>'+
  '<div class="tools"><button type="button" id="copiaSalva">Salva una copia</button><button type="button" id="copiaRiprendi">Riprendi la copia</button></div>'+
  '<input type="file" id="copiaFile" accept=".json,application/json" aria-label="Scegli il file della copia" hidden><p id="copiaStato" role="status"></p>'+
  '<div class="tools" id="copiaConferma" hidden><button type="button" class="primary" id="copiaSi">Riprendi</button><button type="button" id="copiaNo">Lascia stare</button></div>';
 rubrica.append(box);
 const $=s=>box.querySelector(s),stato=$('#copiaStato'),leggi=()=>{try{return JSON.parse(localStorage.getItem(CHIAVE))||{}}catch{return {}}},dire=t=>{stato.textContent=t};
 // valgono solo le scelte che ci sono ancora nelle impostazioni
 const lecito=(k,v)=>{const s=document.querySelector('#prefs')?.elements[k];return !s?.options||[...s.options].some(o=>o.value===v)};
 let pronta=null;const chiudi=()=>{pronta=null;$('#copiaConferma').hidden=true};
 try{const q=localStorage.getItem(QUANDO);if(q)dire('Ultima copia: '+giorno(q)+'.')}catch{}
 $('#copiaSalva').onclick=()=>{
  chiudi();const adesso=new Date(),c=componi(leggi(),adesso,leggiLista(),conto()?.daCopiare()),n=visibili(c.lettere),nome='buongiorno-copia-'+new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome'}).format(adesso)+'.json';
  const url=URL.createObjectURL(new Blob([JSON.stringify(c,null,1)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=nome;box.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  try{localStorage.setItem(QUANDO,adesso.toISOString())}catch{}
  dire('Fatto: la copia ('+persone(c.rubrica.length)+(n?', '+carte(n):'')+(c.plastico?', '+pezzi(c.plastico.giorni.length):'')+') è tra i file scaricati e si chiama «'+nome+'». Dentro ci sono i nomi della rubrica: tienila per te.');
 };
 $('#copiaRiprendi').onclick=()=>{chiudi();dire('Scegli il file che si chiama «buongiorno-copia».');$('#copiaFile').value='';$('#copiaFile').click()};
 $('#copiaFile').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;let testo='';try{testo=f.size>TROPPO?'':await f.text()}catch{}
  const {copia,errore}=rileggi(testo,lecito);if(errore){dire(errore);return}
  const {aggiunte,gia}=unisci(leggi(),copia,()=>''),n=copia.rubrica.length,firma=copia.impostazioni.firma,b=visibili(copia.lettere);pronta=copia;
  dire((copia.creata?'Copia '+conIl(giorno(copia.creata),'del')+': ':'Nella copia: ')+persone(n)+(b?', '+carte(b):'')+(firma?', firma «'+firma+'»':'')+(copia.plastico?', '+pezzi(copia.plastico.giorni.length):'')+'. '+
   (!n?'':!aggiunte?'In rubrica ci sono già tutte. ':gia?'In rubrica ne hai già '+gia+': restano come sono, si '+(aggiunte===1?'aggiunge l’altra. ':'aggiungono le altre '+aggiunte+'. '):n===1?'Si aggiunge alla rubrica. ':'Si aggiungono alla rubrica. ')+(Object.keys(copia.impostazioni).length?'Firma e impostazioni tornano quelle della copia. ':'')+(copia.plastico?'I pezzi del plastico si sommano a quelli che hai: non se ne perde nessuno.':''));
  $('#copiaConferma').hidden=false;$('#copiaSi').focus();
 };
 $('#copiaNo').onclick=()=>{chiudi();dire('Non ho cambiato niente.')};
 $('#copiaSi').onclick=()=>{
  if(!pronta)return;const copia=pronta,{dati,aggiunte}=unisci(leggi(),copia);chiudi();
  try{localStorage.setItem(CHIAVE,JSON.stringify(dati));localStorage.setItem('buongiorno-benvenuto','1');if(copia.lettere&&!salvaLista(mettiVia(leggiLista(),copia.lettere).lista))throw Error('piena')}catch{dire('Non riesco a salvare: la memoria del telefono è piena o bloccata.');return}
  if(copia.plastico){const C=conto();C.scrivi(C.unisci(C.leggi(),copia.plastico))}
  dire('Fatto'+(aggiunte?': '+persone(aggiunte)+' in più in rubrica.':'.')+' Riapro la pagina.');setTimeout(()=>location.reload(),1200);
 };
}
