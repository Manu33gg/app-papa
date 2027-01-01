// «Qualcosa non va?» nelle impostazioni: papà tocca «Dillo a Manu», si apre la condivisione del telefono con un messaggio già scritto e sceglie lui a chi mandarlo.
// L'app da sola non manda niente. Qui non ci sono numeri né indirizzi, e non ci devono andare.
const CHI='Manu',CHIAVE='buongiorno-errore',PAGINE={carta:'La cartolina',rubrica:'Rubrica',archivio:'Archivio',impostazioni:'Impostazioni'};
const quando=t=>new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Rome'}).format(t);
const avvisi=document.querySelector('#notice'),dico=t=>{if(avvisi){avvisi.textContent=t;setTimeout(()=>{if(avvisi.textContent===t)avvisi.textContent=''},6000)}};
let prima='',versione='';

// ---- l'ultimo errore, se c'è: quelli del programma e quelli che papà ha visto scritti in basso
const segna=t=>{try{localStorage.setItem(CHIAVE,JSON.stringify({t:Date.now(),testo:String(t).replace(/\s+/g,' ').slice(0,160)}))}catch{}};
addEventListener('error',e=>{if(e.message&&!/ResizeObserver/.test(e.message))segna(e.message.replace(/^Uncaught /,'')+(e.filename?' ('+e.filename.split(/[/?]/).filter(x=>/\.\w+$/.test(x)).pop()+', riga '+e.lineno+')':''))});
addEventListener('unhandledrejection',e=>segna(e.reason?.message||e.reason||'errore senza nome'));
if(avvisi)new MutationObserver(()=>{const t=avvisi.textContent;if(/impossibile|non (è )?(disponibil|riuscit|rispond|si apre|arriva|riesco)|solo con la rete/i.test(t))segna(t)}).observe(avvisi,{childList:true});
function ultimoErrore(){try{const e=JSON.parse(localStorage.getItem(CHIAVE));return e&&Date.now()-e.t<3*864e5?'ultimo errore, '+quando(e.t)+': '+e.testo:''}catch{return ''}}
addEventListener('hashchange',e=>{const p=new URL(e.oldURL).hash.slice(1)||'carta';if(p!=='impostazioni')prima=PAGINE[p]||p});

async function leggiVersione(){
 try{const p='buongiorno-papa-'+new URL('./',location.href).pathname+'-';versione=(await caches.keys()).filter(k=>k.startsWith(p)).map(k=>k.slice(p.length)).sort((a,b)=>b-a)[0]||''}catch{}
 if(!versione)try{versione=(await (await fetch('./sw.js')).text()).match(/cacheName=prefix\+'([^']+)'/)?.[1]||''}catch{}
}
export function messaggio(){
 const carta=(document.querySelector('#card')?.getAttribute('aria-label')||'').match(/(?:(?:lune|marte|mercole|giove|vener)dì|sabato|domenica) \d{1,2} \w+/i)?.[0].toLowerCase();
 return 'Ciao '+CHI+', nell’app Buongiorno di papà c’è qualcosa che non va.\n('+['versione '+(versione||'sconosciuta'),'pagina '+(prima||'La cartolina'),carta?'cartolina di '+carta:'cartolina non pronta',navigator.onLine===false?'senza rete':'',ultimoErrore()||'nessun errore segnato'].filter(Boolean).join(' · ')+')\n\nChe cosa ho visto: ';
}
/** Condivide il testo; dove la condivisione non c'è (PC, APK) lo copia, e se non si può nemmeno copiare lo mostra. */
async function manda(testo,box){
 if(navigator.share){try{await navigator.share({text:testo});return}catch(e){if(e?.name==='AbortError')return}}
 const area=document.createElement('textarea');area.value=testo;area.readOnly=true;area.rows=7;area.style.marginTop='12px';area.setAttribute('aria-label','Il messaggio per '+CHI);
 let fatto=false;try{await navigator.clipboard.writeText(testo);fatto=true}catch{box.append(area);area.select();try{fatto=document.execCommand('copy')}catch{}if(fatto)area.remove()}
 dico(fatto?'Messaggio copiato. Apri WhatsApp e incollalo nella chat di '+CHI+'.':'Copia il messaggio qui sotto e mandalo a '+CHI+'.');
}
const pagina=document.querySelector('#impostazioni');
if(pagina){
 const box=document.createElement('details'),titolo=document.createElement('summary'),testo=document.createElement('p'),tasto=document.createElement('button');
 box.className='subcard';titolo.textContent='Qualcosa non va?';testo.textContent='Il messaggio è già scritto: aggiungi che cosa hai visto e scegli tu a chi mandarlo.';
 tasto.type='button';tasto.className='primary';tasto.textContent='Dillo a '+CHI;tasto.onclick=()=>{box.querySelector('textarea')?.remove();void manda(messaggio(),box)};
 box.append(titolo,testo,tasto);box.addEventListener('toggle',()=>{if(box.open)void leggiVersione()});
 pagina.insertBefore(box,[...pagina.querySelectorAll(':scope > details')].pop()||null);      // prima di «Cancella dati personali»
}
