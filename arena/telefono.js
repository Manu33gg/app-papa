// L'app sul telefono: dati che il telefono non butta via, versioni nuove cercate da sé, la scorciatoia «Classifica» dell'icona.
const inApk=!!(window.Android&&typeof Android.shareImage==='function');

/** Quando lo spazio finisce il telefono butta via i dati delle pagine meno usate, per intero: qui si chiede di tenerli.
 *  Dopo il primo tocco di ogni apertura, finché non dice sì. Chrome decide da solo, senza domande (dice sì a un'app installata); Firefox farebbe una domanda: lì non si chiede. */
export function proteggiDati(){
 if(inApk||!navigator.storage?.persist||/Firefox/.test(navigator.userAgent))return;
 addEventListener('pointerup',async()=>{try{if(!await navigator.storage.persisted())await navigator.storage.persist()}catch{}},{once:true,capture:true});
}

/** Un'app lasciata aperta per giorni non si accorge delle versioni nuove: le cerca quando torna in primo piano, al massimo una volta l'ora. */
export function cercaVersioni(registrazione,ogni=36e5){
 let ultima=Date.now();
 const cerca=()=>{if(document.hidden||!navigator.onLine||Date.now()-ultima<ogni)return;ultima=Date.now();registrazione.update().catch(()=>{ultima=Date.now()-ogni+3e5})};   // senza rete si riprova dopo cinque minuti
 document.addEventListener('visibilitychange',cerca);addEventListener('focus',cerca);addEventListener('pageshow',cerca);
}

// «Classifica», tenendo premuta l'icona: è la pagina «Oggi», ma si parte dalla torre dei tempi.
// Si ascolta già da qui, prima di arena.js: quando tocca a lui disegnare, l'indirizzo è già quello di «Oggi».
let vai=false;
const leggi=()=>{if(location.hash!=='#classifica')return;history.replaceState(null,'','#oggi');vai=true};
leggi();addEventListener('hashchange',()=>{leggi();if(vai)requestAnimationFrame(allaClassifica)});
/** Dopo aver disegnato: porta alla classifica, se si è arrivati dalla scorciatoia. */
export function allaClassifica(){
 const torre=vai&&document.querySelector('.timing-tower')?.closest('.panel');if(!torre)return;vai=false;
 scrollTo({top:0,behavior:'instant'});torre.scrollIntoView({behavior:'instant'});const titolo=torre.querySelector('h2');titolo?.setAttribute('tabindex','-1');titolo?.focus({preventScroll:true});
}
