// I fregi delle feste: un piccolo disegno a lamina d'oro fra l'intestazione e la foto. Li hanno disegnati le AI in una gara giudicata senza nomi
// (31 dicembre 2026): la mattina esce quello arrivato primo, la sera quello arrivato secondo. I disegni stanno in fregi/ e si caricano solo quel giorno.
import {giorniSpeciali} from './locale.js';

/** Per ogni festa: chi ha disegnato quello della mattina e chi quello della sera. */
export const FREGI={capodanno:['gpt','claude'],befana:['claude','gpt'],carnevale:['claude','gpt'],valentino:['claude','gpt'],donna:['claude','gemini'],papa:['claude','gpt'],
 pasqua:['gpt','claude'],pasquetta:['claude','gpt'],repubblica:['gpt','claude'],lavoro:['gpt','claude'],mamma:['gpt','claude'],ferragosto:['claude','gpt'],
 natale:['gpt','gemini'],compleanno:['claude','gpt']};
/** I giorni: le chiavi di giorniSpeciali (locale.js). Il 25 aprile e il 2 giugno hanno lo stesso nastro; l'8 dicembre si comincia con il Natale. */
const GIORNI={'01-01':'capodanno','01-06':'befana','giovedi-grasso':'carnevale',carnevale:'carnevale','02-14':'valentino','03-08':'donna','03-19':'papa',pasqua:'pasqua',pasquetta:'pasquetta',
 '04-25':'repubblica','05-01':'lavoro',mamma:'mamma','06-02':'repubblica','08-15':'ferragosto','12-08':'natale','12-24':'natale','12-25':'natale','12-26':'natale','12-31':'capodanno'};
const NOMI={claude:'Claude',gpt:'GPT',gemini:'Gemini'};

/** La festa di quel giorno che ha un fregio («befana», «natale»…), oppure ''. */
export const festaDelGiorno=iso=>giorniSpeciali(iso).map(k=>GIORNI[k]).find(Boolean)||'';
/** {festa, chi, nome} del fregio di quella cartolina, oppure null. occasione: l'augurio scelto per una persona («Buon compleanno»). */
export function fregioDi(d,occasione=''){
 if(!d?.data||d.fuochi)return null;                                          // la sera di San Silvestro ci sono già i fuochi
 const festa=/compleanno/i.test(occasione)?'compleanno':festaDelGiorno(d.data);
 if(!festa)return null;
 const chi=FREGI[festa][d.momento==='sera'?1:0];return {festa,chi,nome:NOMI[chi]};
}
/** Il disegno pronto: una funzione che lo fa sulla tela con l'origine al centro (820×230 punti). null se oggi non c'è festa o il file non arriva. */
export async function caricaFregio(d,occasione=''){
 const f=fregioDi(d,occasione);if(!f)return null;
 try{
  const {fregi}=await import('./fregi/'+f.chi+'.js'),disegno=fregi[f.festa],notte=d.momento==='sera';if(!disegno)return null;
  return Object.assign(g=>{g.save();disegno(g,{notte});g.restore()},f);
 }catch{return null}                                                         // senza fregio la cartolina è quella di sempre
}
