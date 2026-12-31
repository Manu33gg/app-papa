// L'app sul telefono: dati che il telefono non butta via, versioni nuove proposte senza disturbare chi compone la cartolina,
// la copia della rubrica (copia.js) e il promemoria nel calendario (calendario.js), caricati solo quando si apre la loro pagina.
const $=s=>document.querySelector(s),inApk=!!(window.Android&&typeof Android.shareImage==='function');

// ---- dati al sicuro
/** Quando lo spazio finisce il telefono butta via i dati delle pagine meno usate, per intero: qui si chiede di tenerli.
 *  Dopo il primo tocco di ogni apertura, finché non dice sì. Chrome decide da solo, senza domande (dice sì a un'app installata); Firefox farebbe una domanda: lì non si chiede. */
function proteggiDati(){
 if(!navigator.storage?.persist||/Firefox/.test(navigator.userAgent))return;
 addEventListener('pointerup',async()=>{try{if(!await navigator.storage.persisted())await navigator.storage.persist()}catch{}},{once:true,capture:true});
}

// ---- versioni nuove
/** Un'app lasciata aperta per giorni non si accorge delle versioni nuove: le cerca quando torna in primo piano, al massimo una volta l'ora. */
function cercaVersioni(registrazione,ogni=36e5){
 let ultima=Date.now();
 const cerca=()=>{if(document.hidden||!navigator.onLine||Date.now()-ultima<ogni)return;ultima=Date.now();registrazione.update().catch(()=>{ultima=Date.now()-ogni+3e5})};   // senza rete si riprova dopo cinque minuti
 document.addEventListener('visibilitychange',cerca);addEventListener('focus',cerca);addEventListener('pageshow',cerca);
}
/** La versione nuova è già pronta: lo si dice con una fascia sotto la testata: non sposta la pagina e non copre «Invia su WhatsApp». Ricaricare però fa perdere la cartolina in lavorazione,
 *  quindi la fascia sparisce da quando papà tocca la carta (o scrive da qualche parte) a quando la manda, la salva o la lascia lì per un'ora. */
function versioniNuove(){
 if(!('serviceWorker' in navigator))return;
 const prima=!!navigator.serviceWorker.controller;let pronta=false,lavoro=0,fascia=null;
 const mostra=()=>{
  const si=pronta&&Date.now()-lavoro>36e5;
  if(si&&!fascia){
   fascia=document.createElement('div');fascia.id='aggiornata';fascia.className='versione';fascia.setAttribute('role','status');fascia.hidden=true;$('header').after(fascia);
   const dentro=document.createElement('div'),testo=document.createElement('p'),tasto=document.createElement('button');testo.textContent='È arrivata una versione nuova dell’app, con le ultime migliorie.';tasto.type='button';tasto.textContent='Aggiorna adesso';tasto.onclick=()=>location.reload();dentro.append(testo,tasto);fascia.append(dentro);
  }
  if(fascia)fascia.hidden=!si;
 };
 const lavora=e=>{if(!e.target.closest?.('#share,#download,.versione')){lavoro=Date.now();mostra()}},finito=()=>{lavoro=0;setTimeout(mostra,3000)};
 $('.studio').addEventListener('pointerdown',lavora,true);document.addEventListener('input',lavora,true);
 $('#share').addEventListener('click',finito);$('#download').addEventListener('click',finito);document.addEventListener('submit',finito,true);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)mostra()});addEventListener('hashchange',mostra);
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(prima){pronta=true;mostra()}});
 navigator.serviceWorker.ready.then(r=>cercaVersioni(r)).catch(()=>{});
}

// ---- la grandezza del testo nelle impostazioni
/** Con il testo del telefono già grande serve un gradino più piccolo (con quello grandissimo deve scendere di più, se no resta al tetto),
 *  e non servono quelli che non cambiano niente: oltre i 27 px di style.css non si va. */
function gradini(){
 const k=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sistema'))||1,scelta=$('#prefs')?.elements.size;if(!scelta)return;
 let ora='1';try{ora=String(JSON.parse(localStorage.getItem('buongiorno-papa-v1')).prefs.size||1)}catch{}
 if(!(k>1)&&!(ora<1))return;
 const px=v=>Math.min(27,Math.max(16,18*v*k)),piccolo=String(Math.floor(85*Math.min(1,1.5/k))/100);
 scelta.prepend(new Option('Più piccolo',piccolo));
 for(const o of [...scelta.options].slice(1))if(o.value!==ora&&px(o.value)-px(o.previousElementSibling.value)<.5)o.remove();
 scelta.value=ora<1?piccolo:ora;
}

// ---- le parti che si caricano solo aprendo la loro pagina
const parti={rubrica:()=>import('./copia.js'),impostazioni:()=>import('./calendario.js')};
function apriParte(){const q=location.hash.slice(1),carica=parti[q];if(!carica)return;delete parti[q];carica().then(m=>m.monta()).catch(()=>{parti[q]=carica})}

gradini();
if(!inApk){proteggiDati();versioniNuove();apriParte();addEventListener('hashchange',apriParte)}
