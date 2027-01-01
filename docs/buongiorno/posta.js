// La posta: le lettere che arrivano con un collegamento («#lettera=…») e quelle che si aprono oggi. Qui si decide soltanto se e quando far arrivare il
// trenino: mai due buste insieme, mai mentre papà sta preparando la cartolina. Tutto il resto (lettere.js, trenino.js) si carica solo se c'è una lettera.
import {oraRoma,momentoDi} from './locale.js';
const $=s=>document.querySelector(s),MEMORIA='buongiorno-lettere',DIECI=6e5;
const oggi=()=>oraRoma().iso,sera=()=>momentoDi(oraRoma().ora)==='sera',adesso=()=>new Date().toISOString(),pagina=()=>location.hash.slice(1)||'carta';
const ceNe=()=>{try{return localStorage.getItem(MEMORIA)!==null}catch{return false}},strumenti=()=>Promise.all([import('./lettere.js'),import('./trenino.js')]);
let lavoro=0,impegnato=0,turno=0,aMente=[];          // aMente: le lettere di questa visita, se la memoria del telefono non si può usare

const PAROLE={
 meta:'Il collegamento è arrivato a metà. In WhatsApp apri il messaggio intero («Leggi tutto») e tocca di nuovo il collegamento.',
 rotto:'Il trenino è arrivato, ma la lettera si è rovinata per strada. Chiedi a chi te l’ha mandata di rimandarla.',
 nuovo:'Questa lettera vuole l’app aggiornata. Chiudi l’app, riaprila e tocca di nuovo il collegamento.',
 browser:'Per aprire questa lettera bisogna aggiornare Chrome. Poi tocca di nuovo il collegamento.',
 viaggio:'La posta è in viaggio: questa lettera si apre un altro giorno. Ci pensa il trenino.',
 piena:'Non riesco a metterla via, la memoria del telefono è piena: tieni il messaggio in WhatsApp.'};

const elenco=B=>{const l=B.leggiLista();return [...l,...aMente.filter(a=>!l.some(b=>b.codice===a.codice))]};
/** La segna come letta (o rimandata) prima di tutto: se poi qualcosa si ferma, il trenino non torna con la stessa busta. */
function segna(B,b,cosa){const a=aMente.find(x=>x.codice===b.codice);if(a)Object.assign(a,cosa);else B.segna(b.codice,cosa)}
/** La pagina è davanti agli occhi e la cartolina è pronta (o c'è il benvenuto): prima di allora il telefono ha già il suo da fare. Per la cartolina si aspetta al massimo quattro secondi. */
const pronta=()=>new Promise(ok=>{const t0=Date.now(),guarda=()=>!document.hidden&&($('#loading')?.hidden||!$('#welcome')?.hidden||Date.now()-t0>4000)?setTimeout(ok,350):setTimeout(guarda,120);guarda()});

/** Apre una lettera e, se papà lo chiede, quella dopo. */
async function leggi(b,da,subito=false){
 const [B,T]=await strumenti();
 for(;b;){
  const riletta=!!b.letto,quando=b.letto;if(!riletta)segna(B,b,{letto:adesso(),dopo:''});
  const altri=B.daAprire(elenco(B),oggi()),nome=T.nomeCassetto(B.nelCassetto(elenco(B),oggi()));
  const giaLetta=riletta&&subito!=='cassetto',{conIl}=giaLetta?await import('./giorni.js'):{},nota=aMente.length?PAROLE.piena:giaLetta?'L’avevi già letta '+conIl(new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',timeZone:'Europe/Rome'}).format(new Date(quando)))+'.':riletta?'':'La ritrovi in Archivio, sotto «'+nome+'».';
  const esito=await T.apriLettera(b,{da,nota,altro:altri.length>0,subito:!!subito});cassetto();if(esito!=='altro')return;b=altri[0];da=null;subito=false;
 }
}
const avvisa=t=>{const n=$('#notice');if(n){n.textContent=t;setTimeout(()=>{if(n.textContent===t)n.textContent=''},5000)}};
/** Il trenino porta la busta e aspetta: si apre al tocco, oppure va nel cassetto e torna domani. */
async function consegna(b){
 const [B,T]=await strumenti(),{esito,da}=await T.arrivo({sera:sera()});
 if(esito==='dopo'){segna(B,b,{dopo:oggi()});avvisa('Va bene: è in Archivio, da aprire quando vuoi.');cassetto()}
 if(esito==='via'&&Date.now()-lavoro<3000)avvisa('La lettera ti aspetta: è in Archivio.');                   // papà ha cominciato la cartolina: il trenino torna dopo l'invio
 if(esito==='apri')await leggi(b,da);
}
/** Una frase gentile al posto della busta. */
async function dillo(testo,carico){const [,T]=await strumenti();await T.arrivo({testo,carico,sera:sera(),no:carico?'Va bene':'Ho capito'})}

// ---- il collegamento toccato in chat
async function ricevi(){
 const mio=impegnato=++turno;                                                              // un altro collegamento toccato intanto prende il posto di questo
 try{
  const [B,T]=await strumenti(),{lettere,guasto}=await B.leggiCollegamento(location.hash);T.togliStriscia();
  const {lista,nuove,gia}=B.mettiVia(elenco(B),lettere,adesso());
  if(lettere.length&&!B.salvaLista(lista))aMente=lista.filter(b=>nuove.includes(b.codice));
  history.replaceState(null,'',location.pathname+location.search);                       // il testo esce dall'indirizzo: resta solo nel telefono
  cassetto();await pronta();
  const sue=B.daAprire(elenco(B),oggi()).filter(b=>nuove.includes(b.codice));
  if(sue.length)await consegna(sue[0]);
  else if(gia.length&&!guasto)await leggi(elenco(B).filter(x=>gia.includes(x.codice)).sort((a,b)=>b.letto.localeCompare(a.letto))[0],null,true)
  else if(lettere.length&&!guasto)await dillo(aMente.length?PAROLE.piena:PAROLE.viaggio,'chiusa');
  if(guasto)await dillo(PAROLE[guasto]||PAROLE.rotto,'');
 }catch(e){console.error(e)}finally{if(impegnato===mio)impegnato=0}
}

// ---- quelle che si aprono oggi
/** Papà ha le mani occupate? Sta spostando i testi, preparando un video, scrivendo, o ha toccato la cartolina da poco e non l'ha ancora mandata. */
const occupato=()=>document.hidden||!document.hasFocus()||pagina()!=='carta'||!!document.querySelector('dialog[open],.conVideo,.conFoto,#posta')||$('#moveBar')?.hidden===false||$('#welcome')?.hidden===false||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')||Date.now()-lavoro<DIECI;
async function controlla(){
 if(impegnato||!ceNe()||occupato())return;const mio=impegnato=++turno;
 try{
  const B=await import('./lettere.js'),b=B.daAprire(elenco(B),oggi()).find(x=>x.dopo!==oggi());if(!b)return;
  await pronta();if(impegnato===mio&&!occupato())await consegna(b);
 }catch(e){console.error(e)}finally{if(impegnato===mio)impegnato=0}
}
/** Il cassetto in Archivio si prepara quando papà apre quella pagina. */
async function cassetto(){
 if(pagina()!=='archivio')return;if(!ceNe()&&!aMente.length){$('#cassetto')?.remove();return}
 try{const [B,T]=await strumenti();await T.montaCassetto(elenco(B),oggi(),(b,r)=>leggi(b,{x:r.x,y:r.y,w:r.width,h:r.height},b.letto?'cassetto':false))}catch(e){console.error(e)}
}

// (chi scorre la pagina con il dito non sta componendo: il browser annulla il tocco e «pointerup» non arriva)
const tocca=e=>{if(e.target.closest?.('#share,#download,#posta'))return;lavoro=Date.now();if($('#posta'))import('./trenino.js').then(T=>T.togliStriscia(true))},finito=()=>{lavoro=0;setTimeout(controlla,2500)};
$('.studio')?.addEventListener('pointerup',tocca,true);document.addEventListener('input',tocca,true);$('#share')?.addEventListener('click',finito);$('#download')?.addEventListener('click',finito);
addEventListener('hashchange',async()=>{
 if(location.hash.startsWith('#lettera='))return ricevi();
 if(pagina()!=='carta'&&document.querySelector('#posta'))(await import('./trenino.js')).togliStriscia();
 cassetto();setTimeout(controlla,700);
});
document.addEventListener('visibilitychange',()=>setTimeout(controlla,700));addEventListener('focus',()=>setTimeout(controlla,700));setInterval(controlla,60000);
if(location.hash.startsWith('#lettera='))ricevi();else if(ceNe()){cassetto();pronta().then(controlla)}
