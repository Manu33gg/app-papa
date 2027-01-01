// «Qualcosa non va?»: papà tocca «Dillo a Manu», si apre la condivisione del telefono con un messaggio già scritto e sceglie lui a chi mandarlo.
// L'app da sola non manda niente. Qui non ci sono numeri né indirizzi, e non ci devono andare.
import {str,date,articolo} from './dati.js';
import {h,button,titolo} from './ui.js';
import {localGet,localSet} from './sorgente.js';

const CHI='Manu',PAGINE={oggi:'Oggi',previsioni:'Previsioni',mercato:'Mercato',giri:'Giri',mesi:'Mesi',regole:'Regole'};
let prima='',versione='';
const nomePagina=hash=>{let p='';try{p=decodeURIComponent(hash.slice(1))}catch{}const mio=/^tuo-conto(\/[a-z]+)?/.exec(p);return PAGINE[p||'oggi']||(mio?'Il tuo conto'+(mio[1]||'').replace('/',', '):p.startsWith('conto/')?'conto di '+p.slice(6):p)};      // del conto di papà si dice la pagina, non che cosa compra

// ---- l'ultimo errore, se c'è: quelli del programma e quelli che papà ha visto scritti in basso
const segna=t=>localSet('arena-errore',JSON.stringify({t:Date.now(),testo:String(t).replace(/\s+/g,' ').slice(0,160)}));
addEventListener('error',e=>{if(e.message&&!/ResizeObserver/.test(e.message))segna(e.message.replace(/^Uncaught /,'')+(e.filename?' ('+e.filename.split(/[/?]/).filter(x=>/\.\w+$/.test(x)).pop()+', riga '+e.lineno+')':''))});
addEventListener('unhandledrejection',e=>segna(e.reason?.message||e.reason||'errore senza nome'));
const avvisi=document.querySelector('#notice');
if(avvisi)new MutationObserver(()=>{const t=avvisi.textContent;if(/impossibile|non (è )?(disponibil|riuscit|rispond)/i.test(t))segna(t)}).observe(avvisi,{childList:true});
function ultimoErrore(){try{const e=JSON.parse(localGet('arena-errore'));return e&&Date.now()-e.t<3*864e5?'ultimo errore, '+date(new Date(e.t).toISOString(),'time')+': '+str(e.testo,''):''}catch{return ''}}
addEventListener('hashchange',e=>{const p=nomePagina(new URL(e.oldURL).hash);if(p!=='Regole')prima=p});     // il tasto sta in «Regole», ma il guaio di solito è nella pagina da cui arriva
async function leggiVersione(){
 try{const p='arena-ai:'+new URL('./',location.href).pathname+':';versione=(await caches.keys()).filter(k=>k.startsWith(p)).map(k=>k.slice(p.length)).sort((a,b)=>b-a)[0]||''}catch{}
 if(!versione)try{versione=(await (await fetch('./sw.js')).text()).match(/version=prefix\+'([^']+)'/)?.[1]||''}catch{}
}

export function messaggio(data,lega){
 return 'Ciao '+CHI+', nell’app Arena AI c’è qualcosa che non va.\n('+['versione '+(versione||'sconosciuta'),'pagina '+(prima||'Regole')+(lega?', '+str(lega.nome,''):''),'dati '+articolo('del',date(data?.aggiornato,'time')),navigator.onLine===false?'senza rete':'',ultimoErrore()||'nessun errore segnato'].filter(Boolean).join(' · ')+')\n\nChe cosa ho visto: ';
}
/** Condivide il testo; dove la condivisione non c'è (PC, APK) lo copia, e se non si può nemmeno copiare lo mostra. */
async function manda(testo,box,dico){
 if(navigator.share){try{await navigator.share({text:testo});return}catch(e){if(e?.name==='AbortError')return}}
 const area=h('textarea','segnala-testo');area.value=testo;area.readOnly=true;area.rows=7;area.setAttribute('aria-label','Il messaggio per '+CHI);
 let fatto=false;try{await navigator.clipboard.writeText(testo);fatto=true}catch{box.append(area);area.select();try{fatto=document.execCommand('copy')}catch{}if(fatto)area.remove()}
 dico(fatto?'Messaggio copiato. Apri WhatsApp e incollalo nella chat di '+CHI+'.':'Copia il messaggio qui sotto e mandalo a '+CHI+'.');
}
/** Il riquadro in fondo a «Regole». */
export function segnala(data,lega,dico){
 void leggiVersione();
 const box=h('section','panel segnala',h('div','panel-header',h('div','panel-head-text',titolo('Qualcosa non va?','testa'),h('p','panel-sub','Un numero ti sembra sbagliato, o qualcosa non funziona? Il messaggio è già scritto: aggiungi che cosa hai visto e scegli tu a chi mandarlo.'))));
 box.append(button('Dillo a '+CHI,'primary',()=>{box.querySelector('textarea')?.remove();void manda(messaggio(data,lega),box,dico)}));return box;
}
