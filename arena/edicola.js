// L'edicola: dove si vede che è uscito «La Voce dell'Arena» (la riga in «Mesi» e, nei tre giorni dopo l'uscita, la fascia in «Oggi») e la pagina #giornale.
// Qui c'è solo l'ultimo numero uscito, che sta in arena.json («giornale»); il foglio, i disegni e i numeri vecchi si scaricano quando si apre la pagina.
import {str,date} from './dati.js';
import {h,link,pageTitle,svg} from './ui.js';
import {oggiRoma} from './appuntamenti.js';

const GIORNI=3,FOGLIO='M4 4h13v16H6a2 2 0 0 1-2-2ZM17 9h3v9a2 2 0 0 1-2 2M7.5 8h6M7.5 12h6M7.5 16h4';
const ultimo=data=>{const g=data?.giornale;return g&&/^\d{4}-\d{2}$/.test(g.mese)&&str(g.titolo,'')?g:null};
const riga=(g,prima)=>link('#giornale/'+g.mese,'gz-porta',svg('prev-icon','0 0 24 24',FOGLIO),h('span',null,h('b',null,prima),h('span','gz-porta-titolo',' '+g.titolo.replace(/Sfida (\d+k)/g,'Sfida\u00a0$1'))),h('span','row-chevron','›'));

/** La riga in «Mesi»: «Dicembre in prima pagina». */
export function giornaleInMesi(data){const g=ultimo(data);return g&&riga(g,date(g.mese,'month').split(' ')[0]+' in prima pagina.')}
/** La fascia in «Oggi», solo il giorno dell'uscita e i tre dopo: conta il giorno di Roma, anche se nel frattempo non arrivano dati nuovi. */
export function giornaleInOggi(data){
 const g=ultimo(data),passati=g&&(Date.parse(oggiRoma()+'T12:00:00Z')-Date.parse(str(g.uscito,'')+'T12:00:00Z'))/864e5;
 return g&&passati>=0&&passati<=GIORNI?riga(g,'È uscito il giornale di '+date(g.mese,'month').split(' ')[0].toLowerCase()+'.'):null;
}
/** La pagina #giornale o #giornale/AAAA-MM. */
export function giornale(view,mese,data,dico){
 const attesa=pageTitle('La Voce dell’Arena',null,'Apro il giornale…'),posto=h('div','gz-pagina',attesa);view.append(posto);
 import('./giornale/giornale.js').then(m=>m.apri(posto,mese,ultimo(data),dico)).then(()=>{if(posto.contains(document.activeElement)||document.activeElement===document.body)posto.querySelector('h1')?.focus({preventScroll:true})})
  .catch(()=>{attesa.querySelector('.page-sub').textContent=ultimo(data)?'Questo numero non si apre. Se sei senza rete riprova fra poco: una volta aperto resta nel telefono.':'Il primo numero esce quando finisce il mese.';posto.append(link('#mesi','back','‹ Torna ai mesi'))});
}
