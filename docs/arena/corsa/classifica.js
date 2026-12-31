// La classifica piccola che si riordina mentre si corre. In mezzo c'è la casella dell'acqua: chi viene prima è a galla, chi viene dopo è sott'acqua,
// così si capisce anche senza guardare i colori o la scena. È una striscia di caselle, da sinistra a destra (--x e --y dicono al foglio di stile dove va
// ognuna). La usano la pagina della corsa e la TV.
import {h,svg} from '../ui.js';
import {classificaAl,coronaAl} from './dati_corsa.js';
import {valoreDi,valoreAcqua} from './proiettore.js';

export const ONDA='M2 9.5c2.2-2.6 4.4-2.6 6.6 0s4.5 2.6 6.7 0 4.4-2.6 6.7 0M2 15.5c2.2-2.6 4.4-2.6 6.6 0s4.5 2.6 6.7 0 4.4-2.6 6.7 0';

/** cifre: quante dopo la virgola (una sola se i guadagni passano il 10%, che le caselle sono strette). firma: chi ha disegnato la scena; va in
    piccolo nell'ultima casella, che è sempre libera. caselle: quante per riga. */
export function creaClassifica(corsa,{cifre=2,firma='',caselle=4}={}){
 const lista=h('ol','corsa-classifica'),righe=new Map(),fatte=new Map(),posti=new Map();if(corsa.conti.some(c=>c.valori.some(v=>Math.abs(v)>=9.995)))cifre=Math.min(1,cifre);
 lista.setAttribute('aria-hidden','true');
 const riga=(cls,testa,nome,colore)=>{const r=h('li','corsa-riga '+cls,testa,h('span','corsa-chi',nome),h('b','num'));if(colore)r.style.setProperty('--c',colore);lista.append(r);return r};
 for(const c of corsa.conti)righe.set(c,riga(c.tipo==='ai'?'':'is-ref',[h('span','corsa-posto'),h('i','corsa-punto')],c.nome,c.colore));
 const pelo=riga('is-acqua',svg('prev-icon','0 0 24 24',ONDA),corsa.livello==='indice'?'Indice':'Inizio'),ultima=firma?h('li','corsa-riga is-firma',firma):null;if(ultima)lista.append(ultima);
 let giorno=-1,fila=[];
 const metti=(e,x,y)=>{e.style.setProperty('--x',String(x));e.style.setProperty('--y',String(y))};
 /** Mette ogni casella al suo posto. Chi sale passa davanti a chi scende: così i nomi non si leggono mai uno sopra l'altro. */
 function sistema(){
  const quante=Math.ceil(((fila.length||corsa.conti.length+1)+(ultima?1:0))/caselle);lista.style.setProperty('--righe',String(quante));lista.style.setProperty('--caselle',String(caselle));
  fila.forEach((e,k)=>{const era=posti.get(e);if(era!==k){posti.set(e,k);e.style.zIndex=k<era?'2':'1'}metti(e,k%caselle,Math.floor(k/caselle))});if(ultima)metti(ultima,caselle-1,quante-1);
 }
 function mostra(i){
  if(i===giorno)return;giorno=i;
  const ordine=classificaAl(corsa,i),corona=coronaAl(corsa,i),gara=ordine.filter(r=>!r.c.fuori),fuori=ordine.filter(r=>r.c.fuori),su=gara.filter(r=>r.g>=0),giu=gara.filter(r=>r.g<0);
  for(const r of ordine){
   const e=righe.get(r.c),v=valoreDi(corsa,r.c,i,cifre);e.querySelector('.corsa-posto').textContent=r.posto??'–';e.classList.toggle('is-prima',r.c===corona);e.classList.toggle('is-sotto',r.g<0);
   if(fatte.get(r.c)!==v){fatte.set(r.c,v);e.querySelector('.num').textContent=v}
  }
  for(const [c,e] of righe)e.hidden=c.euro[i]===null;
  pelo.querySelector('.num').textContent=valoreAcqua(corsa,i,cifre);fila=[...su,null,...giu,...fuori].map(r=>r?righe.get(r.c):pelo);sistema();
 }
 sistema();
 return {nodo:lista,mostra,
  /** I giorni passano così in fretta che le caselle non fanno in tempo a scivolare: allora si scambiano di colpo. */
  svelta(si){lista.classList.toggle('is-svelta',si)},
  /** Quante caselle per riga: quattro, o tre dove accanto al nome ci sono gli euro, che sono più lunghi. */
  larghe(n){if(n!==caselle){caselle=n;sistema()}}};
}
/** La stessa classifica a parole, per chi usa il lettore di schermo. */
export function classificaDetta(corsa,i){
 const o=classificaAl(corsa,i),pezzo=r=>(r.posto?r.posto+'ª ':'fuori gara ')+r.c.nome+' '+valoreDi(corsa,r.c,i,2)+(r.g>.005?', sopra l’acqua':r.g<-.005?', sott’acqua':', a pelo d’acqua');
 return (corsa.livello==='indice'?'Indice ':'Soldi dell’inizio ')+valoreAcqua(corsa,i,2)+'. '+o.map(pezzo).join('; ')+'.';
}
