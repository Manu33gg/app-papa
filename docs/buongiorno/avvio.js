import {oraRoma,giorniSpeciali,salutoDi} from './locale.js';
import {orariSalvati,salvaPromemoria} from './extra.js';
const sentKey='buongiorno-inviate',attemptKey='buongiorno-rapide';
function read(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
function record(k,id){
 const values=read(k);delete values[id];values[id]=true;
 try{localStorage.setItem(k,JSON.stringify(Object.fromEntries(Object.entries(values).slice(-20))));return true}catch{return false}
}
export const sent=id=>read(sentKey)[id]===true;
export const markSent=id=>record(sentKey,id);
// Nei giorni di festa il saluto grande diventa l'augurio (si spegne nelle impostazioni). Dove manca il momento resta il saluto di sempre.
const AUGURI={'01-01':{mattina:'Buon anno!'},'01-06':{mattina:'Buona Befana!'},pasqua:{mattina:'Buona Pasqua!'},pasquetta:{mattina:'Buona Pasquetta!'},
 '08-15':{mattina:'Buon Ferragosto!'},'12-24':{mattina:'Buona Vigilia!',sera:'Buon Natale!'},'12-25':{mattina:'Buon Natale!'},'12-31':{sera:'Buon anno!'}};
export const augurioFesta=(iso,momento)=>iso?giorniSpeciali(iso).map(k=>AUGURI[k]?.[momento]).find(Boolean)||'':'';
/** Il saluto grande della cartolina. parole: la frase che c'è sotto; di sera, se saluta anche lei, il titolo dice la stessa cosa. */
export function salutoCarta(d,prefs,parole=''){
 const festa=prefs.auguri!==false&&augurioFesta(d.data,d.momento);if(festa)return festa;
 if(d.momento!=='sera')return d.saluto;
 if(['Buonasera','Buonanotte'].includes(prefs.salutoSera))return prefs.salutoSera;
 const suo=salutoDi(parole);if(suo)return suo;
 // passata la mezzanotte la cartolina della sera resta «Buonanotte» (l'ora ricomincia da zero)
 const {iso,ora,minuti}=oraRoma();return d.data===iso&&ora*60+minuti<1290?'Buonasera':'Buonanotte';
}
export function rapidoOra(d,prefs,inApp){
 if(!inApp||!prefs.rapido)return false;
 const now=oraRoma(),id=d.data+'-'+d.momento;
 if(d.data!==now.iso||sent(id)||read(attemptKey)[id])return false;
 const reminder=read('buongiorno-promemoria'),hhmm=reminder[d.momento];
 if(!reminder.attivo||!/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm))return false;
 const [h,m]=hhmm.split(':').map(Number),delta=now.ora*60+now.minuti-(h*60+m);
 return delta>=0&&delta<=45&&record(attemptKey,id);
}
export function welcome(prefs,inApp,onDone){
 try{if(localStorage.getItem('buongiorno-benvenuto')!==null)return false}catch{}
 const sheet=document.querySelector('#welcome'),main=document.querySelector('#main'),f=document.querySelector('#welcomeForm');
 f.firma.value=prefs.firma;f.tema.value=prefs.tema;
 const withClock=inApp&&typeof Android.setReminders==='function';
 if(withClock){document.querySelector('#welcomeReminders').hidden=false;const r=orariSalvati();f.attivo.checked=r.attivo;f.mattina.value=r.mattina;f.sera.value=r.sera}
 main.hidden=true;sheet.hidden=false;
 function finish(use){
  if(use&&withClock)salvaPromemoria({attivo:f.attivo.checked,mattina:f.mattina.value||'08:00',sera:f.sera.value||'20:30'});
  try{localStorage.setItem('buongiorno-benvenuto','1')}catch{}
  sheet.hidden=true;main.hidden=false;
  onDone(use?{firma:f.firma.value.trim(),tema:f.tema.value}:null);
 }
 f.onsubmit=e=>{e.preventDefault();finish(true)};document.querySelector('#skipWelcome').onclick=()=>finish(false);return true;
}