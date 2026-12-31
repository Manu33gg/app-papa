// «Promesse»: a che punto ogni AI ha detto che uscirebbe da un titolo, e se poi lo fa. I conti li fa il programma della gara (arena/promesse.py).
// «Che cosa è cambiato»: il diario delle modifiche alla domanda e al programma, nella pagina «Regole» (config/diario_modifiche.json).
import {records,num,str,format,date,nice} from './dati.js';
import {h,button,panel,tag,shortSymbol,signOf} from './ui.js';

/** «l’8%», «il 15%», «l’11%»: con l'articolo giusto. */
const il=x=>{const n=num(x),t=format(n,1);return (/^8/.test(t)||Math.floor(n)===1||Math.floor(n)===11?'l’':'il ')+t+'%'};
const pc=v=>{const n=num(v)??0;return (n>0?'+':'')+format(n,1,false,1)+'%'};
/** «Esce se perde l’8% o guadagna il 15%»: la regola di un titolo, in parole. */
export function regola(r){
 const p=num(r?.perde),g=num(r?.guadagna);if(p===null&&g===null)return '';
 return 'Esce se '+[p===null?'':'perde '+il(p),g===null?'':'guadagna '+il(g)].filter(Boolean).join(' o ');
}
/** I «tieni» che dicono qualcosa: perché l'AI non vende, o la regola nuova che si è data. «Tiene Leonardo: «…» Esce se perde il 5%.» */
export const tenuti=x=>records(x).filter(s=>str(s.motivo,'')||s.esco_se);
export const tiene=(s,nome)=>'Tiene '+nome+(str(s.motivo,'')?': «'+s.motivo+'»':'.')+(s.esco_se?' '+(regola(s.esco_se)||'Senza regola di uscita')+'.':'');
/** Dove si trova il titolo fra le due uscite: a sinistra quella in perdita, a destra quella in guadagno. */
function strada(x){
 const p=num(x.perde),g=num(x.guadagna),v=num(x.adesso_pct)??0,sx=p??g,dx=g??p,dove=Math.max(0,Math.min(100,(v+sx)/(sx+dx)*100));
 const e=h('div','pr-road'+(p===null?' no-loss':'')+(g===null?' no-gain':''),h('span','pr-zero'),h('span','pr-now '+signOf(v)));e.setAttribute('aria-hidden','true');
 e.style.setProperty('--zero',(sx/(sx+dx)*100).toFixed(1)+'%');e.style.setProperty('--now',dove.toFixed(1)+'%');
 return h('div','pr-track',h('span','pr-end num',p===null?'':'−'+format(p,1)+'%'),e,h('span','pr-end num',g===null?'':'+'+format(g,1)+'%'));
}
const ESITI={seguita:['Seguita','is-good'],no:['Non seguita','is-bad'],aspetta:['In attesa','is-wait'],rientrata:['Rientrata da sola','']};

/** Il riquadro nella scheda di un conto. Compare solo da quando quell'AI si è data almeno una regola. */
export function promesse(p,data){
 const d=p.promesse;if(!d||typeof d!=='object')return null;
 const box=panel('Promesse','A che punto ha detto che uscirebbe da ogni titolo. Il programma controlla e glielo ricorda, ma non vende mai da solo.'),titoli=records(d.titoli),con=titoli.filter(x=>regola(x)),senza=titoli.filter(x=>!regola(x));
 box.classList.add('pr-panel');
 const n=k=>num(d[k])||0,conta=(v,t,cls='')=>h('span','pr-count '+cls,h('b','num',format(v,0)),' ',t);
 if(n('scattate'))box.append(h('p','pr-counts',conta(n('scattate'),n('scattate')===1?'volta è scattata':'volte è scattata'),conta(n('seguite'),n('seguite')===1?'seguita':'seguite','is-pos'),
  conta(n('non_seguite'),n('non_seguite')===1?'non seguita':'non seguite','is-neg'),n('rientrate')?conta(n('rientrate'),n('rientrate')===1?'rientrata da sola':'rientrate da sole'):null,n('in_attesa')?conta(n('in_attesa'),'in attesa'):null));
 else box.append(h('p','note','Nessuna regola è ancora scattata.'));
 if(con.length)box.append(h('h3',null,'Le regole di oggi'),h('div','position-list',con.map(x=>{
  const v=num(x.adesso_pct),fuori=v!==null&&(num(x.perde)!==null&&v<=-num(x.perde)||num(x.guadagna)!==null&&v>=num(x.guadagna));
  return h('div','pos-card',h('div','pos-top',h('span','order-name',h('strong',null,nice(x.simbolo,data,x.nome)),h('span','muted',shortSymbol(x.simbolo))),fuori?tag('Scattata','is-warn'):null),
   h('p','pr-rule',regola(x)+'. Adesso: ',h('b','num chg '+signOf(v),pc(v)),'.'),strada(x))})));
 if(senza.length)box.append(h('p','note',(senza.length===1?'Un titolo senza regola: ':format(senza.length,0)+' titoli senza regola: ')+senza.map(x=>nice(x.simbolo,data,x.nome)).join(', ')+'.'));
 const storia=records(d.storia);
 if(storia.length){
  const riga=x=>{const [t,cls]=ESITI[x.esito]||ESITI.aspetta;
   return h('li','pr-event',h('div','pr-event-top',h('b',null,nice(x.simbolo,data,x.simbolo)),tag(t,cls)),
    h('p','pr-event-text',date(x.data,'long')+': '+(x.per==='perde'?'perdeva ':'guadagnava ')+il(Math.abs(num(x.pct)||0))+', aveva detto «esco se '+x.per+' '+il(x.soglia)+'».'+(x.parte?' Ne ha venduta solo una parte.':'')+(x.esito==='rientrata'?' Il prezzo è tornato indietro prima che potesse vendere.':x.esito==='aspetta'?' Si saprà alla prossima occasione di vendere.':'')+(x.poi?' L’ha venduto dopo, '+date(x.poi,'long').toLowerCase()+'.':'')),
    str(x.perche,'')?h('p','pr-event-why','«'+x.perche+'»'):x.esito==='no'&&!x.parte?h('p','pr-event-text','Non ha scritto perché.'):null)};
  const ul=h('ul','pr-story',storia.slice(0,4).map(riga));box.append(h('h3',null,'Quando sono scattate'),ul);
  if(storia.length>4){const altre=button('Mostra tutte','show-more-btn',()=>{ul.replaceChildren(...storia.map(riga));altre.remove()});box.append(altre)}
 }
 return box;
}

const TIPI={regole:['Regole','is-warn'],domanda:['Domanda','is-wait'],programma:['Programma',''],modelli:['Modelli',''],correzione:['Correzione','is-bad']};
/** Il riquadro della pagina «Regole»: che cosa è cambiato, giorno per giorno, dal più recente. */
export function cambiamenti(data){
 const voci=records(data.modifiche).filter(x=>str(x.testo,''));if(!voci.length)return null;
 const giorni=[...new Set(voci.map(x=>x.data))].sort().reverse(),box=panel('Che cosa è cambiato','Ogni cambio alla domanda che facciamo alle AI e al programma, con la data, errori corretti compresi. Un cambio vale per tutte dallo stesso giro.');
 const oggi=str(data.aggiornato,'').slice(0,10),giorno=g=>h('li','pr-day',h('h3',null,(oggi&&g>oggi?'Dal ':'')+date(g,'day')),h('ul','pr-changes',voci.filter(x=>x.data===g).map(x=>{const [t,cls]=TIPI[x.tipo]||[str(x.tipo,'Programma'),''];return h('li','pr-change',tag(t,cls),h('p',null,x.testo))})));
 const ol=h('ol','pr-days',giorni.slice(0,2).map(giorno));box.append(ol);
 if(giorni.length>2){const tutto=button('Mostra tutto, dal '+date(giorni.at(-1),'day'),'show-more-btn',()=>{ol.replaceChildren(...giorni.map(giorno));tutto.remove()});box.append(tutto)}
 return box;
}
