// La pagina «Il plastico di papà»: che cosa si vede, che cosa si legge, dove portano i tasti. Il conto dei giorni è in conta.js, la scena in palco.js e nei
// mondi, il cielo in cielo.js, la foto in scatto.js, il video in film.js. Il 3D si carica soltanto qui.
import {ha3D,creaPalco} from './palco.js';
import {adessoARoma,giornoDi,neveDi,nevicaSulPlastico,oraDiScena,sole,stagioneDi,tempoVero} from './cielo.js';
import {fischia,silenzio} from './suono.js';
import {conIl} from '../giorni.js';

const C=globalThis.ContaPlastico,NOMI=globalThis.NomiPlastico,$=s=>document.querySelector(s),q=new URLSearchParams(location.search);
if(!C||!NOMI){$('#attesa').textContent='Riapri la pagina: manca un pezzo dell’app.';throw Error('plastico: mancano conta.js o nomi.js')}
const inApk=!!(window.Android&&typeof Android.shareImage==='function'),citta=window.APP_CONFIG?.citta||{nome:'Roma',lat:41.8919,lon:12.5113},ORDINE=['primo','secondo','terzo'];
const dataLunga=(iso,giorno=false)=>new Intl.DateTimeFormat('it-IT',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric',...(giorno?{weekday:'long'}:{})}).format(new Date(iso+'T12:00:00Z'));
const pezzi=n=>n===1?'un pezzo':n+' pezzi',sorprese=n=>n===1?'ancora una sorpresa':'ancora '+n+' sorprese',pausa=ms=>new Promise(r=>setTimeout(r,ms)),crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e};
/** Un guasto del 3D si scrive dove lo legge «Dillo a Manu» (segnala.js), nelle impostazioni del Buongiorno. */
const segna=e=>{console.warn('Il plastico:',e);if(!q.has('prova'))try{localStorage.setItem('buongiorno-errore',JSON.stringify({t:Date.now(),testo:('plastico: '+(e?.message||e)).replace(/\s+/g,' ').slice(0,160)}))}catch{/* memoria piena */}};
let timer;function dire(t){clearTimeout(timer);$('#notice').textContent=t;timer=setTimeout(()=>{$('#notice').textContent=''},4500)}

// ---- a che punto siamo
const prova=C.prova(q),calma=matchMedia('(prefers-reduced-motion:reduce)').matches||(!!prova&&q.has('calma'));
// (con i soli mondi già pubblicati: se il prossimo non c'è ancora si resta a quello finito, e stato.attesa dice quanti pezzi lo aspettano)
let stato=C.siVede(prova?prova.stato:C.apri(),NOMI.length),mondo=stato.mondo,palco=null,frasi=null,tempo=prova?.tempo||'sereno',perse=0,giro=0,selezione=0,filmAperto=null;
/** Quanti pezzi ha il plastico che si sta guardando: quelli finiti li hanno tutti. */
const quanti=()=>mondo<stato.mondo?C.PEZZI:stato.pezzo,attuale=()=>mondo===stato.mondo,nomeDi=k=>NOMI[mondo].nomi[k-1]||'',fraseDi=k=>(frasi?.[k-1]?.frase||'').replace(/'/g,'’'),arrivatoIl=k=>C.arrivato(stato.giorni,mondo*C.PEZZI+k);
const nomePlastico=(m=mondo)=>stato.mondo?'Il '+ORDINE[m]+' plastico':'Il plastico';

// ---- la luce, la stagione, il tempo
function cielo(){
 const adesso=adessoARoma(),stagione=prova?.stagione||stagioneDi(adesso.iso),iso=prova?.stagione?giornoDi(prova.stagione,adesso.iso.slice(0,4)):adesso.iso;
 // nei giorni in cui nevica solo sul plastico fiocca anche lì; nell'anteprima con una stagione scelta c'è la neve che si chiede, se no niente
 const fiocca=!prova?.stagione&&!prova?.tempo&&prova?.neve==null&&nevicaSulPlastico(adesso.iso),suo=fiocca?'neve':tempo;
 return {ora:oraDiScena(prova?.ora??adesso.ora,sole(iso,citta),NOMI[mondo].sole),stagione,tempo:suo,neve:prova?.neve??(prova?.stagione?+(suo==='neve'):neveDi(adesso.iso,suo))};
}
const nevica=()=>cielo().tempo==='neve';

// ---- le parole
const CONSIGLI={2:'Prova a toccare la locomotiva: fischia.',3:'Un dito gira il tavolo, due dita avvicinano.',4:'Tocca un pezzo: ti dice quando è arrivato.',5:'Sali sul treno: c’è posto in cabina.',6:'Puoi mandarne una foto agli amici.'};
const consiglio=()=>!stato.mondo&&palco&&(stato.n!==5||!$('#sali').hidden)&&CONSIGLI[stato.n];
function scrivi(nome,frase,nota=''){for(const [id,t] of [['#nome',nome],['#frase',frase],['#nota',nota]])if($(id).textContent!==t)$(id).textContent=t;$('#ritorno').hidden=attuale()||location.hash==='#treno'}
/** Che cos'è il pezzo k e quando è arrivato. fresco: è l'ultimo, appena posato o riguardato oggi. */
function racconta(k,{fresco=false}={}){
 selezione=k;const n=quanti(),il=arrivatoIl(k),oggi=il===C.oggi(),restano=C.PEZZI-n;
 if(!k){scrivi('Il tavolo è pronto','Il primo pezzo arriva quando apri il Buongiorno.','Il treno intanto fa le prove.');return}
 if(fresco&&attuale()&&stato.n===1){scrivi(nomeDi(k),fraseDi(k),'Ogni giorno in cui apri il Buongiorno arriva un pezzo nuovo. In quattro mesi diventa un paese intero.');return}
 if(fresco&&n===C.PEZZI){finito(k);return}
 const quando=oggi?fresco&&nevica()?'Oggi sul plastico nevica':'Arrivato oggi':'Arrivato '+conIl(dataLunga(il));scrivi(nomeDi(k),fraseDi(k),fresco?(oggi&&consiglio())||quando+'. '+pezzi(n)[0].toUpperCase()+pezzi(n).slice(1)+', '+sorprese(restano)+'.':quando+', pezzo numero '+k+'.');
}
function finito(k){
 const dopo=NOMI[mondo+1]?.di,fine=arrivatoIl(C.PEZZI);
 if(attuale()&&stato.attesa)scrivi('Il plastico è finito!','Il prossimo plastico sta arrivando.',(stato.attesa===1?'C’è già un pezzo che lo aspetta':'Ci sono già '+stato.attesa+' pezzi che lo aspettano')+': i giorni si contano lo stesso.');
 else if(attuale())scrivi('Il plastico è finito!','Con «'+nomeDi(k)+'» sono centoventi pezzi, uno per ogni giorno.',dopo?'Da domani ne comincia un altro, tutto nuovo, disegnato da '+dopo+'. Questo resta qui.':mondo<C.MONDI-1?'Il prossimo plastico sta arrivando. Questo resta qui, da riguardare quando vuoi.':'Erano tre, e li hai finiti tutti. Restano qui, da riguardare quando vuoi.');
 else scrivi(nomePlastico(),'Finito '+conIl(dataLunga(fine))+', con tutti i suoi '+C.PEZZI+' pezzi.','Tocca un pezzo per rivedere quando è arrivato.');
}
function descrizione(){const n=quanti();return nomePlastico()+' di papà: un modellino ferroviario in 3D su un tavolo di legno, con '+(n?pezzi(n)+'. L’ultimo arrivato: '+nomeDi(n):'il binario e il trenino')+'.'}

// ---- il 3D
async function avvia(){
 const io=++giro;clearTimeout(tornare);$('#vediTutto').hidden=true;palco?.chiudi();palco=null;frasi=null;document.title=nomePlastico()+' di papà';$('#autore').textContent='Disegnato da '+NOMI[mondo].di+'.';
 $('#palco').classList.remove('senza','aBordo','film');$('#attesa').hidden=false;$('#attesa').textContent='Apparecchio il tavolo…';$('#giraTasti').hidden=true;$('#cartellino').hidden=true;$('#anteprima').hidden=!prova;
 // i tasti ci sono da subito, spenti: quando la scena è pronta si accendono e niente si sposta
 for(const id of ['#manda','#film'])$(id).disabled=true;$('#sali').hidden=calma||!NOMI[mondo].treno;$('#sali').setAttribute('aria-disabled','true');$('#elenco').classList.remove('sotto');void ceIlVideo();
 const ultimo=quanti(),nuovi=attuale()?Math.max(0,stato.n-Math.max(stato.visto,stato.n-ultimo)):0;
 if(nuovi)scrivi(nuovi>1?'Arrivano '+nuovi+' pezzi…':'Arriva un pezzo…','','');else racconta(ultimo,{fresco:true});
 if(!ha3D()){senza3D('no');return}
 try{
  let d=0;if(!prova)try{d=Number(localStorage.getItem('papa-plastico-densita'))||0}catch{/* si riparte da quella piena */}
  const p=await creaPalco({box:$('#palco'),numero:mondo+1,calma,densita:d,cartellino:$('#cartellino'),tocco,mosso,guasto,lento:x=>{if(!prova)try{localStorage.setItem('papa-plastico-densita',String(x))}catch{/* vale per questa volta */}}});
  if(io!==giro){p.chiudi();return}palco=p;
 }catch(e){if(io===giro){const rete=navigator.onLine===false||/fetch|import|load/i.test(String(e?.message));if(!rete)segna(e);senza3D(rete?'rete':'errore')}return}
 frasi=palco.PEZZI;palco.descrivi(descrizione());
 if(nuovi&&location.hash==='#treno')history.replaceState(null,'',location.pathname+location.search);
 const mostrati=nuovi?ultimo-Math.min(nuovi,4):ultimo;palco.imposta({pezzi:mostrati,arrivo:1,vista:'tavolo',...cielo()});
 try{palco.primo();if(!nuovi&&ultimo&&!palco.vola)palco.davanti(ultimo,{subito:true})}catch(e){segna(e);palco.chiudi();palco=null;senza3D('errore');return}
 $('#palco').classList.add('pronto');$('#attesa').hidden=true;$('#giraTasti').hidden=false;$('#manda').disabled=!ultimo;$('#film').disabled=false;$('#sali').removeAttribute('aria-disabled');
 if(!document.hidden&&location.hash!=='#pezzi')palco.riparti();rotta();import('./scatto.js').then(m=>m.caratteri()).catch(()=>{});setTimeout(daParte,4000);
 if(nuovi)await arrivi(io,ultimo,Math.min(nuovi,4),nuovi);else if(dove!=='treno'){racconta(ultimo,{fresco:true});if(ultimo&&attuale()&&stato.n>1)palco.indica(ultimo,nomeDi(ultimo),5)}
}
/** I file pesanti restano nel telefono anche se il service worker è arrivato dopo di loro; quando un mondo sta per finire si prende già il prossimo. */
async function daParte(){
 if(inApk||!('serviceWorker' in navigator)||navigator.onLine===false)return;
 try{
  await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(ok=>navigator.serviceWorker.addEventListener('controllerchange',ok,{once:true}));
  for(const f of ['tre.min','mondo-'+(mondo+1),...(attuale()&&stato.pezzo>C.PEZZI-15&&NOMI[mondo+1]?['mondo-'+(mondo+2)]:[])])await fetch('plastico/'+f+'.js');
 }catch{/* la prossima volta */}
}
/** I pezzi che papà non ha ancora visto: al massimo gli ultimi quattro arrivano uno alla volta, gli altri sono già al loro posto. */
async function arrivi(io,ultimo,animati,nuovi){
 if(!calma)await pausa(650);
 for(let k=ultimo-animati+1;k<=ultimo;k++){
  if(io!==giro||!palco)return;await palco.arriva(k,{dura:k===ultimo?2:.9});if(io!==giro||!palco)return;
  if(k<ultimo){palco.indica(k,nomeDi(k),1.2);await pausa(calma?0:450)}
 }
 if(!prova)C.visto(stato.n);stato.visto=stato.n;palco.descrivi(descrizione());$('#manda').disabled=false;
 if(dove==='treno')return;                                                              // chi è già salito in cabina legge del pezzo nuovo quando scende
 racconta(ultimo,{fresco:true});daVicino(ultimo,8);
 if(nuovi>1&&ultimo<C.PEZZI)$('#nota').textContent='Dall’ultima volta sono arrivati '+nuovi+' pezzi: adesso sono '+ultimo+'.';
 if(ultimo===C.PEZZI)festa();
}
function festa(){
 if(calma)return;const colori=['#93452d','#c39a4e','#204e42','#d98c5f','#7fa08f','#fffdf6'];
 for(let i=0;i<34;i++){const e=crea('i',null,'coriandolo');e.style.cssText='left:'+(i*37%100)+'%;background:'+colori[i%6]+';--dura:'+(3+i%5*.45)+'s;--parte:'+(i%9*.16)+'s;--dx:'+(i%2?1:-1)*(12+i%7*9)+'px';e.addEventListener('animationend',()=>e.remove());$('#palco').append(e)}
}
function guasto(perche){
 if(perche==='errore')segna('la scena si è fermata'); palco=null;$('#palco').classList.remove('pronto');filmAperto?.();if(++perse>2){segna('la grafica si è persa tre volte');senza3D('errore');return}
 // il telefono ha ripreso la grafica (succede quando l'app resta dietro alle altre): si rifà la scena appena si torna a guardare
 const ancora=()=>{if(document.hidden){document.addEventListener('visibilitychange',ancora,{once:true});return}setTimeout(()=>avvia(),600)};ancora();
}
/** Senza 3D: due parole gentili e l'elenco dei pezzi. Il conto va avanti lo stesso. */
function senza3D(perche){
 $('#palco').classList.add('senza');$('#palco').classList.remove('pronto');$('#giraTasti').hidden=true;$('#film').hidden=true;$('#sali').hidden=true;$('#manda').hidden=true;
 const a=$('#attesa');a.hidden=false;a.replaceChildren(crea('span',{no:'Questo telefono non riesce a disegnare il plastico in 3D. I pezzi arrivano lo stesso, uno al giorno: eccoli.',rete:'La prima volta il plastico si scarica, e adesso la rete non c’è. I pezzi arrivano lo stesso: eccoli.',errore:'Il plastico si è fermato. I pezzi non si perdono: eccoli.'}[perche]));
 if(perche!=='no'){const b=crea('button','Riprova');b.type='button';b.onclick=()=>location.reload();a.append(b)}
 if(perche==='no'&&attuale()&&stato.visto<stato.n&&!prova)C.visto(stato.n);                      // se è solo la rete, il pezzo di oggi lo vedrà arrivare la prossima volta
 racconta(quanti(),{fresco:true});$('#elenco').classList.add('sotto');rotta();
 if(perche!=='rete'&&!frasi)import('./mondo-'+(mondo+1)+'.js').then(m=>{frasi=m.PEZZI;racconta(quanti(),{fresco:true});faiElenco()}).catch(()=>{});      // le frasi si leggono anche senza grafica
}

// ---- toccare
let tornare=0;
/** Il pezzo k da vicino, con il suo nome sopra. Dopo qualche secondo senza tocchi si torna al tavolo da soli, oppure subito con «Vedi tutto». (Se il mondo non sa avvicinarsi, il tavolo si gira.) */
function daVicino(k,secondi=9){if(!palco)return;palco.indica(k,nomeDi(k),secondi+3);void palco.vicino(k);$('#vediTutto').hidden=!palco.vola;aspetta(secondi)}
function aspetta(secondi){
 clearTimeout(tornare);const p=palco;tornare=setTimeout(()=>{if(p!==palco||!p)return;if(document.hidden||dove)aspetta(3);else alTavolo()},secondi*1000);
}
function alTavolo(){clearTimeout(tornare);$('#vediTutto').hidden=true;return palco?.vicino(0)}
const mosso=()=>{if(palco?.accanto)aspetta(8)};
function tocco({che,x,y}){
 if(che==='treno'){suona(x,y);return}
 if(!che){palco.indica(0);alTavolo();return}
 racconta(che);if(dove!=='treno')daVicino(che);
}
$('#vediTutto').onclick=()=>{palco?.indica(0);alTavolo()};
function suona(x,y){
 fischia();if(calma)return;const box=$('#palco');
 for(let i=0;i<5;i++)setTimeout(()=>{const e=crea('i',null,'sbuffo');e.style.cssText='left:'+(x+(i%3-1)*9)+'px;top:'+(y-12)+'px;--dx:'+(i*17%41-20)+'px';e.addEventListener('animationend',()=>e.remove());box.append(e)},i<2?i*330:850+i*190);
}
for(const [id,dx,k] of [['#aSinistra',-1,0],['#aDestra',1,0],['#lontano',0,-1],['#vicino',0,1]]){
 const b=$(id);b.addEventListener('pointerdown',e=>{if(e.button>0||!palco)return;try{b.setPointerCapture(e.pointerId)}catch{/* basta il rilascio */}palco.premi(dx,k)});
 for(const e of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(e,()=>palco?.lascia());
 b.addEventListener('click',e=>{if(!e.detail&&palco){palco.premi(dx,k);palco.lascia()}});b.addEventListener('contextmenu',e=>e.preventDefault());      // e.detail 0: dalla tastiera o dal lettore di schermo
}
$('#fischia').onclick=()=>{const [w,h]=palco?.misure||[300,300];suona(w*.62,h*.4)};
$('#ritorno').onclick=()=>{mondo=stato.mondo;avvia()};

// ---- le due viste che hanno un indirizzo: il tasto indietro del telefono ne esce prima di lasciare la pagina
const interno=()=>!!history.state?.dentro,entra=h=>{history.pushState({dentro:1},'',h);rotta(true)};
for(const id of ['#sali','#tutti'])$(id).addEventListener('click',e=>{e.preventDefault();if($(id).getAttribute('aria-disabled')!=='true')entra($(id).getAttribute('href'))});
const indietro=()=>{if(interno())history.back();else{history.replaceState(null,'',location.pathname+location.search);rotta(true)}};
$('#scendi').onclick=$('#chiudiElenco').onclick=indietro;addEventListener('popstate',()=>rotta(true));
let dove='',uscita=0;
function rotta(mossa=false){
 if(filmAperto&&location.hash!=='#film'){const chiudi=filmAperto;filmAperto=null;chiudi();return}      // da qui si torna appena il video si è tolto di mezzo
 const senza=$('#palco').classList.contains('senza'),elenco=location.hash==='#pezzi'||senza,treno=location.hash==='#treno'&&!senza&&!calma&&NOMI[mondo].treno&&!!palco,prima=dove;dove=elenco?'pezzi':treno?'treno':'';
 $('#tavolo').hidden=elenco&&!senza;$('#elenco').hidden=!elenco;$('#chiudiElenco').hidden=senza;$('#tutti').hidden=senza;if(elenco)faiElenco();
 $('#tasti').hidden=treno;$('#bordo').hidden=!treno;$('#palco').classList.toggle('aBordo',treno);
 if(palco){if(palco.stato.vista!==(treno?'treno':'tavolo'))palco.treno(treno);if(elenco||document.hidden)palco.ferma();else if(!filmAperto)palco.riparti()}
 if(treno){clearTimeout(tornare);$('#vediTutto').hidden=true;scrivi('In carrozza!','Il plastico visto dalla cabina.','Con un dito giri la testa.')}else if(prima==='treno')racconta(selezione||quanti(),{fresco:!selezione||selezione===quanti()});
 if(mossa&&prima!==dove){scrollTo(0,0);const f=dove==='pezzi'?$('#elencoTitolo'):dove==='treno'?$('#fischia'):$({treno:'#sali',film:'#film'}[prima]||'#tutti');f.focus({preventScroll:true})}
}
/** «La cartolina»: se si arriva da lì si torna indietro davvero, così il tasto indietro del telefono non ripassa da qui. */
$('#torna').addEventListener('click',e=>{
 const da=document.referrer&&new URL(document.referrer);if(e.ctrlKey||e.metaKey||!da||da.origin!==location.origin||/plastico\.html$/.test(da.pathname)||da.pathname.replace(/index\.html$/,'')!==new URL('./',location.href).pathname||history.length<2)return;
 e.preventDefault();history.go(interno()?-2:-1);uscita=setTimeout(()=>{location.href='./'},900);
});

// ---- «Tutti i pezzi»
function faiElenco(){
 const n=quanti(),senza=$('#palco').classList.contains('senza'),restano=C.PEZZI-n;
 $('#elencoConto').textContent=n?(attuale()&&restano?'Fino a oggi '+(n===1?'è arrivato un pezzo':'sono arrivati '+n+' pezzi')+' su '+C.PEZZI+'.':'Finito '+conIl(dataLunga(arrivatoIl(C.PEZZI)))+': '+C.PEZZI+' pezzi.'):'Il primo pezzo arriva quando apri il Buongiorno.';
 $('#sorprese').textContent=restano?sorprese(restano)[0].toUpperCase()+sorprese(restano).slice(1):attuale()&&mondo<C.MONDI-1&&!NOMI[mondo+1]?'Il prossimo plastico sta arrivando':'';
 const m=$('#mondi');m.hidden=!stato.mondo;m.replaceChildren();if(stato.mondo)for(let i=0;i<=stato.mondo;i++){
  const b=crea('button','Il '+ORDINE[i]+' plastico'),fatto=i<stato.mondo||stato.pezzo===C.PEZZI;b.type='button';b.setAttribute('aria-pressed',String(i===mondo));b.append(crea('small',(fatto?'finito '+conIl(dataLunga(C.arrivato(stato.giorni,(i+1)*C.PEZZI))):pezzi(stato.pezzo)+' su '+C.PEZZI)+' · disegnato da '+NOMI[i].di));
  b.onclick=()=>{if(i===mondo){indietro();return}mondo=i;selezione=0;if(!senza)indietro();avvia()};m.append(b);
 }
 const lista=$('#lista');lista.replaceChildren();lista.setAttribute('start',n);
 for(let k=n;k>0;k--){
  const li=crea('li'),b=crea(senza?'div':'button',null,senza?'riga':'');if(!senza){b.type='button';b.onclick=()=>{indietro();racconta(k);vediDopo=k;if(palco)mostraPezzo()}}
  if(attuale()&&k===n&&arrivatoIl(k)===C.oggi())b.classList.add('nuovo');
  b.append(crea('span',String(k),'numero'),crea('strong',nomeDi(k)),crea('small',dataLunga(arrivatoIl(k))+(fraseDi(k)?'. '+fraseDi(k):'')));if(!senza)b.append(crea('span','Fammelo vedere','vedi'));li.append(b);lista.append(li);
 }
}
/** «Fammelo vedere»: dall'elenco alla scena, vicino al pezzo. */
let vediDopo=0;function mostraPezzo(){const k=vediDopo;vediDopo=0;if(k&&palco)setTimeout(()=>{if(palco)daVicino(k)},120)}

// ---- la foto e il video
const scarica=(blob,nome)=>{const url=URL.createObjectURL(blob),a=crea('a');a.href=url;a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)};
const nomeFile=()=>nomePlastico().replace(/ /g,'-')+'-di-papa-'+C.oggi(),quando=()=>attuale()?dataLunga(C.oggi(),true):'finito '+conIl(dataLunga(arrivatoIl(C.PEZZI))),scritte=()=>{const n=quanti(),k=palco.accanto||n;return {titolo:nomePlastico()+' di papà',giorno:quando(),conto:n?pezzi(n):'',ultimo:n?(k!==n?'Da vicino: ':n===C.PEZZI?'Finito! L’ultimo pezzo: ':'L’ultimo arrivato: ')+nomeDi(k):''}};
let occupato=false;
$('#manda').onclick=async()=>{
 if(occupato||!palco)return;occupato=true;if(palco.accanto)aspetta(8);const b=$('#manda'),testo=b.lastElementChild,prima=testo.textContent;testo.textContent='Preparo la foto…';b.disabled=true;
 try{
  const {fotografia,manda}=await import('./scatto.js'),tela=await fotografia(palco,scritte()),esito=await manda(tela,nomeFile()+'.png',scarica);tela.width=0;
  if(esito==='salvata')dire('Foto salvata tra i file scaricati.');else if(esito==='errore')dire('Condivisione non riuscita. Riprova.');
 }catch(e){console.warn(e);dire('Non riesco a fare la foto. Riprova.')}finally{occupato=false;testo.textContent=prima;b.disabled=!palco}
};
/** Il tasto del video compare solo dove il telefono sa fare un MP4 e solo se c'è qualcosa da raccontare; mai nelle APK. */
async function ceIlVideo(){if(inApk||quanti()<2){$('#film').hidden=true;return}try{const {strade}=await import('../video-codec.js'),si=(await strade('bassa')).length>0;$('#film').hidden=!si||$('#palco').classList.contains('senza')}catch{/* senza video c'è la foto */}}
$('#film').onclick=async()=>{
 if(occupato||!palco)return;occupato=true;palco.indica(0);
 try{
  const {apriFilm}=await import('./film.js'),n=quanti();await alTavolo();palco.ferma();
  const chiuso=apriFilm({palco,calma,box:$('#palco'),fascia:$('#fascia'),n,titolo:nomePlastico()+' di papà',nomi:NOMI[mondo].nomi,date:Array.from({length:n},(_,i)=>dataLunga(arrivatoIl(i+1))),oggi:quando(),conto:pezzi(n),nome:nomeFile(),dire,scarica,chiudi:indietro,chiudibile:f=>{filmAperto=f}});
  entra('#film');await chiuso;
 }catch(e){console.warn(e);dire('Il video non riesce. C’è sempre la foto.');if(location.hash==='#film')indietro()}
 finally{filmAperto=null;occupato=false;if(palco){dove='film';rotta(true)}}
};

// ---- la pagina che va e che viene
/** Un altro giorno, con la pagina rimasta aperta: si conta anche qui. */
function nuovoGiorno(){
 if(prova||filmAperto)return;const x=C.siVede(C.apri(),NOMI.length),era=stato.n;stato=x;if(x.n===era)return;mondo=stato.mondo;selezione=0;
 if(location.hash)history.replaceState(null,'',location.pathname+location.search);avvia();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){palco?.ferma();return}const era=giro;nuovoGiorno();if(era===giro&&palco&&dove!=='pezzi'&&!filmAperto)palco.riparti()});
setInterval(()=>{if(!document.hidden&&palco&&!filmAperto&&dove!=='pezzi')palco.imposta(cielo())},60000);
addEventListener('pagehide',()=>{clearTimeout(uscita);giro++;filmAperto?.();palco?.chiudi();palco=null;silenzio()});addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

if(!prova?.tempo)tempoVero(citta).then(t=>{if(t&&!prova?.tempo){tempo=t;palco?.imposta(cielo())}});
avvia();
if('serviceWorker' in navigator&&!inApk)navigator.serviceWorker.register('./sw.js').catch(()=>{});
