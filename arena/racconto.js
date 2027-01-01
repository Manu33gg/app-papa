// «La giornata in breve»: il racconto scritto dal programma della gara (arena/racconto.py), da leggere o da ascoltare con la voce italiana del telefono.
// Se nei dati non c'è, il riquadro non compare. Senza una voce italiana, e nelle APK, non compare «Ascolta» e resta il testo.
import {list,str,articolo} from './dati.js';
import {h,button,titolo,svg} from './ui.js';
import {localGet,localSet} from './sorgente.js';

const sintesi=window.speechSynthesis,puo=!(window.Android&&typeof Android.shareImage==='function')&&!!sintesi&&typeof SpeechSynthesisUtterance==='function';
const VELOCITA=.92,DISEGNI={ascolta:'M11 5 6.5 9H3v6h3.5L11 19ZM15 9a4.2 4.2 0 0 1 0 6M17.8 6.2a8.2 8.2 0 0 1 0 11.6',ferma:'M7 7h10v10H7Z',manda:'M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6'};
let voce=null,aspetto=puo,lettura=null,vista=null,dico=()=>{};
const scartate=new Set();

// ---- la voce del telefono
/** Le voci italiane, dalla migliore. La lingua può essere scritta it-IT o it_IT; meglio quelle che parlano anche senza rete, per ultime quelle per gioco di Apple. */
function italiane(){
 let voci=[];try{voci=[...sintesi.getVoices()]}catch{}
 const punti=v=>(v.localService!==false?4:0)+(v.default?2:0)+(/^it[-_]it/i.test(v.lang)?1:0)+(/natural|enhanced|premium|migliorat|avanzat/i.test(v.name)?1:0)-(/^(eddy|flo|grandma|grandpa|nonn[ao]|reed|rocko|sandy|shelley)\b/i.test(v.name)?5:0);
 return voci.filter(v=>/^ita?([-_]|$)/i.test(v.lang||'')&&!scartate.has(v.voiceURI)).sort((a,b)=>punti(b)-punti(a));
}
/** L'elenco delle voci spesso arriva dopo che la pagina è pronta: si riguarda ogni volta che cambia. */
function cerca(){
 if(!puo||lettura)return;
 const v=italiane()[0]||null;if(v===voce)return;
 voce=v;if(v)localSet('arena-voce','si');scriviTasto();
}
if(puo){
 cerca();sintesi.addEventListener?.('voiceschanged',cerca);
 for(const t of [250,1000,3000])setTimeout(cerca,t);
 setTimeout(()=>{cerca();aspetto=false;if(!voce&&!scartate.size)localSet('arena-voce','no');scriviTasto()},7000);
 // si sta zitti appena si cambia pagina, si passa a un'altra app o si chiude
 addEventListener('hashchange',ferma);addEventListener('pagehide',ferma);document.addEventListener('visibilitychange',()=>{if(document.hidden)ferma()});
}
/** Le frasi lunghe si dividono dove si prende fiato: certe voci si fermano da sole dopo una quindicina di secondi. */
function fiati(t){
 const tagli=t.length>150?[...t.matchAll(/[:;,] /g)].map(m=>[m.index+1,Math.abs(m.index-t.length/2)+(m[0]===', '?25:0)]).filter(([i])=>i>40&&t.length-i>40):[];
 if(!tagli.length)return [t];
 const i=tagli.reduce((a,b)=>b[1]<a[1]?b:a)[0];return [...fiati(t.slice(0,i)),...fiati(t.slice(i+1))];
}
const pronuncia=t=>t.replace(/\bClaude\b/g,'Clod');
let schermo=null;
/** Mentre si ascolta lo schermo non si spegne. */
async function acceso(si){try{if(!si){const s=schermo;schermo=null;await s?.release();return}schermo=await navigator.wakeLock?.request('screen');if(!lettura)acceso(false)}catch{}}

function ascolta(r){
 const pezzi=r.parlato.flatMap((t,i)=>fiati(t).map(x=>({frase:i-1,testo:pronuncia(x)}))),occupata=sintesi.speaking||sintesi.pending;
 lettura={r,pezzi,a:0};if(vista)apri(vista,true);acceso(true);scriviTasto();
 if(occupata){sintesi.cancel();setTimeout(di,120,lettura,0)}else di(lettura,0);
}
/** Dice un pezzo e, quando ha finito, passa al prossimo. */
function di(l,a){
 if(lettura!==l)return;if(a>=l.pezzi.length){ferma();return}
 l.a=a;segna();
 const testo=l.pezzi[a].testo,u=l.voce=new SpeechSynthesisUtterance(testo);     // tenuta da parte: certi browser buttano via la frase mentre la dicono
 let fatto=false;const poi=fn=>()=>{if(fatto||lettura!==l)return;fatto=true;clearTimeout(l.guardia);fn()};
 u.lang='it-IT';if(voce){u.voice=voce;u.lang=voce.lang.replace('_','-')}
 u.rate=VELOCITA;u.onend=poi(()=>di(l,a+1));
 u.onerror=e=>poi(()=>{
  if(['canceled','interrupted'].includes(e.error)||l.senza){const muta=l.senza;ferma();if(muta)dico('La voce del telefono non risponde: il racconto resta qui da leggere.');return}
  if(voce)scartate.add(voce.voiceURI);voce=italiane()[0]||null;l.senza=!voce;di(l,a)     // si prova con un'altra voce italiana, alla fine con quella che sceglie il telefono
 })();
 l.guardia=setTimeout(poi(()=>{sintesi.cancel();setTimeout(di,120,l,a+1)}),5000+testo.length*170);     // se il telefono si dimentica di dire che ha finito, si va avanti
 sintesi.speak(u);
}
export function ferma(){
 if(!lettura)return;
 const l=lettura;lettura=null;clearTimeout(l.guardia);try{sintesi.cancel()}catch{}
 acceso(false);scriviTasto();segna();
 const v=vista;if(v?.nuovi&&v.box.isConnected){const nuovo=racconto(...v.nuovi);nuovo?v.box.replaceWith(nuovo):v.box.remove()}      // mentre si ascoltava sono arrivati dati nuovi
}

// ---- il riquadro
const segna=()=>vista?.frasi.forEach((f,i)=>f.classList.toggle('is-letta',!!lettura&&lettura.pezzi[lettura.a].frase===i));
function scriviTasto(){
 const b=vista?.tasto;if(!b)return;const su=!!lettura;
 b.hidden=!vista.r.parlato||!(voce||su||(aspetto&&localGet('arena-voce')==='si'));      // se l'altra volta la voce c'era, il tasto si mette subito e la pagina non salta
 b.classList.toggle('is-on',su);b.setAttribute('aria-label',su?'Ferma la lettura':'Ascolta il racconto, letto a voce');
 b.replaceChildren(svg('prev-icon','0 0 24 24',DISEGNI[su?'ferma':'ascolta'],su?{fill:'currentColor'}:{}),h('span',null,su?'Ferma':'Ascolta'));
}
/** Sul telefono si vede il primo capoverso, il resto con «Leggi tutto»: una frase non si taglia mai a metà. */
function apri(v,tutto){v.testo.classList.toggle('clamp',!tutto);v.piu.textContent=tutto?'Riduci':'Leggi tutto';v.piu.setAttribute('aria-expanded',String(tutto))}
/** «Leggi tutto» c'è solo quando manca davvero qualcosa (sul PC si vede sempre tutto): per tre righe in più non si nasconde niente. */
const occhio=new ResizeObserver(()=>{
 const v=vista,t=v?.testo;if(!t?.classList.contains('clamp'))return;
 const altri=[...t.children].slice(1),chiusi=altri.some(p=>!p.offsetHeight);if(!chiusi){v.piu.hidden=true;return}
 t.classList.remove('clamp');const righe=altri.reduce((s,p)=>s+p.offsetHeight,0)/(parseFloat(getComputedStyle(t).lineHeight)||27);t.classList.add('clamp');
 v.piu.hidden=righe<3.5;if(righe<3.5)apri(v,true);
});

/** Il racconto da mostrare adesso. Nei giorni di chiusura in cui il mese è finito c'è quello del mese, già pronto nei dati. Se i dati sono fermi si toglie
    l'ultima frase, che parla di un giro ormai passato. */
function scegli(d){
 const t=Date.parse(d.prossimo_giro_t||''),fermi=Number.isFinite(t)&&Date.now()-t>6*36e5,oggi=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
 const x=!fermi&&typeof d.racconto_dopo?.dal==='string'&&oggi>=d.racconto_dopo.dal?d.racconto_dopo:d.racconto,frasi=list(x?.scritto).filter(s=>typeof s==='string'&&s);
 if(!frasi.length)return null;
 const n=frasi.length-(fermi&&frasi.length>2?1:0),detti=list(x.parlato),capi=list(x.capoversi);
 return {...x,fermi,scritto:frasi.slice(0,n),parlato:detti.length===frasi.length+1?detti.slice(0,n+1):null,capoversi:capi.reduce((a,b)=>a+b,0)===frasi.length?capi:[frasi.length]};
}
/** Il riquadro di «Oggi», subito dopo «Chi batte il mercato?», oppure null se nei dati il racconto non c'è. Se qualcosa non torna la pagina si apre lo stesso, senza. */
export function racconto(data,ctx={},giornale=null){try{return riquadro(data,ctx,giornale)}catch{vista=null;return null}}
function riquadro(data,ctx,giornale){
 const r=lettura?lettura.r:scegli(data);if(ctx.toast)dico=ctx.toast;
 if(!r){vista=null;return null}
 const frasi=r.scritto.map(t=>h('span','racconto-frase',t)),testo=h('div','racconto-testo'),tasto=button(null,'primary racconto-voce',()=>lettura?ferma():ascolta(vista.r));
 let da=0;for(const n of r.capoversi){const p=h('p',null,frasi.slice(da,da+n).flatMap((f,i)=>i?[' ',f]:[f]));if(p.childNodes.length)testo.append(p);da+=n}
 const v={r,testo,frasi,tasto,nuovi:lettura?[data,ctx,giornale]:null};
 v.piu=button('Leggi tutto','link-btn',()=>apri(v,testo.classList.contains('clamp')));v.piu.hidden=true;apri(v,!!lettura);tasto.id='ascolta';
 const corpo=h('div','racconto-corpo',testo,' ',v.piu),nome=str(r.titolo,'La giornata in breve'),tasti=h('div','racconto-tasti',tasto);
 if(r.guadagni&&!r.fermi){const manda=button(null,'share-btn',()=>immagine(data,r,manda));manda.append(svg('prev-icon','0 0 24 24',DISEGNI.manda,{'stroke-width':2.2}),h('span',null,'Manda'));manda.setAttribute('aria-label','Manda «'+nome+'» come immagine');tasti.append(manda)}
 v.box=h('section','panel racconto',h('div','panel-header',h('div','panel-head-text',titolo(nome,'orologio'),h('p','panel-sub',periodo(r))),tasti),corpo,
  r.fermi?h('p','note','I dati sono fermi: questo è l’ultimo racconto arrivato.'):null,r.tipo==='mese'?giornale:null);
 vista=v;scriviTasto();segna();occhio.disconnect();occhio.observe(corpo);
 return v.box;
}
/** Di quando parla. Per un mese i giorni della settimana non servono: «Dal 9 al 30 dicembre» e non «Da mercoledì 9 a mercoledì 30 dicembre», che con il testo grande va a capo. */
function periodo(r){const t=str(r.quando,''),m=r.tipo==='mese'&&/^Da \S+ (\d+°?(?: \S+)?) a \S+ (\d+°? \S+)$/.exec(t);return m?articolo('Dal',m[1])+' '+articolo('al',m[2]):t}
/** L'immagine da mandare su WhatsApp: si disegna solo quando papà tocca. */
async function immagine(data,r,tasto){
 if(tasto.disabled)return;tasto.disabled=true;dico('Preparo l’immagine…');
 try{const {condividiRacconto}=await import('./racconto-immagine.js');await condividiRacconto(data,r,dico)}catch{dico('Impossibile preparare l’immagine. Riprova.')}finally{tasto.disabled=false}
}
