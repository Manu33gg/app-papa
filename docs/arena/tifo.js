// «La tua AI»: papà sceglie per chi fare il tifo, dalla scheda di un conto, e in «Oggi» trova com'è messa (idea di Gemini, 31 dicembre 2026).
// La scelta resta in questo telefono (localStorage, chiave «arena-tifo»): non arriva alle AI e non cambia niente nella gara.
import {num,money,perSoldi} from './dati.js';
import {h,svg,link,button,accountHref} from './ui.js';

const CHIAVE='arena-tifo',COCCARDA='M12 2.5a6 6 0 1 1 0 12a6 6 0 1 1 0-12M12 6a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5M8.6 13.6 6.5 21.5 12 18.4l5.5 3.1-2.1-7.9';
const segno=()=>svg('tifo-segno','0 0 24 24',COCCARDA);
let scorta='';                    // se il telefono non lascia salvare, la scelta vale finché l'app resta aperta
/** L'AI scelta («claude»…), oppure ''. */
export function tifo(){try{return localStorage.getItem(CHIAVE)??scorta}catch{return scorta}}
function scegli(id){scorta=id;try{if(id)localStorage.setItem(CHIAVE,id);else localStorage.removeItem(CHIAVE)}catch{/* resta la scorta */}}
const eSua=p=>p.tipo==='ai'&&p.id===tifo();

/** A che posto è fra le AI (1 è la prima) e chi ha subito davanti e dietro. fa: 0 adesso, 1 alla chiusura di prima. null se non si può dire. */
export function posto(p,ai,fa=0){
 const vale=x=>fa?num(x.curva?.at(-1-fa)?.[1]):num(x.valore),mio=vale(p);
 if(mio===null||ai.some(x=>vale(x)===null))return null;
 const altre=ai.filter(x=>x!==p),davanti=altre.filter(x=>vale(x)>mio+.004).sort((a,b)=>vale(a)-vale(b)),dietro=altre.filter(x=>vale(x)<mio-.004).sort((a,b)=>vale(b)-vale(a));
 return {n:davanti.length+1,su:ai.length,davanti:davanti[0]||null,dietro:dietro[0]||null,pari:altre.length-davanti.length-dietro.length,mio,vale};
}
/** Da quante giornate di borsa di fila è a quel posto, contando questa. */
function daQuanto(p,ai,n){let k=1;while(k<60&&posto(p,ai,k)?.n===n)k++;return k}

/** La frase: «Claude è 3ª fra le quattro: ha 138,27 € meno di Grok. Alla chiusura prima era 2ª.» */
export function frase(p,l,players){
 const ai=players.filter(x=>x.tipo==='ai'),ora=posto(p,ai);if(!ora||p._via)return 'Si parte tutte alla pari.';
 const prima=posto(p,ai,1),soldi=v=>money(Math.abs(v),l.valuta),pezzi=[];
 if(ora.pari===ai.length-1)pezzi.push('è alla pari con tutte');
 else if(ora.n===1)pezzi.push('è prima'+(ora.pari?' a pari merito':'')+(ora.dietro?': ha '+soldi(ora.mio-ora.vale(ora.dietro))+' più di '+ora.dietro._label:''));
 else pezzi.push('è '+(ora.n===ai.length&&!ora.pari?'ultima':ora.n+'ª')+' fra le '+(['','una','due','tre','quattro','cinque','sei'][ai.length]||ai.length)+': ha '+soldi(ora.vale(ora.davanti)-ora.mio)+' meno di '+ora.davanti._label);
 let poi='';
 if(prima&&prima.n!==ora.n)poi=prima.n>ora.n?' Ha guadagnato '+(prima.n-ora.n===1?'un posto':prima.n-ora.n+' posti')+' dalla chiusura prima.':' Ha perso '+(ora.n-prima.n===1?'un posto':ora.n-prima.n+' posti')+' dalla chiusura prima.';
 else if(prima){const k=daQuanto(p,ai,ora.n);if(k>=3)poi=' È lì da '+k+' giornate.'}
 return pezzi[0]+'.'+poi;
}

/** In «Oggi», nel riquadro in testa: com'è messa l'AI scelta. null se papà non ha scelto. */
export function rigaTifo(l,players){
 const p=players.find(eSua);if(!p)return null;
 const r=link(accountHref(p),'tifo-riga',segno(),h('span',null,h('b',null,'La tua '+p._label),' '+frase(p,l,players)));r.style.setProperty('--c',p._line);return r;
}
/** In classifica, accanto al nome dell'AI scelta. */
export function coccarda(p){if(!eSua(p))return null;const s=h('span','tifo-coccarda',segno());s.title='La tua AI';return s}

/** Nella scheda di un'AI: «Fai il tifo per Gemini», poi «È la tua AI ✓». */
export function tastoTifo(p){
 if(p.tipo!=='ai')return null;
 const testo=h('span'),b=button(null,'tifo-tasto',()=>{
  const suo=!eSua(p),prima=tifo();scegli(suo?p.id:'');scrivi();
  document.dispatchEvent(new CustomEvent('arena:avviso',{detail:suo?(prima?'Adesso fai il tifo per ':'Fai il tifo per ')+p._label+': in «Oggi» trovi com’è messa.':'Non fai più il tifo per '+p._label+'.'}));
 }),scrivi=()=>{const suo=eSua(p);testo.textContent=suo?'È la tua AI ✓':'Fai il tifo per '+p._label;b.classList.toggle('is-active',suo);b.setAttribute('aria-pressed',String(suo))};
 b.style.setProperty('--c',p._line);b.append(segno(),testo);scrivi();return b;
}
