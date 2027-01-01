// Il foglio di «La Voce dell'Arena»: dal JSON di un numero (arena/giornale.py) alla pagina. Il contenuto è uno solo per il telefono, il PC, la stampa e
// l'immagine da mandare; cambia il foglio di stile (carta.css sempre, colonna.css sul telefono, a4.css sul PC, in stampa e nell'immagine).
import {records,list,str,num,format} from '../dati.js';
import {h} from '../ui.js';
import {grafico} from './grafico.js';
import {disegni,MISURE} from './disegni.js';

// ---- la sillabazione: nelle colonne strette una parola lunga si spezza dove si spezza in italiano, uguale su ogni telefono (quella dei browser non c'è dappertutto)
const VOCALI='aeiouàèéìíòóùú',ATTACCHI=/^(?:s?(?:[bcdfgptv][lr]|ch|gh)|s[bcdfglmnpqrtv]|gn|gl|sc|sch|ps|[bcdfghjklmnpqrstvwxz])$/i,MORBIDO='\u00ad';
/** Quello che non si divide mai fra una riga e l'altra: «Sfida 30k», «mercoledì 30», «il 17». */
const uniti=t=>String(t).replace(/(Sfida) (\d+k)/g,'$1\u00a0$2').replace(/([a-z]dì|[Ss]abato|[Dd]omenica) (\d{1,2}|primo)(?!\d)/g,'$1\u00a0$2').replace(/(^|[\s«(])([Ii]l|[Dd]al|[Aa]l) (\d{1,2})(?!\d|\.\d)/g,'$1$2\u00a0$3');
export function sillabe(testo){
 return uniti(testo).replace(/[A-Za-zÀ-ÿ]{7,}/g,p=>{
  if(/dì$/.test(p))return p;                         // «mercoledì 30» va a capo intero
  let out='',da=0;const v=i=>VOCALI.includes(p[i].toLowerCase());
  for(let i=1;i<p.length;i++){
   if(!v(i-1)||v(i))continue;                       // qui comincia un gruppo di consonanti dopo una vocale
   let j=i;while(j<p.length&&!v(j))j++;if(j>=p.length)break;
   let k=i;while(k<j-1&&!ATTACCHI.test(p.slice(k,j)))k++;      // la sillaba nuova comincia dal pezzo più lungo che può stare all'inizio di una parola
   if(k-da>=2&&k>=3&&p.length-k>=3){out+=p.slice(da,k)+MORBIDO;da=k}
   i=j-1;
  }
  return out+p.slice(da);
 });
}
const testo=(cls,t,tag='p')=>h(tag,cls,sillabe(t));

// ---- i pezzi
/** Una rubrica: filetto, titoletto, contenuto. */
function rubrica(id,nome,...figli){const t=h('h3','gz-nome',...[nome].flat());t.id='gz-'+id;const s=h('section','gz-rubrica gz-'+id,t,...figli);s.setAttribute('aria-labelledby',t.id);return s}
/** Un disegno su canvas, sempre alla definizione della stampa: lo schermo lo rimpicciolisce. */
function vignetta(nome,opzioni={}){
 const [larghezza,altezza]=MISURE[nome],c=h('canvas','gz-disegno is-'+nome),k=nome==='testata'?3:2.5;c.width=larghezza*k;c.height=altezza*k;c.setAttribute('aria-hidden','true');
 c.disegna=()=>{const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.scale(k,k);try{disegni[nome](g,{larghezza,altezza,...opzioni})}catch{c.hidden=true}};
 return c;
}
const interi=(v,segno=false)=>{const spiccioli=v&&Math.abs(v)<1?2:0;return format(spiccioli?v:Math.round(v),spiccioli,segno,spiccioli)};
/** Una cifra che può avere la sottolineatura d'oro. */
const cifra=(t,cls='gz-cifra')=>h('span',cls,t);
const stella=()=>{const s=h('span','gz-stella');s.append(Object.assign(document.createElement('template'),{innerHTML:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 1.6 2.6 5.5 6 .8-4.4 4.2 1.1 6L10 15.2l-5.3 2.9 1.1-6L1.4 7.9l6-.8Z"/></svg>'}).content);return s};

function classifica(n){
 const box=rubrica('classifica','La classifica',h('p','gz-nota','In euro. La stella è dell’AI che nel mese ha guadagnato di più.')),fila=h('div','gz-tabelle');
 for(const s of records(n.classifica.sfide)){
  if(!records(s.conti).length){fila.append(h('div','gz-parte',h('h4','gz-sfida',s.nome),testo('gz-testo',str(s.nota,''))));continue}
  const t=h('table','gz-tabella'),c=t.createCaption(),r=t.createTHead().insertRow(),b=t.createTBody();c.textContent=s.nome;
  for(const x of ['Conto','Sul conto','Nel mese']){const th=h('th',null,x);th.scope='col';r.append(th)}
  for(const x of s.conti){const vince=list(s.vince).includes(x.id),fuori=x.tipo!=='ai',th=h('th',null,vince?[stella(),x.nome]:x.nome),riga=b.insertRow();th.scope='row';if(vince)riga.className='is-vince';if(fuori)riga.className='is-fuori';
   if(vince)th.append(h('span','gz-lettori',', ha vinto il mese'));riga.append(th,h('td',null,interi(x.valore)),h('td',null,cifra(interi(x.mese,true),'gz-mese')))}
  fila.append(t);
 }
 box.append(fila);return box;
}
/** «Il colpo» e «La cantonata». */
function colpo(id,nome,x){
 return rubrica(id,[h('span',null,nome),' ',cifra(x.segno)],vignetta(id),h('p','gz-fatto',x.titolo),testo('gz-testo',x.testo),x.citazione?h('blockquote','gz-parole',testo(null,'«'+x.citazione+'»'),h('footer',null,x.firma)):null);
}
function pagella(n){
 const p=n.pagella,t=h('table','gz-pagella-tavola'),r=t.createTHead().insertRow(),b=t.createTBody(),alto=Math.max(...p.voti.map(v=>v.voto));t.setAttribute('aria-label','I voti del mese');
 const CORTI={indice:'Contro l’indice',previsioni:'Previ\u00adsioni',promesse:'Pro\u00admesse',costi:'Costi',regole:'Regole'};
 for(const x of ['AI',...p.materie.map(m=>CORTI[m.id]||m.nome),'Voto']){const th=h('th',null,x);th.scope='col';r.append(th)}
 for(const v of p.voti){
  const riga=b.insertRow(),th=h('th',null,v.nome),sotto=b.insertRow(),g=sotto.insertCell();th.scope='row';riga.className='gz-voti'+(v.voto===alto?' is-alto':'');riga.append(th);
  for(const m of p.materie){const x=num(v.materie[m.id]),td=h('td',null,x===null?Object.assign(h('abbr',null,'s.v.'),{title:'senza voto'}):format(x,1));td.dataset.materia=m.nome;riga.append(td)}
  riga.append(h('td','gz-voto',cifra(v.scritto)));sotto.className='gz-giudizio';g.colSpan=p.materie.length+2;g.append(testo(null,v.giudizio,'span'));
 }
 return rubrica('pagella','La pagella',p.nota?h('p','gz-periodo',p.nota):null,t);
}
const detto=n=>rubrica('detto','Detto da loro',records(n.detto.frasi).map(f=>h('blockquote','gz-parole',testo(null,'«'+f.testo+'»'),h('footer',null,f.nome+', '+f.quando))));
const scimmia=n=>rubrica('scimmia','L’angolo della Scimmia',vignetta('scimmia'),testo('gz-testo',n.scimmia.testo));
function tempo(n){
 const t=n.tempo,d=h('dl','gz-cieli');for(const v of t.voci)d.append(h('div',null,h('dt',null,v.nome),h('dd',null,h('span',null,v.cielo),' ',h('b',null,v.segno))));
 return rubrica('tempo','Il tempo in borsa',vignetta('tempo',{cielo:t.cielo}),d,t.nota?h('p','gz-periodo',t.nota):null);
}
const aspetta=n=>rubrica('aspetta','Che cosa ci aspetta',h('dl','gz-date',n.aspetta.voci.map(v=>h('div',null,h('dt',null,v.giorno,v.ora?h('small',null,' '+v.ora):null),h('dd',null,sillabe(v.cosa))))));
const parola=n=>rubrica('parola','La parola del mese',h('p','gz-fatto',n.parola.parola),vignetta('parola'),testo('gz-testo',n.parola.testo));

/** Il titolo nelle due righe che ha sul foglio A4: lunghe quasi uguali, meglio se la prima finisce con un punto o una virgola, mai con un articolo o una preposizione. */
const APPESE=/^(?:Ma|[a-zàèéìòù]{1,2}|(?:n|d|a|da|su)?ell[aeo]|[ds]?all[aeo]|sull[aeo]|nel|del|dei|dal|dai|sul|con|per|fra|tra|che|una|uno|gli|più|non)$/;
export function inDue(t){
 const p=uniti(t).split(' ');let m=null;
 for(let i=1;i<p.length;i++){const a=p.slice(0,i).join(' '),b=p.slice(i).join(' '),l=Math.max(a.length,b.length)+(APPESE.test(p[i-1])?40:0)-(/[.?!]$/.test(a)?8:/[,:]$/.test(a)?2:0);if(!m||l<=m.l)m={l,due:[a,b]}}
 return m&&t.length>24?m.due:[uniti(t)];
}
/** Il foglio intero. Le rubriche che in quel mese non ci sono non lasciano buchi: chi resta sola nella sua riga si allarga. */
export function foglio(n){
 const nome=h('h1','gz-testata',vignetta('testata'),h('span','gz-lettori','La Voce dell’Arena, '+n.nome.toLowerCase()+' '+n.anno)),meta=inDue(n.titolo),grande=h('h2','gz-titolo',meta.flatMap((t,i)=>[i?' ':'',h('span','gz-meta',t)]));nome.tabIndex=-1;grande.style.setProperty('--riga',Math.max(24,...meta.map(t=>t.length)));
 const uno=(x,fai)=>x?fai(n):null,riga=(cls,...x)=>{const c=x.filter(Boolean);return c.length?h('div','gz-fila '+cls+(c.length===1?' is-sola':''),c):null};
 const articolo=n.articolo?h('div','gz-articolo',list(n.articolo.capoversi).map(t=>testo(null,t))):null,figura=n.grafico?grafico(n.grafico):null;
 const lato=[uno(n.tempo,tempo),uno(n.detto,detto),uno(n.aspetta,aspetta),uno(n.parola,parola)].filter(Boolean);
 const f=h('article','gz-foglio'+(lato.length?'':' senza-lato'),
  h('header','gz-testa',nome,h('p','gz-riga',h('span',null,'Numero '+n.numero),h('span','gz-motto','Quattro intelligenze artificiali giocano in borsa con soldi finti e prezzi veri'),h('span',null,n.nome+' '+n.anno))),
  h('div','gz-corpo',
   h('div','gz-centro',
    h('div','gz-apertura',h('p','gz-occhiello',n.occhiello),grande,h('p','gz-sommario',n.sommario)),
    riga('gz-notizia',articolo,figura),
    uno(n.classifica,classifica),
    riga('gz-colpi',n.colpo?colpo('colpo','Il colpo',n.colpo):null,n.cantonata?colpo('cantonata','La cantonata',n.cantonata):null),
    riga('gz-voti-e-caso',uno(n.pagella,pagella),uno(n.scimmia,scimmia))),
   lato.length?h('div','gz-lato sono-'+lato.length+(n.tempo?'':' senza-tempo'),lato):null),
  h('footer','gz-piede',n.pagella?h('p',null,h('b',null,'Come si danno i voti. '),n.pagella.regola):null,h('p',null,n.avviso)));
 f.lang='it';f.setAttribute('aria-label','La Voce dell’Arena, numero '+n.numero);
 return f;
}
/** I disegni si fanno quando il carattere della testata è pronto; se tarda, si rifanno appena arriva. */
export async function disegnaTutto(f){
 const tele=[...f.querySelectorAll('canvas.gz-disegno')],vai=()=>tele.forEach(c=>c.disegna?.());vai();
 try{await document.fonts.load('700 60px Lora')}catch{}
 vai();
}
