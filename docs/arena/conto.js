// «Il tuo conto»: 30.000 € finti per papà, con gli stessi titoli, gli stessi prezzi ufficiali, le stesse regole e gli stessi costi delle AI nella Sfida 30k.
// Si vede chi va meglio dal giorno in cui ha cominciato. È fuori gara: non tocca classifica e registro, e resta tutto nel telefono.
// Questo file, il suo foglio di stile e i listini si caricano solo quando si apre la pagina. I conti: conto-motore.js; la memoria: conto-memoria.js.
import {records,num,str,date,format,money,pct,roster,articolo} from './dati.js';
import {h,link,button,svg,icona,titolo,details,detailsPigro,change,signOf,shortSymbol} from './ui.js';
import {renderChart} from './grafico.js';
import {source,localURL} from './sorgente.js';
import {leggi as leggiTu,salva as salvaTu} from './tu.js';
import * as M from './conto-motore.js';
import {leggi,salva,segnaBreve,oraVera,mesiCheServono,leggiListini,componi,rileggiFile} from './conto-memoria.js';

/** Il foglio di stile: la pagina si disegna quando c'è. */
export const pronto=new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('./conto.css',import.meta.url).href;l.onload=l.onerror=ok;document.head.append(l)});

const CASA='#tuo-conto',TU='#f5b942',inApk=!!(window.Android&&typeof Android.shareImage==='function');
const MANDA='M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6',PERSONA='M8 7.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 21a7.5 7.5 0 0 1 15 0',COPIA='M8 8h12v12H8ZM4 16V4h12';
// Gli scaffali del listino (la chiave la scrive arena/classi.py), nell'ordine in cui si vedono.
const GRUPPI=[['azioni','Azioni italiane','Una società sola: può salire o scendere tanto.'],['mondo','Borse del mondo','Tante azioni insieme, in un fondo solo.'],['settori','Settori','Un tipo solo di aziende: chip, banche, difesa…'],
 ['obbligazioni','Obbligazioni e fondo monetario','Prestiti a Stati e aziende: di solito si muovono poco.'],['oro','Oro e materie prime','Oro, argento, rame, petrolio.'],['estere','Azioni straniere','Società di altri Paesi, scambiate anche a Milano.']];
// Parole con cui papà potrebbe cercare un titolo che nel listino si chiama in un altro modo.
const ANCHE={STLAM:'fiat peugeot jeep alfa',TIT:'tim telecom',STMMI:'st chip',PST:'poste',BMPS:'mps siena',LDO:'finmeccanica',LTMC:'lotto',VWCE:'indice mondo globale',SWDA:'mondo',CSSPX:'america stati uniti sp500',CSNDX:'america apple microsoft google nvidia',
 EIMI:'cina india brasile',MEUD:'europa',ETFMIB:'italia piazza affari',XDAX:'germania francoforte',SJPA:'giappone tokyo',SGLD:'gold lingotti',PHAG:'silver',CRUD:'greggio benzina',XEON:'conto deposito parcheggio',BTP10:'stato italia',IBTM:'america treasury',SMH:'nvidia',XAIX:'ai',DFNS:'armi',ISPY:'hacker cyber',XDWH:'medicine'};

// ---- quello che serve a disegnare, rimesso a posto ogni volta che si apre una pagina
let data,ctx,lega,players,s,m,c,vivo,vista;       // s: la memoria · m: il mercato · c: il conto fissato · vivo: com'è a borsa aperta · vista: quello che si mostra
let mercato=null,diChe='',provata='',carico=null,guasto=false,persi='';
let cerca='',scritto='',scrittoPer='',fraseVista='',copiaPronta=null,passi=[],disegnata='',chiede=false;
const ora=()=>oraVera(data.aggiornato);
/** Che giorno è e quando partirebbe un ordine dato adesso: se cambia mentre la pagina è aperta, «domani» e «alle 9:00» vanno riscritti. */
const momento=()=>M.giornoRoma(ora().t)+(m?M.quandoParte(ora().t,m.borsa).t:'');
function passaIlTempo(){if(!document.hidden&&disegnata&&!chiede&&momento()!==disegnata)ctx.rifai()}
document.addEventListener('visibilitychange',passaIlTempo);setInterval(passaIlTempo,30000);

async function carica(mesi,chiave){
 const servono=mesiCheServono(mesi,leggi().conto),file=await leggiListini(servono,[...new Set([source.href,localURL.href])]),nuovo=M.mercato(file);
 if(nuovo&&!nuovo.manca&&file.at(-1).mese===servono.at(-1)){mercato=nuovo;diChe=chiave;guasto=false}else guasto=true;
}
/** Legge la memoria, chiede i listini se sono cambiati e porta avanti il conto: le sedute finite si fissano, quella di oggi si mostra soltanto. */
function prepara(){
 s=leggi();const mesi=data.listino.mesi,chiave=[data.aggiornato,...mesi].join('|');
 if(chiave!==diChe&&chiave!==provata&&!carico){provata=chiave;carico=carica(mesi,chiave).catch(()=>{guasto=true}).finally(()=>{carico=null;ctx.rifai()})}
 m=mercato;
 if(m&&s.conto){
  const o=ora();let conto=o.certa?M.correggiOre(s.conto,o.scarto,o.t):s.conto,r=M.avanza(conto,m);
  if(r.buco&&mesi[0]>conto.fatto.slice(0,7)){persi='Per i giorni fra '+articolo('il',date(conto.fatto,'short'))+' e '+articolo('il',date(m.prima||m.sedute[0],'short'))+' i prezzi non ci sono più: il conto è ripartito da lì con gli stessi titoli.';r=M.avanza(conto,m,{salta:true})}
  if(r.buco)guasto=true;else if(r.fatte.length||conto!==s.conto||r.conto.fatto!==s.conto.fatto){s.conto=r.conto;salvaOra()}
 }
 if(s.conto&&!M.cominciato(s.conto)&&!s.conto.ordini.length&&!s.conto.movimenti.length)s.conto=null;      // ha annullato il primo ordine: è come non aver cominciato
 c=s.conto;vivo=m&&c?M.adesso(c,m):null;vista=vivo?.conto||c;
}
function salvaOra(){if(salva(s))return true;ctx.dico('Questo '+macchina()+' non riesce a salvare: il conto vale finché l’app resta aperta.');return false}

// ---- parole
const macchina=()=>matchMedia('(pointer: fine)').matches?'computer':'telefono',qui=()=>'questo '+macchina();
const h1=(t,cls)=>{const e=h('h1',cls,t);e.tabIndex=-1;return e};
const tondo=v=>format(v,0)+'\u00a0€',euro=v=>Math.abs(v)<100?money(v,'EUR'):tondo(Math.round(v));      // la cifra e «€» restano sulla stessa riga
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1),bello=t=>String(t).replace(/'/g,'’');
/** Un'azione vera o una quota di un fondo? Lo dice il listino; per un titolo che non c'è più, quello che si era segnato il conto (`x`: posizione, ordine o movimento). */
const azione=(s,x)=>m?.titoli.has(s)?['azioni','estere'].includes(m.titoli.get(s).gruppo):!x?.fondo;
const nome=(s,x)=>bello(m?.titoli.get(s)?.nome||x?.nome||shortSymbol(s)),conNome=(s,x)=>azione(s,x)?nome(s,x):'«'+nome(s,x)+'»';
/** «39 azioni», «1 quota». */
const pezzi=(n,s,x)=>format(n,0)+' '+(azione(s,x)?(n===1?'azione':'azioni'):n===1?'quota':'quote');
const giornoDetto=g=>{const oggi=M.giornoRoma(ora().t);return g===oggi?'oggi':g===M.giornoDopo(oggi)?'domani':date(g,'long').toLowerCase()};
/** «lunedì 4 gennaio all'apertura, alle 9:00»; all'estero si dice che è l'ora di Roma. */
const quando=p=>giornoDetto(p.giorno)+' '+(p.fase==='apertura'?'all’apertura':'alla chiusura')+', alle '+p.ora+(new Date(p.t).getHours()===Number(p.ora.split(':')[0])?'':' di Roma');
const indietro=(dove,testo)=>link(dove,'back','‹ '+testo);
const disegno=d=>svg('prev-icon','0 0 24 24',d),conIcona=(b,d)=>{b.prepend(typeof d==='string'&&d.startsWith('M')?disegno(d):icona(d));return b};
const riquadro=(t,ico,...dentro)=>h('section','panel tc-panel',titolo(t,ico),...dentro);
const listaTesti=(x,cls='tc-lista')=>h('ul',cls,x.map(t=>h('li',null,t)));
const passo=(...x)=>[CASA,...x].join('/');

/** Il valore da mostrare: a borsa aperta quello del momento, altrimenti quello dell'ultima seduta fissata. */
const valoreOra=()=>vivo?vivo.valore:M.centesimi(M.valore(c));
const curvaOra=()=>vista.curva;

// ---- le frasi dei movimenti
function racconta(x){
 const chi=conNome(x.simbolo,x),n=x.q;
 if(x.tipo==='compra')return (n===1?'Comprata ':'Comprate ')+pezzi(n,x.simbolo,x)+' di '+chi+' a '+money(x.prezzo,'EUR')+(n===1?'':' l’una')+(x.tassa?', più la tassa':'')+': '+money(x.soldi,'EUR')+'.'+(x.meno?' Un po’ meno di quello che volevi: i soldi non bastavano per tutto.':'');
 if(x.tipo==='vendi')return [(n===1?'Venduta ':'Vendute ')+pezzi(n,x.simbolo,x)+' di '+chi+': '+money(x.soldi,'EUR')+', ',num(x.guadagno)>=0?'guadagno ':'perdita ',change(x.guadagno,'EUR'),'.'];
 if(x.tipo==='dividendo')return 'Dividendo di '+chi+': '+money(x.soldi,'EUR')+', già tolte le tasse.';
 if(x.tipo==='frazionamento')return x.nuovi>x.vecchi?chi+': ogni '+(x.vecchi===1?'titolo è diventato ':format(x.vecchi,0)+' titoli sono diventati ')+format(x.nuovi,0)+'. Il valore resta lo stesso.':chi+': ogni '+format(x.vecchi,0)+' titoli sono diventati '+format(x.nuovi,0)+'. Il valore resta lo stesso.';
 return 'L’ordine su '+chi+' non è partito: '+(x.azione==='vendi'?'non ne avevi più.':'i soldi non bastavano.');
}
/** Un ordine in attesa, in parole: «Compri Eni per circa 980 €: 39 azioni». `stima`: il movimento che ne verrebbe ai prezzi di adesso, lo stesso della pagina in
 *  cui l'ha confermato; con mille euro non si comprano mai mille euro giusti, e la cifra deve essere una sola. Senza prezzi si dice quello che aveva chiesto. */
function ordineDetto(o,stima){
 const chi=conNome(o.simbolo,o),x=stima&&!stima.no?stima:null,circa=' per circa '+euro(x?x.soldi:o.valore),quanti=x?pezzi(x.q,o.simbolo,o):o.modo==='quantita'?pezzi(o.valore,o.simbolo,o):'';
 if(o.azione==='compra')return 'Compri '+chi+(o.modo==='percentuale'?' con tutti i soldi liberi':x||o.modo==='importo'?circa:'')+(quanti?': '+quanti:'');
 return 'Vendi '+(o.modo==='tutto'?'tutto quello che hai di '+chi:o.modo==='percentuale'?(o.valore===50?'metà di '+chi:articolo('il',format(o.valore,0)+'%')+' di '+chi):o.modo==='quantita'?quanti+' di '+chi:chi+circa);
}

// ---- la pagina del conto
function testata(){
 const v=valoreOra(),pill=h('span','drawer-color-pill');pill.style.background=TU;
 const quanto=h('div','account-money',h('span','account-value num',money(v,'EUR')),M.cominciato(vista)?h('span','account-change',change(v-c.capitale,'EUR'),change((v/c.capitale-1)*100,'%')):null);
 const nota=vivo&&M.cominciato(vista)?'A borsa aperta, con i prezzi delle '+vivo.alle+'. Il valore ufficiale arriva stasera.':M.cominciato(vista)?'Valore di '+date(c.fatto,'long').toLowerCase()+', a borsa chiusa.':'Si parte con il tuo primo acquisto.';
 return h('section','account-head',h('div','drawer-head-info',pill,h('div',null,h('p','eyebrow','Fuori gara · soldi finti'),h1('Il tuo conto','drawer-title'))),quanto,
  h('p','tc-nota',nota,' ',h('span','tc-liberi','Da spendere: ',h('b','num',money(m?M.liberi(vista,m):vista.soldi,'EUR')))));
}
function successo(){
 const g=vivo?.giorno||c.fatto,oggi=vista.movimenti.filter(x=>x.giorno===g);if(!oggi.length)return null;
 return h('section','note tc-successo',h('p','tc-quando',date(g,'long')),listaTesti(oggi.slice(0,4).map(racconta)),oggi.length>4?h('p',null,oggi.length===5?'E un altro: lo trovi nei movimenti, in fondo.':'E altri '+(oggi.length-4)+': li trovi nei movimenti, in fondo.'):null);
}
function inAttesa(){
 if(!vista.ordini.length)return null;
 const o=ora().t,b=m?.borsa,stime=m?M.prova(vista,m).esiti:{},righe=vista.ordini.map(x=>{
  const p=b?M.partenza(x,vista,b):null,siPuo=b&&p.t>o,no=siPuo?button('Annulla','show-more-btn tc-annulla',()=>togli(x.id)):null;no?.setAttribute('aria-label','Annulla: '+ordineDetto(x,stime[x.id]));
  return h('li','tc-attesa',h('div',null,h('p','tc-che',ordineDetto(x,stime[x.id])),h('p','tc-parte',!p?'In attesa.':siPuo?'Parte '+quando(p)+'.':vivo&&p.giorno===vivo.giorno&&p.fase==='apertura'?'Aspetta il primo scambio di oggi.':'È partito '+giornoDetto(p.giorno)+' alle '+p.ora+': il prezzo ufficiale arriva con il prossimo aggiornamento.')),no)});
 const cambia=vista.ordini.some(x=>b&&M.siCambia(x,vista,b,o));
 return riquadro(righe.length===1?'Un ordine in attesa':righe.length+' ordini in attesa','orologio',h('ul','tc-attese',righe),cambia?h('p','hint','Finché non è partito puoi cambiare idea.'):null);
}
function togli(id){
 s=leggi();const nuovo=m&&s.conto?M.annulla(s.conto,id,m,ora().t):null;
 if(!nuovo){ctx.dico('Troppo tardi: l’ordine è già partito.');ctx.rifai();return}
 s.conto=nuovo;if(salvaOra())ctx.dico('Ordine annullato.');ctx.rifai();
}

// ---- la corsa: tutti partono da zero nella seduta in cui ha cominciato lui
function corsa(){
 const curva=curvaOra(),box=riquadro('La corsa','linea');
 if(!M.cominciato(vista)||curva.length<2){
  const p=vista.ordini.length&&m?M.partenza(vista.ordini[0],vista,m.borsa):null,g=p&&giornoDetto(p.giorno),sera=p&&({oggi:'stasera',domani:'domani sera'}[g]||'la sera di '+g);
  box.append(h('p','story',M.cominciato(vista)?'Hai cominciato '+giornoDetto(vista.base)+', alla chiusura: tu, le AI e l’indice partite tutti da zero. La corsa si vede dalla prossima giornata di borsa.':!p?'La corsa comincia con il tuo primo acquisto: tu, le AI e l’indice partite tutti da zero.':p.fase==='apertura'?'La corsa si vede '+sera+': tu, le AI e l’indice partite tutti da zero.':'Si parte '+g+' alla chiusura: da lì tu, le AI e l’indice partite tutti da zero.'));return box;
 }
 const righe=M.gara(vista,curva,players);
 if(righe.length<2){box.append(h('p','story','Le AI hanno cominciato una gara nuova dopo di te. Per confrontarti con loro ricomincia da capo, in fondo alla pagina.'));return box}
 const frase=fraseDelGiorno(righe),host=h('div','chart-host');
 box.append(h('p','tu-lead',M.comeVa(righe)),...(frase?[h('p','tc-onesta',frase)]:[]),h('p','hint','Tutti partono da zero '+articolo('il',date(vista.base,'long').toLowerCase().replace(/^\S+ /,''))+'.'),host);
 // il grafico si disegna quando il riquadro è nella pagina: gli serve la sua larghezza
 queueMicrotask(()=>{if(host.isConnected)renderChart(host,{capitale:vista.capitale,valuta:'EUR'},righe.map(r=>({_key:r.tu?'tu':r.p._key,_label:r.nome,_line:r.tu?TU:r.p._line,_index:r.indice,_forte:r.tu,tipo:r.tu?'tu':r.p.tipo,curva:r.curva})),{compact:true,snello:true,memory:'tuo-conto'})});
 return box;
}
function fraseDelGiorno(righe){
 const oggi=M.giornoRoma(ora().t);if(s.frase===oggi&&fraseVista!==oggi)return '';
 const t=M.fraseOnesta(vista,righe);if(t&&s.frase!==oggi){s.frase=oggi;salva(s)}if(t)fraseVista=oggi;return t;
}

// ---- i titoli che ha in conto
function mese(s){
 const x=M.ultimoMese(m,s);if(!x)return null;
 const lo=Math.min(...x.punti),hi=Math.max(...x.punti),su=hi-lo||1,W=240,H=56,d=x.punti.map((v,i)=>(i?'L':'M')+(i/(x.punti.length-1)*W).toFixed(1)+' '+(3+(hi-v)/su*(H-6)).toFixed(1)).join('');
 const linea=svg('tc-linea '+signOf(x.pct),'0 0 '+W+' '+H,d,{preserveAspectRatio:'none','vector-effect':'non-scaling-stroke'});
 return h('div','tc-mese',h('p',null,x.intero?'Nell’ultimo mese ':articolo('Dal',date(x.dal,'short'))+' ',change(x.pct,'%')),linea);
}
const fermo=(p,s)=>m&&m.sedute.filter(g=>g>p.giorno).length>1&&!m.oggi?.prezzi[s];
function unTitolo(s,p){
 const x=m&&M.prezzoOra(m,s),prezzo=x?.prezzo||p.prezzo,val=p.q*prezzo,g=val-p.costo,riga=h('span','tc-riga',h('span','tc-nome',h('b',null,nome(s,p)),h('small',null,pezzi(p.q,s,p))),h('span','tc-soldi',h('b','num',money(val,'EUR')),change(g,'EUR')));
 return detailsPigro('tc-'+shortSymbol(s),riga,()=>h('div','tc-dentro',h('p',null,(p.q===1?'L’hai pagata ':'Le hai pagate in media ')+money(p.costo/p.q,'EUR')+(p.q===1?'':' l’una')+', costi compresi. Adesso '+(p.q===1?'vale ':'valgono ')+money(prezzo,'EUR')+': ',change((val/p.costo-1)*100,'%'),'.'),
  fermo(p,s)?h('p','note is-warn','Di questo titolo non arrivano più prezzi '+articolo('dal',date(p.giorno,'day'))+': il conto tiene l’ultimo, e un ordine aspetta che torni a scambiare.'):m?mese(s):null,
  m?h('div','tc-due',m.titoli.get(s)?.compra?link(passo('compra',s),'show-more-btn','Comprane ancora'):null,M.vendibili(vista,s,m)?link(passo('vendi',s),'show-more-btn','Vendi'):null):null));
}
function titoli(){
 const x=Object.entries(vista.titoli).map(([s,p])=>[s,p,p.q*((m&&M.prezzoOra(m,s)?.prezzo)||p.prezzo)]).sort((a,b)=>b[2]-a[2]);
 return riquadro('I tuoi titoli','lista',x.length?h('div','tc-titoli',x.map(([s,p])=>unTitolo(s,p))):h('p','story',vista.ordini.length?'Compaiono qui appena l’ordine è eseguito.':'Adesso non hai titoli: i soldi sono tutti liberi.'),
  h('div','tc-due tc-grandi',link(passo('compra'),'primary','Compra'),x.length?link(passo('vendi'),'primary tc-chiaro','Vendi'):null));
}

// ---- le altre cose, in fondo
function altreCose(){
 const box=riquadro('Altre cose da fare','quadretti'),tasti=h('div','tc-tasti');
 if(M.cominciato(vista)&&curvaOra().length>1)tasti.append(conIcona(button('Manda com’è andata','share-btn',mandaImmagine),MANDA));
 tasti.append(conIcona(link(passo('copia'),'show-more-btn','Copia un’AI'),COPIA),conIcona(link(passo('indice'),'show-more-btn','Metti tutto sull’indice'),'mondo'));box.append(tasti);
 const mov=[...vista.movimenti].reverse();
 if(M.cominciato(vista)&&curvaOra().length>1)box.append(campoNome());
 if(mov.length)box.append(detailsPigro('tc-movimenti','I tuoi movimenti ('+format(mov.length,0)+')',()=>{
  const ul=h('ul','tc-movimenti'),mostra=n=>ul.replaceChildren(...mov.slice(0,n).map(x=>h('li',null,h('b',null,date(x.giorno,'day')),h('p',null,racconta(x))))),box=h('div',null,ul);
  mostra(12);if(mov.length>12){let n=12;const altri=button('Mostra altri movimenti','show-more-btn',()=>{mostra(n+=30);if(n>=mov.length)altri.remove()});box.append(altri)}return box}));
 const costi=vista.costi.differenza+vista.costi.tasse;
 if(vista.operazioni)box.append(details('tc-costi','Costi e dividendi',h('p',null,'In '+(vista.operazioni===1?'un ordine':format(vista.operazioni,0)+' ordini')+' hai pagato ',h('b','num',money(costi,'EUR')),' di costi, come li pagano le AI.'+(vista.dividendi?' I tuoi titoli ti hanno dato ':' Dai dividendi non è ancora arrivato niente.'),vista.dividendi?h('b','num',money(vista.dividendi,'EUR')):null,vista.dividendi?' di dividendi, già tolte le tasse.':null)));
 box.append(comeFunziona());box.append(...contiDiPrima(),...copiaDiSicurezza());
 box.append(h('div','tc-ricomincia',link(passo('ricomincia'),'link-btn','Ricomincia da capo')));
 return box;
}
const comeFunziona=()=>{const r=m?.regole||{capitale:num(lega.capitale)||30000,minimo:300,differenza:.001,tasse_dividendi:.26};
 return details('tc-regole','Come funziona',listaTesti([
  'Hai '+tondo(r.capitale)+' finti, come le AI nella '+str(lega.nome)+'. Compri e vendi titoli veri di Borsa Italiana, in euro: solo titoli interi, per almeno '+tondo(r.minimo)+' a ordine.',
  'Se la borsa è chiusa l’ordine parte alla prossima apertura, alle 9:00. Se è aperta parte alla chiusura, alle 17:30. Si paga il prezzo ufficiale di quel momento, che nessuno conosce prima.',
  'Finché l’ordine non è partito puoi annullarlo.',
  'Paghi i costi che pagano le AI: '+format(r.differenza*50,2)+'% ogni volta che compri o vendi e 0,1% di tassa quando compri azioni. Dai dividendi è già tolto il '+format(r.tasse_dividendi*100,0)+'% di tasse.',
  'Sei fuori gara: la classifica delle AI non cambia.']))};
const PRIVATO=()=>h('p','tu-privato','Soldi finti, prezzi veri, nessun consiglio. Il tuo conto resta su '+qui()+': non va da nessuna parte, nemmeno alle AI.');
function contiDiPrima(){
 if(!s.vecchi.length)return [];
 return [details('tc-prima','I tuoi conti di prima ('+s.vecchi.length+')',h('ul','tc-movimenti',s.vecchi.map(x=>h('li',null,h('b',null,x.dal?articolo('Dal',date(x.dal,'day'))+' '+articolo('al',date(x.al,'day')):date(x.al,'day')),h('p',null,'È finito con '+money(x.valore,'EUR')+': ',change(x.pct,'%'),'.'+(x.battute.length?' Meglio di '+elenco(x.battute)+'.':''))))))];
}
function campoNome(){
 const campo=h('input');campo.type='text';campo.id='tcNome';campo.maxLength=18;campo.value=leggiTu().nome;campo.placeholder='Il tuo nome';campo.autocomplete='off';const scritta=n=>'Il nome nell’immagine'+(n?': '+n:'');
 const d=details('tc-nome',scritta(leggiTu().nome),h('label','tu-campo','Scrivi un nome, o lascia vuoto per «Il mio conto»',campo));
 campo.oninput=()=>{const x=leggiTu();x.nome=campo.value.trim();salvaTu(x);d.querySelector('summary').textContent=scritta(x.nome)};return d;
}
let mando=false;
async function mandaImmagine(){
 if(mando)return;mando=true;ctx.dico('Preparo l’immagine…');
 try{const righe=M.gara(vista,curvaOra(),players);await (await import('./conto-immagine.js')).mandaConto({nome:leggiTu().nome,valore:valoreOra(),capitale:c.capitale,dal:vista.base,al:curvaOra().at(-1)[0],righe:righe.map(r=>({nome:r.nome,tu:!!r.tu,indice:!!r.indice,pct:r.pct,curva:r.curva,colore:r.tu?TU:r.p._line}))},ctx.dico)}
 catch{ctx.dico('Impossibile preparare l’immagine. Riprova.')}finally{mando=false}
}

// ---- la copia in un file
function copiaDiSicurezza(){
 if(inApk)return [];
 const stato=h('p','hint'),file=h('input'),conferma=h('div','tc-due');file.type='file';file.accept='.json,application/json';file.hidden=true;file.id='tcFile';file.setAttribute('aria-label','Scegli il file della copia');stato.setAttribute('role','status');conferma.hidden=true;
 const dire=t=>{stato.textContent=t},chiudi=()=>{copiaPronta=null;conferma.hidden=true};
 const salvaCopia=button('Salva una copia','show-more-btn',()=>{
  chiudi();const x=componi(leggi()),nomeFile='arena-conto-'+M.giornoRoma(Date.now())+'.json',url=URL.createObjectURL(new Blob([JSON.stringify(x)],{type:'application/json'})),a=h('a');a.href=url;a.download=nomeFile;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  dire('Fatto: la copia è tra i file scaricati e si chiama «'+nomeFile+'».');
 });
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;let testo='';try{testo=f.size>3e6?'':await f.text()}catch{}
  const {copia,errore}=rileggiFile(testo);if(errore){dire(errore);return}
  copiaPronta=copia;const x=copia.conto,quando=copia.creata?'Copia '+articolo('del',date(copia.creata,'day'))+': ':'Nella copia: ';
  dire(quando+(x?'un conto da '+money(M.valore(x),'EUR')+(x.base?', cominciato '+articolo('il',date(x.base,'day')):', ancora da cominciare'):copia.vecchi.length+' conti di prima')+'. '+(s.conto&&x?'Prende il posto di quello che hai adesso, che finisce fra i conti di prima.':'Lo riprendo su '+qui()+'?'));
  conferma.hidden=false;conferma.firstChild.focus();
 };
 conferma.append(button('Riprendi','primary',()=>{
  if(!copiaPronta)return;s=leggi();const x=copiaPronta;chiudi();if(s.conto&&x.conto&&M.cominciato(s.conto))s.vecchi.unshift(riassunto(s.conto));if(x.conto)s.conto=x.conto;
  const gia=new Set(s.vecchi.map(y=>y.dal+y.al+y.valore));s.vecchi=[...s.vecchi,...x.vecchi.filter(y=>!gia.has(y.dal+y.al+y.valore))].sort((a,b)=>a.al<b.al?1:-1);
  s.guaio='';const ok=salvaOra();diChe=provata='';mercato=null;if(ok)ctx.dico('Fatto: il conto è di nuovo qui.');location.hash===CASA?ctx.rifai():location.replace(CASA);
 }),button('Lascia stare','show-more-btn',()=>{chiudi();dire('Non ho cambiato niente.')}));
 const nuovo=!s.conto&&!s.vecchi.length,d=details('tc-copia',nuovo?'Hai già un conto su un altro telefono?':'Copia di sicurezza',h('p',null,nuovo?'Lì tocca «Salva una copia», manda qui il file e riprendilo.':'Il conto in un file, da tenere per te. Serve se cambi telefono.'),h('div','tc-tasti',nuovo?null:salvaCopia,button('Riprendi una copia','show-more-btn',()=>{chiudi();dire('Scegli il file che si chiama «arena-conto».');file.value='';file.click()})),file,stato,conferma);
 return [d];
}
/** Com'era finito un conto, per l'elenco di quelli di prima. */
function riassunto(conto){
 const v=M.centesimi(M.valore(conto)),curva=conto.curva.length?conto.curva:[[conto.fatto,conto.capitale]],righe=M.cominciato(conto)?M.gara(conto,curva,players):[],io=righe.find(r=>r.tu);
 return {dal:conto.base||conto.fatto,al:curva.at(-1)[0],valore:v,pct:(v/conto.capitale-1)*100,operazioni:conto.operazioni,battute:io?righe.filter(r=>!r.tu&&!r.indice&&r.pct<io.pct-.005).map(r=>r.nome):[]};
}

// ---- la prima volta
function primaVolta(view){
 const pill=h('span','drawer-color-pill');pill.style.background=TU;const cap=num(lega.capitale)||30000;
 view.append(h('section','account-head',h('div','drawer-head-info',pill,h('div',null,h('p','eyebrow','Fuori gara · soldi finti'),h1('Il tuo conto','drawer-title'))),
  h('p','story',h('b','num',tondo(cap)),' finti, come le AI nella '+str(lega.nome)+'. Compri e vendi tu, con gli stessi prezzi veri, le stesse regole e gli stessi costi: da quando cominci vedi chi va meglio.')));
 if(s.guaio==='perso')view.append(h('p','note is-warn','Il conto salvato su '+qui()+' si è rovinato e non si legge più. Se avevi salvato una copia puoi riprenderla qui sotto.'));
 const scelta=(dove,ico,t,x)=>link(dove,'tc-scelta',h('span','title-icon',typeof ico==='string'&&ico.startsWith('M')?disegno(ico):icona(ico)),h('span',null,h('b',null,t),h('small',null,x)),h('span','row-chevron','›'));
 view.append(riquadro('Come vuoi cominciare?','bandiera',h('div','tc-scelte',scelta(passo('compra'),PERSONA,'Scelgo io','Compri quello che vuoi, da un elenco semplice.'),scelta(passo('copia'),COPIA,'Copio un’AI','Parti con gli stessi titoli di Claude, GPT, Gemini o Grok.'),
  scelta(passo('indice'),'mondo','Tutto sull’indice','Un fondo solo, con le azioni di tutto il mondo: è quello che le AI devono battere.')),comeFunziona(),...contiDiPrima(),...copiaDiSicurezza(),PRIVATO()));
}
function principale(view){
 view.append(indietro('#oggi','Torna alla classifica'));
 if(s.guaio==='nuovo'){view.append(h('section','panel',h1('Il tuo conto','panel-title'),h('p','story','Questo conto è stato salvato da una versione più nuova dell’app. Aggiorna l’app e lo ritrovi com’era.')));return}
 if(!s.conto){segnaBreve(null);primaVolta(view);return}
 const dati=m?diChe.split('|')[0]:'';      // di quando sono i prezzi con cui è fatto il conto
 segnaBreve(M.cominciato(vista)?{valore:valoreOra(),pct:(valoreOra()/c.capitale-1)*100,dal:vista.base,dati}:{attesa:c.ordini.length,dati});
 view.append(testata());
 if(s.guaio==='ripreso')view.append(h('p','note is-warn','Il conto salvato si era rovinato: ho ripreso quello di '+date(c.fatto,'long').toLowerCase()+'. Se dopo avevi dato ordini, controlla che ci siano.'));
 if(persi)view.append(h('p','note is-warn',persi));
 if(!m||guasto)view.append(senzaPrezzi());
 for(const x of [successo(),inAttesa(),corsa(),titoli(),altreCose()])if(x)view.append(x);
 view.append(PRIVATO());
}
/** Mentre i listini arrivano, o quando non arrivano. */
function senzaPrezzi(){
 if(!guasto)return h('p','empty','Leggo i prezzi…');
 return h('div','note is-warn tc-rete',h('p',null,m?'I prezzi nuovi non sono arrivati: qui vedi gli ultimi che ho.':s.conto?'Senza rete vedi il conto com’era l’ultima volta. Per aggiornarlo, comprare o vendere serve la rete.':'Per cominciare serve la rete: i prezzi non sono arrivati.'),button('Riprova','show-more-btn',()=>{provata='';guasto=false;ctx.rifai()}));
}

// ---- compra: 1) che cosa
function pagCompra(view){
 view.append(indietro(CASA,'Il tuo conto'),h1('Che cosa compri?','tc-h1'));if(!m){view.append(senzaPrezzi());return}
 const liberi=vista?M.liberi(vista,m):m.regole.capitale,ha=vista&&Object.keys(vista.titoli).length;
 view.append(h('p','tc-sotto','Da spendere: ',h('b','num',money(liberi,'EUR'))));
 if(liberi<m.regole.minimo){view.append(h('p','note is-warn','Non bastano per un ordine: il minimo è '+tondo(m.regole.minimo)+'.'+(ha?' Prima vendi qualcosa.':'')),...(ha?[link(passo('vendi'),'primary','Vendi qualcosa')]:[]));return}
 const tutti=[...m.titoli.values()].filter(t=>t.compra&&M.prezzoOra(m,t.simbolo)).sort((a,b)=>a.nome.localeCompare(b.nome,'it')),campo=h('input','tc-cerca'),dove=h('div','tc-scaffali'),conta=h('p','prev-sr');campo.type='search';campo.id='tcCerca';campo.value=cerca;campo.placeholder='Cerca: Eni, oro, America…';campo.setAttribute('aria-label','Cerca un titolo');campo.autocomplete='off';conta.setAttribute('role','status');
 const senza=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),fatte=new Map(),nuova=t=>{
  const p=M.prezzoOra(m,t.simbolo),x=M.ultimoMese(m,t.simbolo),ho=vista?.titoli[t.simbolo]?.q;
  return link(passo('compra',t.simbolo),'tc-riga',h('span','tc-nome',h('b',null,bello(t.nome)),h('small',null,shortSymbol(t.simbolo)+(ho?' · ne hai '+format(ho,0):''))),h('span','tc-soldi',h('b','num',money(p.prezzo,'EUR')),x?h('small',null,'in un mese ',change(x.pct,'%')):null));
 },riga=t=>{if(!fatte.has(t))fatte.set(t,nuova(t));return fatte.get(t)};      // ogni riga si fa una volta sola: a ogni lettera cercata si spostano soltanto
 const mostra=()=>{
  const q=senza(cerca.trim());
  if(q){const trovati=tutti.filter(t=>senza([t.nome,shortSymbol(t.simbolo),ANCHE[shortSymbol(t.simbolo)]||''].join(' ')).includes(q)).sort((a,b)=>senza(b.nome).startsWith(q)-senza(a.nome).startsWith(q));
   dove.replaceChildren(trovati.length?h('div','panel tc-righe',trovati.map(riga)):h('p','empty','Nessun titolo con «'+cerca.trim()+'». Prova con un’altra parola.'));conta.textContent=trovati.length+(trovati.length===1?' titolo trovato':' titoli trovati');return}
  conta.textContent='';dove.replaceChildren(...GRUPPI.map(([k,t,x])=>{const suoi=tutti.filter(y=>y.gruppo===k);return suoi.length?detailsPigro('tc-g-'+k,h('span','group-title',t,h('small',null,x)),()=>h('div','tc-righe',suoi.map(riga))):null}).filter(Boolean));
 };
 campo.oninput=()=>{cerca=campo.value;mostra()};mostra();view.append(campo,conta,dove);
}

// ---- compra e vendi: 2) quanto
const TAGLI=[500,1000,3000];
/** L'ordine che corrisponde a un tasto o a un numero scritto. */
function ordineDi(az,s,q){
 if(az==='compra')return {azione:az,simbolo:s,...(q==='tutto'?{modo:'percentuale',valore:100}:{modo:'importo',valore:q==='meta'?Math.floor(M.liberi(contoPer(),m)*50)/100:Number(q)})};
 return {azione:az,simbolo:s,...(q==='tutto'?{modo:'tutto',valore:null}:q==='meta'?{modo:'percentuale',valore:50}:{modo:'importo',valore:Number(q)})};
}
/** Il conto su cui si provano gli ordini: il suo, o uno nuovo se non ha ancora cominciato. */
const contoPer=()=>vista||M.nuovo(m,ora().t);
/** Perché un ordine non si può dare, in parole. */
function perche(e,s){
 const uno=azione(s)?'un’azione':'una quota';
 return {chiuso:'Adesso questo titolo non si può comprare.',prezzo:'Di questo titolo manca il prezzo.',minimo:'Il minimo è '+tondo(e.minimo)+', come per le AI.',uno:'Non basta nemmeno per '+uno+': costa '+money(e.uno,'EUR')+'.',
  soldi:'Hai solo '+money(e.soldi||0,'EUR')+' da spendere.',finiti:'Non ne hai più da vendere.',tanto:'Ne hai solo per circa '+euro(e.vale||0)+'.',niente:'Così non se ne vende nemmeno una.'}[e.no]||'Così non si può.';
}
function pagQuanto(view,az,s){
 const compra=az==='compra',t=m?.titoli.get(s),mio=vista?.titoli[s];
 view.append(indietro(passo(az),compra?'Scegli un altro titolo':'Scegli che cosa vendere'),h1(nome(s,mio),'tc-h1'));if(!m){view.append(senzaPrezzi());return}
 const p=M.prezzoOra(m,s);if(!t&&!mio||!p&&!mio){view.append(h('p','empty','Questo titolo non è nel listino.'));return}
 const quante=mio?M.vendibili(vista,s,m):0,scheda=h('section','panel tc-panel',h('p','tc-prezzone',h('b','num',money(p?.prezzo||mio.prezzo,'EUR')),h('span',null,(azione(s,mio)?'un’azione':'una quota')+', '+(p?.vivo?'alle '+m.oggi.alle+' di oggi':date(p?.giorno||mio.giorno,'long').toLowerCase()))),p?mese(s):null,
  mio?h('p','tc-hai','Ne hai '+format(mio.q,0)+': '+(mio.q===1?'vale ':'valgono ')+money(mio.q*(p?.prezzo||mio.prezzo),'EUR')+', ',change(mio.q*(p?.prezzo||mio.prezzo)-mio.costo,'EUR'),'.'):null);
 view.append(scheda);
 if(compra&&t&&!t.compra){view.append(h('p','note is-warn',perche({no:'chiuso'},s)));return}
 if(!compra&&!quante){view.append(h('p','note',mio?'Le stai già vendendo tutte.':'Non ne hai: non c’è niente da vendere.'));return}
 if(scrittoPer!==az+s){scritto='';scrittoPer=az+s}
 const c0=contoPer(),liberi=compra?M.liberi(c0,m):quante*(p?.prezzo||mio.prezzo),griglia=h('div','tc-tagli'),grandi=h('div','tc-tagli is-due');
 const tasto=(q,testo,sotto)=>{const e=M.controlla(c0,m,ordineDi(az,s,q)),b=e.no?h('span','tc-taglio is-no',h('b',null,testo),h('small',null,{uno:'non basta',minimo:'troppo poco',soldi:'troppo',tanto:'troppo'}[e.no]||'non si può')):link(passo(az,s,q),'tc-taglio',h('b',null,testo),sotto?h('small','num',sotto):null);if(e.no)b.setAttribute('aria-disabled','true');return b};
 for(const x of TAGLI)if(x<liberi)griglia.append(tasto(String(x),tondo(x)));
 if(compra||quante>1)grandi.append(tasto('meta','Metà',euro(liberi/2)));grandi.append(tasto('tutto','Tutto',euro(liberi)));
 const campo=h('input');campo.type='text';campo.inputMode='decimal';campo.id='tcQuanto';campo.value=scritto;campo.autocomplete='off';campo.placeholder=format(m.regole.minimo,0);const errore=h('p','tc-errore');errore.setAttribute('role','alert');
 const avanti=e=>{e.preventDefault();const v=M.letto(campo.value);if(!(v>0)){errore.textContent='Scrivi un numero, per esempio 750.';campo.focus();return}const x=M.controlla(c0,m,ordineDi(az,s,v));if(x.no){errore.textContent=perche(x,s);campo.focus();return}scritto='';location.hash=passo(az,s,v)};
 campo.oninput=()=>{scritto=campo.value;errore.textContent=''};
 const f=h('form',null,h('label','tc-etichetta','Oppure scrivi tu quanti euro'),h('div','tc-scrivi',campo,button('Avanti','show-more-btn')));f.firstChild.htmlFor=campo.id;f.querySelector('button').type='submit';f.onsubmit=avanti;f.noValidate=true;
 view.append(h('section','panel tc-panel',h('h2','tc-h2',compra?'Quanto vuoi spendere?':'Quanto vuoi vendere?'),h('p','hint',compra?['Puoi spendere fino a ',h('b','num',money(liberi,'EUR')),'. ','Si '+(azione(s)?'comprano azioni intere':'comprano quote intere')+', per almeno '+tondo(m.regole.minimo)+'.']:null),griglia.children.length?griglia:null,grandi,f,errore));
}

// ---- 3) conferma
const mostrata={t:0};
/** La data della partenza scritta sulla pagina: se intanto è passata (le 9:00, le 17:30) bisogna rileggere prima di confermare. */
function partenzaDetta(){const p=M.quandoParte(ora().t,m.borsa);mostrata.t=p.t;return p}
function dai(ordini,togliere=false){
 const o=ora(),p=M.quandoParte(o.t,m.borsa);
 if(p.t!==mostrata.t){ctx.dico('Intanto l’ora è passata: adesso l’ordine parte '+quando(p)+'. Rileggi e conferma.');ctx.rifai();return}
 s=leggi();let conto=s.conto||M.nuovo(m,o.t);
 if(togliere)for(const x of conto.ordini)conto=M.annulla(conto,x.id,m,o.t)||conto;
 for(const x of ordini)conto=M.ordina(conto,m,x,o.t,o.certa);
 s.conto=conto;s.guaio='';cerca=scritto='';const ok=salvaOra();
 if(ok)ctx.dico('Fatto. '+(ordini.length===1?'L’ordine parte ':'Gli ordini partono ')+quando(p)+'.');aCasa();
}
/** Torna alla pagina del conto senza lasciare i passi in mezzo sotto il tasto «indietro» del telefono. */
function aCasa(){
 const i=passi.lastIndexOf('tuo-conto'),n=passi.length-1-i,era=location.hash;
 if(i>=0&&n>0){history.go(-n);setTimeout(()=>{if(location.hash===era)location.replace(CASA)},700)}else location.replace(CASA);      // se il telefono non torna indietro ci si va lo stesso
}
/** La pagina che chiede «sei sicuro?»: prima che cosa succede (`corpo`), poi i due tasti, sotto i dettagli in piccolo. */
function conferma(view,dietro,titoloPagina,corpo,sotto,testo,fai){
 chiede=true;let fatto=false;const si=button(testo,'primary',()=>{if(fatto)return;fatto=true;setTimeout(()=>{fatto=false},1500);fai()});
 view.append(dietro,h('section','panel tc-panel tc-conferma',h1(titoloPagina,'tc-h1'),...corpo,h('div','tc-due tc-grandi',si,button('No, torna indietro','show-more-btn',()=>{if(passi.length>1)history.back();else location.replace(CASA)})),h('p','hint',sotto)));
}
function pagConferma(view,az,s,q){
 const dietro=indietro(passo(az,s),'Cambia la cifra');if(!m){view.append(dietro,senzaPrezzi());return}
 const o=ordineDi(az,s,q),e=['meta','tutto'].includes(q)||Number(q)>0?M.controlla(contoPer(),m,o):{no:'?'};
 if(e.no){view.append(dietro,h('section','panel',h1(nome(s),'tc-h1'),h('p','story',perche(e,s))));return}
 const x=e.stima,p=partenzaDetta(),compra=az==='compra',costi=compra?x.soldi-x.q*x.prezzo/(1+m.regole.differenza/2):x.soldi*m.regole.differenza/2;
 const testo=compra?'Compri '+conNome(s)+' per circa '+euro(x.soldi)+': '+pezzi(x.q,s)+'.':'Vendi '+(o.modo==='tutto'||x.q===M.vendibili(vista,s,m)?(x.q===1?'l’unica ':'tutte le ')+(x.q===1?(azione(s)?'azione':'quota'):pezzi(x.q,s)):pezzi(x.q,s))+' di '+conNome(s)+', per circa '+euro(x.soldi)+'.';
 const chiesto=Number(q),scarto=compra&&chiesto>0&&chiesto-x.soldi>chiesto*.08?'Con '+euro(chiesto)+(x.q===1?' ce ne sta una sola':' ce ne stanno '+format(x.q,0)+' intere')+'.':'';
 conferma(view,dietro,'Va bene così?',[h('p','tc-testo',testo),scarto?h('p',null,scarto):null,h('p','tc-parte-il','L’ordine parte '+quando(p)+'.')],'Il prezzo sarà quello ufficiale di quel momento'+(compra?', quindi il numero può cambiare di poco':'')+'. Costi: circa '+money(costi,'EUR')+'. Finché non parte puoi annullarlo.',compra?'Sì, compra':'Sì, vendi',()=>dai([o]));
}

// ---- vendi: che cosa
function pagVendi(view){
 view.append(indietro(CASA,'Il tuo conto'),h1('Che cosa vendi?','tc-h1'));if(!m){view.append(senzaPrezzi());return}
 const x=Object.entries(vista?.titoli||{});if(!x.length){view.append(h('p','empty','Adesso non hai titoli da vendere.'));return}
 view.append(h('div','panel tc-righe',x.map(([s,p])=>{const prezzo=M.prezzoOra(m,s)?.prezzo||p.prezzo,val=p.q*prezzo;return link(passo('vendi',s),'tc-riga',h('span','tc-nome',h('b',null,nome(s,p)),h('small',null,pezzi(p.q,s,p))),h('span','tc-soldi',h('b','num',money(val,'EUR')),change(val-p.costo,'EUR')))})));
}

// ---- copia un'AI, tutto sull'indice, ricomincia
/** Un ordine partito di cui non si sa ancora il prezzo: finché non arriva non si possono rifare i conti di tutto il portafoglio. */
const bloccato=()=>vista?.ordini.some(x=>!M.siCambia(x,vista,m.borsa,ora().t));
const senzaAttese=conto=>({...conto,ordini:[]});
function pagCopia(view,chi){
 const dietro=indietro(chi?passo('copia'):CASA,chi?'Scegli un’altra AI':'Il tuo conto');if(!m){view.append(dietro,h1('Copia un’AI','tc-h1'),senzaPrezzi());return}
 const ai=players.filter(p=>p.tipo==='ai'),p=ai.find(x=>x.id===chi);
 if(!p){
  view.append(dietro,h1('Quale AI vuoi copiare?','tc-h1'),h('p','tc-sotto','Prendi gli stessi titoli, nelle stesse parti. Poi decidi tu: se lei cambia idea, il tuo conto non cambia.'),h('div','tc-scelte',ai.map(x=>{
   const suoi=records(x.posizioni),chi=h('b','tt-name',x._label),e=link(passo('copia',x.id),'tc-scelta tc-ai',h('span',null,chi,h('small',null,suoi.length?elenco([...suoi.slice(0,3).map(y=>nome(y.simbolo,y)),...(suoi.length>3?[suoi.length-3===1?'un altro':'altri '+(suoi.length-3)]:[])]):'Adesso non ha titoli')),h('span','tc-soldi',change(x.rendimento_pct,'%'),h('small',null,'finora')),h('span','row-chevron','›'));chi.style.setProperty('--c',x._line);return e})));return;
 }
 if(!records(p.posizioni).length){view.append(dietro,h('section','panel',h1('Copi '+p._label+'?','tc-h1'),h('p','story',p._label+' adesso non ha titoli: tiene tutto in soldi. Non c’è niente da copiare.')));return}
 const tot=num(p.valore)||1,pesi=Object.fromEntries(records(p.posizioni).filter(x=>num(x.valore)>0).map(x=>[x.simbolo,num(x.valore)/tot])),conto=senzaAttese(contoPer()),{ordini,fuori}=M.versoPesi(conto,m,pesi);
 rifaTutto(view,dietro,'Copi '+p._label+'?',ordini,conto,fuori.length?(fuori.length===1?'Resta':'Restano')+' fuori '+elenco(fuori.map(x=>conNome(x)))+': '+(fuori.length===1?'peserebbe':'peserebbero')+' meno di '+tondo(m.regole.minimo)+', o adesso non si '+(fuori.length===1?'può':'possono')+' comprare.':'','Hai già gli stessi titoli di '+p._label+', nelle stesse parti.');
}
function pagIndice(view){
 const dietro=indietro(CASA,'Il tuo conto');if(!m){view.append(dietro,h1('Tutto sull’indice','tc-h1'),senzaPrezzi());return}
 const s=m.regole.indice,conto=senzaAttese(contoPer()),uno=(M.prezzoOra(m,s)?.prezzo||0)*1.002,altri=Object.keys(conto.titoli).some(x=>x!==s);
 rifaTutto(view,dietro,'Tutto sull’indice?',altri||conto.soldi>=Math.max(uno,m.regole.minimo)?M.tuttoSu(conto,s):[],conto,'È '+conNome(s)+' ('+shortSymbol(s)+'), lo stesso fondo che le AI devono battere.','Hai già tutto sull’indice.');
}
/** La conferma di più ordini insieme: che cosa si vende, che cosa si compra, quando. */
function rifaTutto(view,dietro,domanda,ordini,conto,nota,niente){
 const dico=t=>{view.append(dietro,h('section','panel tc-panel',h1(domanda,'tc-h1'),h('p','story',t)))};
 if(bloccato()){dico('Un tuo ordine è già partito e il suo prezzo non è ancora arrivato. Riprova dopo il prossimo aggiornamento.');return}
 if(!ordini.length){dico(niente);return}
 const {esiti}=M.prova(conto,m,ordini.map((o,i)=>({...o,id:i+1,nome:nome(o.simbolo)}))),righe=ordini.map((o,i)=>({o,x:esiti[i+1]})).filter(y=>!y.x.no),p=partenzaDetta();
 const lista=az=>{const suoi=righe.filter(y=>y.o.azione===az);return suoi.length?[h('h2','tc-h2',az==='vendi'?'Vendi':'Compri'),h('ul','tc-ordini',suoi.map(({o,x})=>h('li',null,h('span',null,nome(o.simbolo)),h('b','num',euro(x.soldi)))))]:[]};
 conferma(view,dietro,domanda,[...lista('vendi'),...lista('compra'),h('p','tc-parte-il',(righe.length===1?'L’ordine parte ':'Gli ordini partono ')+quando(p)+'.')],(vista?.ordini.length?'Prendono il posto di quelli che hai in attesa. ':'')+(nota?nota+' ':'')+'Le cifre sono ai prezzi di adesso: possono cambiare di poco.',righe.length===1?'Sì, fai così':'Sì, fai tutto',()=>dai(ordini,true));
}
function pagRicomincia(view){
 const dietro=indietro(CASA,'Il tuo conto');if(!s.conto){view.append(dietro,h1('Ricomincia da capo','tc-h1'),h('p','story','Non hai ancora un conto da chiudere.'));return}
 const v=valoreOra();conferma(view,dietro,'Ricominci da capo?',[h('p','tc-testo','Il conto di adesso, '+money(v,'EUR')+', si chiude qui. Riparti con '+tondo(c.capitale)+' e nessun titolo.')],M.cominciato(vista)?'Quello vecchio resta nell’elenco dei conti di prima, con com’era finito.':'Gli ordini in attesa si cancellano.','Sì, ricomincia',()=>{
  s=leggi();if(s.conto&&M.cominciato(s.conto))s.vecchi.unshift(riassunto(vista));s.conto=null;s.frase='';persi='';if(salvaOra())ctx.dico('Fatto: hai di nuovo '+tondo(num(lega.capitale)||30000)+'.');segnaBreve(null);aCasa();
 });
}

/** Disegna la pagina di quell'indirizzo («tuo-conto», «tuo-conto/compra/ENI.MI»…). contesto: {dico: messaggio breve, rifai: ridisegna la pagina}. */
export function pagina(view,indirizzo,dati,contesto){
 data=dati;ctx=contesto;lega=records(data.leghe).find(l=>l.id===data.listino?.sfida);
 if(data.esempio||!lega||!Array.isArray(data.listino?.mesi)||!data.listino.mesi.length){view.append(indietro('#oggi','Torna alla classifica'),h('section','panel',h1('Il tuo conto','panel-title'),h('p','story',data.esempio?'Con i dati d’esempio non si gioca.':'Il listino dei prezzi arriva con il prossimo aggiornamento.')));return}
 players=roster(lega);prepara();disegnata=momento();chiede=false;
 if(indirizzo==='tuo-conto')passi=[indirizzo];else if(passi.at(-2)===indirizzo)passi.pop();else if(passi.at(-1)!==indirizzo)passi.push(indirizzo);
 const [,che,cosa,quanto]=indirizzo.split('/');
 if(che!=='compra')cerca='';
 if(s.guaio==='nuovo'||!che)principale(view);
 else if((che==='compra'||che==='vendi')&&!cosa)(che==='compra'?pagCompra:pagVendi)(view);
 else if(che==='compra'||che==='vendi')quanto?pagConferma(view,che,cosa,quanto):pagQuanto(view,che,cosa);
 else if(che==='copia')pagCopia(view,cosa);
 else if(che==='indice')pagIndice(view);
 else if(che==='ricomincia')pagRicomincia(view);
 else principale(view);
}
