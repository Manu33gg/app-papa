// La pagina «La corsa» (#corsa): si apre sopra l'app, a tutto schermo, e fa rivedere la gara dal primo giorno a oggi.
// Qui ci sono i comandi (avvia, ferma, barra dei giorni, piano e veloce, da capo, voce, chiudi), la telecronaca e il podio; la scena la mette il
// proiettore. Si carica solo quando papà la apre.
import {records,str,date,articolo} from '../dati.js';
import {h,button,svg} from '../ui.js';
import {localGet,localSet} from '../sorgente.js';
import {preparaCorsa} from './dati_corsa.js';
import {telecronaca,conData,copione,perVoce} from './telecronaca.js';
import {creaProiettore,valoreDi,valoreAcqua,AUTORE} from './proiettore.js';
import {creaClassifica,classificaDetta,ONDA} from './classifica.js';

const SEGNI={avvia:'M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2Z',ferma:'M7 4.5h3.2v15H7zM13.8 4.5H17v15h-3.2z',capo:'M4 4v6h6M4.6 15a8.2 8.2 0 1 0 1.6-8.4L4 10',
 voce:'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11',muto:'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5m0-5-5 5',chiudi:'m6 6 12 12M18 6 6 18'};
const segno=n=>svg('prev-icon corsa-segno is-'+n,'0 0 24 24',SEGNI[n]);
const limita=(x,a,b)=>Math.max(a,Math.min(b,x));
/** Quanti secondi dura un giorno di borsa: con pochi giorni c'è il tempo di leggere tutto, con un anno intero la corsa resta sotto il minuto e mezzo. */
export const secondiAlGiorno=(giorni,passo)=>{const n=Math.max(1,giorni-1);return passo==='veloce'?limita(28/n,.12,1.3):limita(82/n,.36,3.4)};

let stile=null;
/** Il foglio di stile della corsa arriva insieme alla corsa, non con l'app. */
function caricaStile(){
 return stile||=new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./corsa.css',import.meta.url).href;l.onload=ok;l.onerror=()=>{stile=null;ok()};document.head.append(l)});
}
const carica3d=async()=>{const [THREE,{creaScena}]=await Promise.all([import('../lib/tre.min.js'),import('./scena.js')]);return {THREE,creaScena}};

/** La voce italiana del telefono, se c'è. */
function voceItaliana(){
 try{const v=window.speechSynthesis?.getVoices().filter(v=>/^it([-_]|$)/i.test(v.lang))||[];return v.find(v=>v.localService)||v[0]||null}catch{return null}
}

/**
 * Apre la corsa. data: arena.json; sfida: quale si guarda; suSfida(id): papà ne ha scelta un'altra; suChiudi(): il tasto «Chiudi».
 * Restituisce {chiudi(), aggiorna(data)}.
 */
export async function apriCorsa({data,sfida,suSfida=()=>{},suChiudi=()=>{}}){
 await caricaStile();
 const radice=document.documentElement,calma=matchMedia('(prefers-reduced-motion: reduce)').matches,contrasto=radice.dataset.contrast==='high',disegno=new URLSearchParams(location.search).get('disegno')||'auto';
 let corsa=null,battute=[],righe=[],proiettore=null,classifica=null,t=0,stato='carica',passo=localGet('arena-corsa-passo')==='veloce'?'veloce':'piano';
 let quadro=0,prima=0,inizio=performance.now(),attesa=0,battuta=-1,giorno=-1,verso=null,chiusa=false,trascina=false,riprendi=false,mossa=performance.now(),salta=false,nuovi=null,sveglia=null,dire=0;
 let voce=null,voceSi=localGet('arena-corsa-voce')==='si',dice=null,diceDa=0;

 // ---- la pagina
 // chi ha disegnato la scena, in piccolo dove non copre nessuna: nell'ultima casella della classifica, sugli schermi larghi accanto al titolo, con il
 // testo molto grande nella nota in fondo (il foglio di stile ne mostra una sola)
 const firma=h('p','corsa-firma','Scena di '+AUTORE);
 const scelta=h('select','corsa-scelta'),titolo=h('p','corsa-eyebrow','La corsa');titolo.id='corsaTitolo';scelta.setAttribute('aria-label','Scegli la sfida');
 const tastoVoce=button(null,'corsa-tasto corsa-voce',()=>impostaVoce(!voceSi)),tastoChiudi=button(null,'corsa-tasto corsa-chiudi',()=>suChiudi());
 tastoVoce.append(segno('voce'),segno('muto'),h('span',null,'Voce'));tastoVoce.hidden=true;tastoChiudi.append(segno('chiudi'),h('span',null,'Chiudi'));tastoChiudi.setAttribute('aria-label','Chiudi la corsa');
 const testata=h('header','corsa-testata',h('div','corsa-titolo',h('div','corsa-occhiello',titolo,firma),scelta),tastoVoce,tastoChiudi);
 const palco=h('div','corsa-palco'),finestra=h('div','corsa-finestra',palco),avviso=h('p','corsa-attesa','Preparo la corsa…'),sopra=h('div','corsa-sopra');
 const giornoDetto=h('span',null),livello=h('b','num'),quando=h('p','corsa-data',giornoDetto,h('span','corsa-livello',svg('prev-icon','0 0 24 24',ONDA),h('span',null),livello)),testo=h('p','corsa-testo'),podio=h('p','corsa-podio'),frase=h('div','corsa-frase',quando,podio,testo);podio.hidden=true;
 const barra=h('input','corsa-cursore'),bolla=h('span','corsa-bolla'),dal=h('span',null),al=h('span',null),strada=h('div','corsa-strada',h('div','corsa-binario',barra,bolla),h('div','corsa-estremi',dal,al));
 barra.type='range';barra.min='0';barra.step='any';barra.value='0';barra.setAttribute('aria-label','Il giorno della corsa');bolla.setAttribute('aria-hidden','true');
 const daCapo=button(null,'corsa-tasto corsa-capo',()=>{vai(0);avvia()}),play=button(null,'corsa-play',()=>alterna());daCapo.setAttribute('aria-label','Da capo');daCapo.append(segno('capo'),h('span',null,'Da capo'));play.append(segno('avvia'),segno('ferma'),segno('capo'));
 const passi=h('div','corsa-passo'),tasti={};passi.setAttribute('role','group');passi.setAttribute('aria-label','Velocità');
 for(const [id,nome] of [['piano','Piano'],['veloce','Veloce']]){tasti[id]=button(nome,'corsa-marcia',()=>impostaPasso(id));passi.append(tasti[id])}
 const detta=h('p','prev-sr');detta.setAttribute('aria-live','polite');
 const pagina=h('div','corsa',finestra,sopra,testata,avviso,h('div','corsa-sotto',frase,strada,h('div','corsa-comandi',daCapo,play,passi),h('p','corsa-nota','Soldi finti, prezzi veri. Non è consulenza finanziaria.',h('span','corsa-firma-nota',' Scena di '+AUTORE+'.'))),detta);
 pagina.id='corsaPagina';pagina.setAttribute('role','dialog');pagina.setAttribute('aria-modal','true');pagina.setAttribute('aria-labelledby','corsaTitolo');pagina.dataset.stato=stato;
 // mentre la corsa è aperta il resto dell'app non si tocca e non scorre
 const dietro=[...document.body.children].filter(e=>!e.inert&&e.tagName!=='SCRIPT'),tornaA=document.activeElement;for(const e of dietro)e.inert=true;
 document.body.append(pagina);radice.classList.add('corsa-aperta');
 const titoloPrima=document.title;document.title='Arena AI · La corsa';

 // ---- la gara scelta
 function sfide(d){return records(d?.leghe).map((l,i)=>({id:str(l.id,'lega-'+i),nome:str(l.nome,'Sfida '+(i+1)),l}))}
 async function monta(id,daCapoSubito=true){
  proiettore?.distruggi();proiettore=null;classifica?.nodo.remove();classifica=null;zitta();
  const tutte=sfide(data),questa=tutte.find(s=>s.id===id)||tutte[0];
  scelta.replaceChildren(...tutte.map(s=>{const o=h('option',null,s.nome);o.value=s.id;return o}));if(questa)scelta.value=questa.id;scelta.disabled=tutte.length<2;
  corsa=questa?preparaCorsa(questa.l,null,data.nomi):null;pagina.classList.toggle('is-vuota',!corsa);pagina.classList.toggle('is-sola',corsa?.giorni.length===1);
  if(!corsa){imposta('fermo');avviso.hidden=false;avviso.textContent='La corsa comincia con il primo giorno di borsa di questa sfida.';tastoChiudi.focus({preventScroll:true});return}
  battute=telecronaca(corsa);const n=corsa.giorni.length;barra.max=String(n-1);barra.disabled=n<2;dal.textContent=corsa.dati.etichette[0];al.textContent=corsa.dati.etichette[n-1];
  classifica=creaClassifica(corsa,{firma:'Scena di '+AUTORE});sopra.append(classifica.nodo);classifica.svelta(secondi()<.9);classifica.larghe(pagina.classList.contains('is-larga')&&corsa.livello==='inizio'?3:4);livello.previousSibling.textContent=corsa.livello==='indice'?'Indice':'Inizio';riservaFrase();ricopia();
  battuta=giorno=-1;t=calma||n<2?n-1:0;avviso.textContent='Preparo la corsa…';avviso.hidden=false;imposta('carica');mostra(true);
  const mio=proiettore=creaProiettore({palco,corsa,opzioni:{calma,contrasto,tv:false},carica3d,disegno,margini,suTipo:tipo=>{if(!chiusa)pagina.dataset.disegno=tipo}});
  await mio.prepara();if(chiusa||mio!==proiettore)return;
  avviso.hidden=true;salta=true;
  if(n<2){imposta('sola')}else if(calma||!daCapoSubito)finisci();else{attesa=1.5;avvia()}
  play.focus({preventScroll:true});gira();
 }
 /** Lo spazio già occupato: in cima la testata e, sugli schermi larghi, la classifica; in fondo i testi, che passano sopra l'acqua vuota. */
 let ingombro=null;
 function margini(){
  if(!ingombro){const p=palco.getBoundingClientRect(),q=testata.getBoundingClientRect(),c=pagina.classList.contains('is-larga')?sopra.getBoundingClientRect():q;ingombro={alto:Math.max(4,Math.max(q.bottom-8,c.bottom+4)-p.top),basso:Math.max(6,p.bottom-finestra.getBoundingClientRect().bottom+6)}}
  return ingombro;
 }
 /** Le frasi hanno lunghezze diverse: lo spazio si tiene per la più lunga, così la scena non cambia misura a ogni giorno. */
 function riservaFrase(){
  frase.style.minHeight='';const prova=frase.cloneNode(true),[d,p,x]=prova.children;prova.className='corsa-frase corsa-misura';p.hidden=true;frase.after(prova);d.firstChild.textContent=dataDetta('2026-09-30');
  let alta=0;for(const b of [...battute].sort((a,b)=>b.testo.length-a.testo.length).slice(0,6)){x.textContent=b.testo;alta=Math.max(alta,prova.offsetHeight)}
  if(corsa.giorni.length>1){const f=finale();prova.classList.add('is-fine');p.hidden=f.tre.length<2;p.replaceChildren(...medaglie(f.tre));x.textContent=f.testo;alta=Math.max(alta,prova.offsetHeight)}
  prova.remove();if(alta)frase.style.minHeight=Math.ceil(alta)+'px';
 }
 /** «Giovedì 17 dicembre»; con il testo molto grande su uno schermo stretto, «17 dicembre». */
 const dataDetta=g=>pagina.classList.contains('is-stretta')?date(g,'long').split(' ').slice(1).join(' '):date(g,'long');
 const secondi=()=>secondiAlGiorno(corsa.giorni.length,passo);
 /** Quali frasi si leggono mentre si corre: tutte se c'è tempo, altrimenti le più importanti. */
 function ricopia(){if(corsa)righe=copione(battute,Math.ceil((voceSi&&voce?5.4:passo==='veloce'?2.6:3.2)/secondi()-.05))}

 // ---- che cosa si vede in questo momento
 function imposta(s){stato=s;pagina.dataset.stato=s;const nome=s==='corre'?'Ferma la corsa':s==='fine'?'Rivedi la corsa':'Fai partire la corsa';play.setAttribute('aria-label',nome);play.title=nome;tieniAcceso(s==='corre')}
 function mostra(subito=false){
  if(!corsa)return;const n=corsa.giorni.length,g=limita(Math.round(t),0,n-1);
  if(g!==giorno||subito){giorno=g;classifica?.mostra(g);livello.textContent=valoreAcqua(corsa,g);bolla.textContent=corsa.dati.etichette[g];barra.setAttribute('aria-valuetext',date(corsa.giorni[g],'long')+', giorno '+(g+1)+' di '+n);
   const b=stato==='corre'?righe.filter(i=>i<=g).at(-1)??0:g;if(b!==battuta||subito)scrivi(b)}
  const q=n>1?t/(n-1):0;if(!trascina)barra.value=String(t);strada.style.setProperty('--fatto',(q*100).toFixed(2)+'%');strada.style.setProperty('--q',q.toFixed(4));
 }
 function scrivi(i){
  battuta=i;const b=battute[i];if(!b)return;podio.hidden=true;frase.classList.remove('is-fine');
  giornoDetto.textContent=dataDetta(b.giorno)+(corsa.provvisorio&&i===battute.length-1?', ore '+corsa.provvisorio:'');testo.textContent=b.testo;
  if(stato==='corre'){testo.classList.remove('is-nuova');void testo.offsetWidth;testo.classList.add('is-nuova')}
  if(voceSi&&voce&&(stato==='corre'||stato==='fermo'))parla(conData(b));
  // il lettore di schermo la dice con calma: se intanto ne arriva un'altra, vale l'ultima; se parla già la voce della corsa, tace
  clearTimeout(dire);dire=setTimeout(()=>{if(!chiusa&&!(voceSi&&voce))detta.textContent=conData(b)},stato==='corre'?250:700);
 }
 /** Il finale: le prime tre e una riga su chi batte il mercato (o su chi guadagna). */
 function finale(){
  const k=corsa.fatti.at(-1),q=k.sopra.length+' su '+k.n;
  return {tre:k.gara.slice(0,3),testo:corsa.livello==='indice'?(k.sopra.length===k.n?'Sono tutte sopra l’acqua: battono il mercato.':k.sopra.length?'Sopra l’acqua: '+q+'. Le altre inseguono il mercato.':'Per ora il mercato è davanti a tutte.')
   :'La prima ha '+valoreDi(corsa,k.primo.c,k.i)+'. '+(k.sopra.length===k.n?'Sono tutte in guadagno.':k.sopra.length?'In guadagno: '+q+'.':'Per ora sono tutte sotto i soldi dell’inizio.')};
 }
 const medaglie=tre=>tre.map((r,i)=>h('span','corsa-medaglia',h('span','pos-badge pos-'+(i+1),String(i+1)),h('span',null,r.c.nome)));
 function finisci(){
  t=corsa.giorni.length-1;imposta('fine');mostra(true);
  const b=battute.at(-1),f=finale();podio.replaceChildren(...medaglie(f.tre));podio.hidden=f.tre.length<2;frase.classList.add('is-fine');testo.textContent=f.testo;
  const ultimo=corsa.giorni.at(-1),oggi=ultimo===new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
  giornoDetto.textContent='Il podio '+(oggi?'di oggi':articolo('del',pagina.classList.contains('is-stretta')?date(ultimo,'short'):date(ultimo,'long').split(' ').slice(1).join(' ')))+(corsa.provvisorio?', ore '+corsa.provvisorio:'');
  clearTimeout(dire);dire=setTimeout(()=>{if(!chiusa)detta.textContent='Fine della corsa. '+b.testo+' '+classificaDetta(corsa,corsa.giorni.length-1)},400);
 }

 // ---- i comandi
 function vai(x,{scatta=true}={}){if(!corsa)return;t=limita(x,0,corsa.giorni.length-1);verso=null;if(scatta)salta=true;if(stato==='fine'&&t<corsa.giorni.length-1)imposta('fermo');mostra();muovi()}
 function avvia(){if(!corsa||corsa.giorni.length<2)return;if(t>=corsa.giorni.length-1){t=0;salta=true}if(t===0)attesa=Math.max(attesa,.9);verso=null;if(nuovi&&t===0){const d=nuovi;nuovi=null;data=d;void monta(scelta.value);return}imposta('corre');mostra(true);muovi()}
 function fermati(){if(stato!=='corre')return;imposta('fermo');zitta();verso=Math.round(t);giorno=-1;mostra();muovi()}
 function alterna(){if(stato==='corre')fermati();else if(stato!=='carica')avvia()}
 function giornoDopo(d){if(!corsa||corsa.giorni.length<2)return;const era=stato==='corre';if(era){imposta('fermo');zitta()}const m=limita(Math.round(verso??t)+d,0,corsa.giorni.length-1);if(stato==='fine')imposta('fermo');if(calma)vai(m);else{verso=m;muovi()}}
 function impostaPasso(p){passo=p;localSet('arena-corsa-passo',p);for(const k in tasti){tasti[k].setAttribute('aria-pressed',String(k===p));tasti[k].classList.toggle('is-active',k===p)}if(corsa)classifica?.svelta(secondi()<.9);ricopia()}
 function impostaVoce(si){voceSi=si;localSet('arena-corsa-voce',si?'si':'no');tastoVoce.setAttribute('aria-pressed',String(si));tastoVoce.setAttribute('aria-label',si?'Voce accesa: tocca per spegnerla':'Voce spenta: tocca per far leggere la telecronaca');if(!si)zitta();else if(corsa&&battuta>=0&&stato!=='carica')parla(stato==='fine'?battute.at(-1).testo:conData(battute[battuta]));ricopia()}

 // ---- la voce
 function parla(t){
  if(!voce)return;try{const u=new SpeechSynthesisUtterance(perVoce(t));u.lang='it-IT';u.voice=voce;u.rate=1.04;u.onend=u.onerror=()=>{if(dice===u)dice=null};dice=u;diceDa=performance.now();speechSynthesis.cancel();setTimeout(()=>{if(dice===u&&!chiusa)speechSynthesis.speak(u)},50)}catch{dice=null}
 }
 function zitta(){dice=null;try{window.speechSynthesis?.cancel()}catch{/* niente voce su questo telefono */}}
 function cercaVoce(){voce=voceItaliana();if(tastoVoce.hidden===!voce)return;tastoVoce.hidden=!voce;misura();if(voce)ricopia()}

 // ---- lo schermo resta acceso mentre si corre
 async function tieniAcceso(si){try{if(si&&!sveglia&&navigator.wakeLock&&!document.hidden){sveglia=await navigator.wakeLock.request('screen');sveglia.addEventListener('release',()=>sveglia=null);if(stato!=='corre')await sveglia?.release()}else if(!si&&sveglia){const s=sveglia;sveglia=null;await s.release()}}catch{sveglia=null}}

 // ---- un fotogramma dopo l'altro
 function gira(){if(!quadro&&!chiusa&&!document.hidden){prima=0;quadro=requestAnimationFrame(fotogramma)}}
 function muovi(){mossa=performance.now();gira()}
 function fotogramma(ora){
  quadro=0;if(chiusa||!proiettore?.pronto)return;
  const ms=prima?ora-prima:16,dt=Math.min(.1,ms/1000);prima=ora;
  if(stato==='corre'){
   if(!salta)proiettore.tempo(ms);
   if(attesa>0)attesa-=dt;
   else{
    let x=t+dt/secondi();
    // con la voce si aspetta che la frase sia finita prima di passare alla prossima
    if(dice&&ora-diceDa<12000){const poi=righe.find(i=>i>battuta);if(poi!==undefined&&x>poi-.52)x=Math.max(t,poi-.52)}
    t=x;if(t>=corsa.giorni.length-1)finisci();else mostra();
   }
  }else if(verso!==null){const d=verso-t;if(Math.abs(d)<.004){t=verso;verso=null}else t+=d*(1-Math.exp(-dt*9));mostra()}
  proiettore.disegna(t,(ora-inizio)/1000,salta?0:dt);salta=false;
  // ferma: le onde continuano per un po', poi si riposa anche il telefono; chi ha chiesto meno movimento ha una scena ferma
  const viva=stato==='corre'||verso!==null||trascina;if(viva||(!calma&&ora-mossa<45000))quadro=requestAnimationFrame(fotogramma);
 }

 // ---- ascoltatori
 barra.addEventListener('pointerdown',()=>{trascina=true;riprendi=stato==='corre';if(riprendi){imposta('fermo');zitta()}strada.classList.add('is-presa')});
 barra.addEventListener('input',()=>{const x=Number(barra.value);if(stato==='corre')imposta('fermo');vai(x)});
 const lascia=()=>{if(!trascina)return;trascina=false;strada.classList.remove('is-presa');if(riprendi&&t<corsa.giorni.length-1)avvia();else if(t>=corsa.giorni.length-1-.02)finisci();else{verso=Math.round(t);muovi()}riprendi=false};
 barra.addEventListener('pointerup',lascia);barra.addEventListener('pointercancel',lascia);barra.addEventListener('change',lascia);
 scelta.addEventListener('change',()=>{suSfida(scelta.value);void monta(scelta.value)});
 function tastiera(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return;const su=e.target;
  if(e.key==='Escape'){e.preventDefault();suChiudi();return}
  if(su===scelta)return;
  if(e.key===' '||e.key==='k'){if(su.tagName==='BUTTON'&&e.key===' ')return;e.preventDefault();alterna()}
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();giornoDopo(e.key==='ArrowRight'?1:-1)}
  else if(e.key==='Home'){e.preventDefault();if(stato==='corre')imposta('fermo');vai(0)}
  else if(e.key==='End'){e.preventDefault();if(corsa&&corsa.giorni.length>1){salta=true;finisci();muovi()}}
 }
 pagina.addEventListener('keydown',tastiera);palco.addEventListener('click',()=>{if(corsa?.giorni.length>1)alterna()});
 const misura=()=>{ingombro=null;const larga=innerWidth>=900||innerWidth>innerHeight*1.25,rem=parseFloat(getComputedStyle(radice).fontSize);pagina.classList.toggle('is-larga',larga);classifica?.larghe(larga&&corsa.livello==='inizio'?3:4);
  // di traverso con il testo molto grande la striscia non ha posto fra il titolo e «Chiudi»
  pagina.classList.toggle('is-senza-striscia',larga&&innerWidth<(voce?53:48)*rem);pagina.classList.toggle('con-voce',!!voce);
  // con il testo molto grande su uno schermo stretto la classifica coprirebbe la scena: bastano i nomi, che sono già in ordine
  // (si conta anche lo spazio che prende lei: così toglierla o rimetterla non cambia la risposta)
  pagina.classList.toggle('is-stretta',!larga&&(finestra.clientWidth<17.5*rem||finestra.clientHeight+sopra.offsetHeight<21*rem));proiettore?.misura();proiettore?.rimisura();salta=true;muovi()};
 const guarda=new ResizeObserver(misura);guarda.observe(palco);guarda.observe(sopra);
 let larghezza=innerWidth;const cambiaFinestra=()=>{if(innerWidth!==larghezza){larghezza=innerWidth;if(corsa)riservaFrase()}misura()};window.addEventListener('resize',cambiaFinestra);
 const nascosta=()=>{if(document.hidden){cancelAnimationFrame(quadro);quadro=0;zitta()}else{if(stato==='corre')void tieniAcceso(true);muovi()}};document.addEventListener('visibilitychange',nascosta);
 const vociPronte=()=>cercaVoce();try{window.speechSynthesis?.addEventListener('voiceschanged',vociPronte)}catch{/* niente voce */}
 document.fonts?.ready.then(()=>{if(!chiusa){ingombro=null;proiettore?.rimisura();muovi()}});

 impostaPasso(passo);cercaVoce();impostaVoce(voceSi);misura();
 void monta(sfida);

 return {
  chiudi(){
   if(chiusa)return;chiusa=true;cancelAnimationFrame(quadro);clearTimeout(dire);zitta();void tieniAcceso(false);guarda.disconnect();window.removeEventListener('resize',cambiaFinestra);document.removeEventListener('visibilitychange',nascosta);
   try{window.speechSynthesis?.removeEventListener('voiceschanged',vociPronte)}catch{/* niente voce */}
   proiettore?.distruggi();pagina.remove();radice.classList.remove('corsa-aperta');for(const e of dietro)e.inert=false;document.title=titoloPrima;if(tornaA?.isConnected)tornaA.focus({preventScroll:true});
  },
  /** Dati nuovi mentre la corsa è aperta: se è finita si aggiorna subito, altrimenti alla prossima partenza da capo. */
  aggiorna(d){if(chiusa||d===data)return;if(stato==='fine'||stato==='sola'||!corsa){data=d;void monta(scelta.value||sfida,false)}else nuovi=d},
 };
}
