// La telecronaca della corsa: per ogni giorno una frase breve, costruita solo dai numeri («dati_corsa.js»).
// Dice che cosa è successo, mai perché: i motivi non li sappiamo. Oltre cento modelli di frase, raggruppati per situazione; la scelta è
// ripetibile (stessa gara, stesso giorno, stessa frase) e la stessa frase o lo stesso modello non escono mai due volte di fila.
import {format,date} from '../dati.js';

const NUMERI=['zero','una','due','tre','quattro','cinque','sei','sette','otto','nove','dieci','undici','dodici','tredici','quattordici','quindici','sedici','diciassette','diciotto','diciannove','venti'];
const ORDINALI=['','prim','second','terz','quart','quint','sest','settim','ottav','non','decim'];
const LUNGA=104;                                   // oltre, sul telefono non sta in tre righe
const maiuscola=s=>s.charAt(0).toUpperCase()+s.slice(1);
const numero=n=>NUMERI[n]??format(n,0);
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1);
/** Impronta di un testo (FNV-1a): il «caso» che dà sempre lo stesso risultato. */
export function impronta(t){let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}

/** Le parole di una corsa: nomi con l'articolo giusto, scarti in punti o in euro secondo la sfida. */
function parole(corsa){
 const soldi=corsa.livello==='inizio',con=(prep,artic)=>r=>r.c.articolo?artic+' '+r.c.nome:prep+' '+r.c.nome;
 const punti=x=>{const n=Math.round(Math.abs(x)*10)/10;return n===0?'pochi centesimi di punto':n===1?'1 punto':format(n,1)+' punti'};
 const euro=x=>{const n=Math.abs(x);return (n>=10||n<.005?format(Math.round(n),0):format(n,2,false,2))+' €'};
 const nome=r=>(r.c.articolo?'la ':'')+r.c.nome;
 return {soldi,punti,euro,nome,Nome:r=>maiuscola(nome(r)),di:con('di','della'),a:con('a','alla'),su:con('su','sulla'),da:con('da','dalla'),
  lista:x=>elenco(x.map(nome)),quanto:x=>soldi?euro(x.euro):punti(x.punti),mossa:r=>soldi?euro(r.dEuro):punti(r.d),
  scarto:r=>soldi?euro(r.euro-corsa.capitale):punti(r.g),valore:r=>soldi?euro(r.euro):format(r.v,1,true,1)+'%',
  inizio:euro(corsa.capitale),posto:n=>(ORDINALI[n]||format(n,0))+(ORDINALI[n]?'o':'º'),posta:n=>(ORDINALI[n]||format(n,0))+(ORDINALI[n]?'a':'ª'),
  mese:g=>date(g.slice(0,7),'month').split(' ')[0].toLowerCase()};
}

// ---- le situazioni: quanto contano quel giorno (peso, 0 = non c'entra) e i modi di dirle. {I: contro l'indice, S: chi fa più soldi, T: tutte e due}
const forte=.5;                                    // un movimento dell'acqua che si nota, in punti
const nuovo=(ora,prima)=>ora!==prima;
const salgono=f=>f.sorpassi.reduce((m,s)=>m.set(s.chi,[...(m.get(s.chi)||[]),s.su]),new Map());
const SITUAZIONI={
 sola:{peso:f=>f.tot===1?100:0,
  T:[()=>'Tutte ai blocchi di partenza: la corsa si vede dal secondo giorno di borsa.',
     ()=>'Ecco la linea di partenza. Al prossimo giorno di borsa si comincia a correre.']},
 via:{peso:f=>f.i===0&&f.tot>1?100:0,
  I:[()=>'Si parte! L’acqua è l’indice: chi le sta sopra batte il mercato.',
     ()=>'Via! Il livello dell’acqua è l’indice di borsa: bisogna restare a galla.',
     ()=>'Partite! Sopra l’acqua si batte il mercato, sotto si resta indietro.'],
  S:[()=>'Si parte alla pari: sopra l’acqua si guadagna, sotto si perde.',
     (f,p)=>'Via! L’acqua sono i soldi dell’inizio: '+p.inizio+' a testa.',
     ()=>'Partite! Vince chi ha più soldi: l’acqua segna quelli dell’inizio.']},
 aperta:{peso:f=>f.fine&&f.tot>1&&f.alle?101:0,
  T:[(f,p)=>'Borsa ancora aperta: alle '+f.alle+' è davanti '+p.nome(f.primo)+' con '+p.valore(f.primo)+'.',
     (f,p)=>'Si corre ancora: alle '+f.alle+' comanda '+p.nome(f.primo)+', '+p.valore(f.primo)+'.']},
 traguardo:{peso:f=>f.fine&&f.tot>1?100:0,
  T:[(f,p)=>'Per ora il traguardo è qui: prima '+p.nome(f.primo)+' con '+p.valore(f.primo)+'.',
     (f,p)=>f.secondo&&'Ultimo giorno, per ora: davanti c’è '+p.nome(f.primo)+', con '+p.quanto(f.distacco)+' '+p.su(f.secondo)+'.',
     (f,p)=>'Fin qui la corsa. Al prossimo giorno di borsa si riparte '+p.da(f.primo)+', '+p.valore(f.primo)+'.'],
  I:[(f,p)=>f.sopra.length>1&&'Siamo arrivati: '+numero(f.sopra.length)+' su '+numero(f.n)+' sopra l’acqua, '+p.nome(f.primo)+' davanti a tutte.']},
 entra:{peso:f=>f.entrate.length?95:0,
  T:[(f,p)=>f.entrate.length===1?'Entra in gara '+p.nome(f.entrate[0])+'.':'Entrano in gara '+p.lista(f.entrate)+'.',
     (f,p)=>f.entrate.length===1&&'Una concorrente in più: c’è anche '+p.nome(f.entrate[0])+'.']},

 // ---- in testa
 testa:{peso:f=>f.testa?91:0,
  T:[(f,p)=>'Cambio in testa! '+p.Nome(f.testa.chi)+' passa davanti '+p.a(f.testa.su)+'.',
     (f,p)=>'Sorpasso in vetta: '+p.nome(f.testa.chi)+' supera '+p.nome(f.testa.su)+'.',
     (f,p)=>'C’è una nuova prima: è '+p.nome(f.testa.chi)+', con '+p.valore(f.testa.chi)+'.',
     (f,p)=>p.Nome(f.testa.chi)+' si prende il primo posto e lascia dietro '+p.nome(f.testa.su)+'.',
     (f,p)=>'Attenzione in testa: '+p.nome(f.testa.chi)+' ha superato '+p.nome(f.testa.su)+'!',
     (f,p)=>p.Nome(f.testa.chi)+' mette la freccia e va in testa: '+p.nome(f.testa.su)+' è alle spalle.',
     (f,p)=>f.giaPrima&&p.Nome(f.testa.chi)+' si riprende il primo posto: '+p.valore(f.testa.chi)+'.',
     (f,p)=>f.regno>2&&'Dopo '+numero(f.regno)+' giorni '+p.nome(f.testa.su)+' lascia la testa: adesso comanda '+p.nome(f.testa.chi)+'.']},
 allungo:{peso:f=>f.distacco&&f.distaccoPrima&&f.giorniInTesta>1&&f.distacco.punti-f.distaccoPrima.punti>=.25?47+Math.min(18,(f.distacco.punti-f.distaccoPrima.punti)*8):0,
  T:[(f,p)=>p.Nome(f.primo)+' allunga: adesso ha '+p.quanto(f.distacco)+' '+p.su(f.secondo)+'.',
     (f,p)=>'In testa scappa '+p.nome(f.primo)+': '+p.quanto(f.distacco)+' di vantaggio.',
     (f,p)=>f.distacco.punti>1&&p.Nome(f.primo)+' fa il vuoto: '+p.nome(f.secondo)+' è a '+p.quanto(f.distacco)+'.']},
 avvicina:{peso:f=>f.distacco&&f.distaccoPrima&&f.giorniInTesta>1&&f.distaccoPrima.punti-f.distacco.punti>=.2?46+Math.min(16,(f.distaccoPrima.punti-f.distacco.punti)*8):0,
  T:[(f,p)=>p.Nome(f.secondo)+' si fa sotto: '+p.a(f.primo)+' restano '+p.quanto(f.distacco)+' di vantaggio.',
     (f,p)=>'Si accorcia la distanza in testa: '+p.nome(f.secondo)+' è a '+p.quanto(f.distacco)+' '+p.da(f.primo)+'.',
     (f,p)=>p.Nome(f.secondo)+' rosicchia terreno: '+p.nome(f.primo)+' la vede arrivare.']},
 volata:{peso:f=>f.distacco&&f.distacco.punti<=.15&&f.i>0?41:0,
  T:[(f,p)=>'Testa a testa là davanti: tra '+p.nome(f.primo)+' e '+p.nome(f.secondo)+' ballano '+p.quanto(f.distacco)+'.',
     (f,p)=>p.Nome(f.secondo)+' è a un passo '+p.da(f.primo)+': '+p.quanto(f.distacco)+'.',
     (f,p)=>'Volata per il primo posto: '+p.nome(f.primo)+' è davanti di un soffio '+p.a(f.secondo)+'.']},
 regno:{peso:f=>f.giorniInTesta>=5&&(f.giorniInTesta%5===0)?49:0,
  T:[(f,p)=>p.Nome(f.primo)+' è in testa da '+numero(f.giorniInTesta)+' giorni di borsa.',
     (f,p)=>maiuscola(numero(f.giorniInTesta))+' giorni di fila al comando: '+p.nome(f.primo)+' non molla.']},

 // ---- sopra e sotto l'acqua
 tutteSopra:{peso:f=>f.i&&f.n>2&&f.sopra.length===f.n?(nuovo(f.sopraPrima,f.nPrima)?93:33):0,
  I:[f=>nuovo(f.sopraPrima,f.nPrima)&&'Tutte a galla! In questo momento battono tutte il mercato.',
     f=>nuovo(f.sopraPrima,f.nPrima)&&'Che spettacolo: '+numero(f.n)+' su '+numero(f.n)+' sopra l’acqua.',
     f=>nuovo(f.sopraPrima,f.nPrima)&&'Nessuna sott’acqua: l’indice è dietro a tutte.',
     (f,p)=>!nuovo(f.sopraPrima,f.nPrima)&&'Ancora tutte a galla, con '+p.nome(f.primo)+' davanti.'],
  S:[f=>nuovo(f.sopraPrima,f.nPrima)&&'Tutte in guadagno: nessuna sotto i soldi dell’inizio.',
     f=>nuovo(f.sopraPrima,f.nPrima)&&'Che spettacolo: '+numero(f.n)+' su '+numero(f.n)+' in guadagno.',
     (f,p)=>!nuovo(f.sopraPrima,f.nPrima)&&'Ancora tutte in guadagno, con '+p.nome(f.primo)+' davanti.']},
 tutteSotto:{peso:f=>f.i&&f.n>2&&f.sotto.length===f.n?(nuovo(f.sottoPrima,f.nPrima)?93:33):0,
  I:[(f,p)=>nuovo(f.sottoPrima,f.nPrima)&&f.dAcqua>.2&&'L’acqua sale di '+p.punti(f.dAcqua)+' e le sommerge tutte.',
     f=>nuovo(f.sottoPrima,f.nPrima)&&'Tutte sott’acqua: adesso il mercato è davanti a tutte.',
     f=>nuovo(f.sottoPrima,f.nPrima)&&'Non si salva nessuna: '+numero(f.n)+' su '+numero(f.n)+' sotto l’indice.',
     (f,p)=>!nuovo(f.sottoPrima,f.nPrima)&&'Ancora tutte sott’acqua: la più vicina all’indice è '+p.nome(f.primo)+', a '+p.punti(f.primo.g)+'.',
     (f,p)=>!nuovo(f.sottoPrima,f.nPrima)&&'Il mercato resta davanti a tutte. Prova a risalire '+p.nome(f.primo)+'.'],
  S:[(f,p)=>nuovo(f.sottoPrima,f.nPrima)&&'Tutte sott’acqua: nessuna ha più i '+p.inizio+' dell’inizio.',
     f=>nuovo(f.sottoPrima,f.nPrima)&&'Giornata nera: sono tutte in perdita.',
     (f,p)=>!nuovo(f.sottoPrima,f.nPrima)&&'Ancora tutte in perdita: chi perde meno è '+p.nome(f.primo)+'.']},
 solaSopra:{peso:f=>f.i&&f.n>2&&f.sopra.length===1?(f.sopraPrima!==1?90:36):0,
  I:[(f,p)=>f.sopraPrima>1&&f.dAcqua>.2&&'L’acqua sale di '+p.punti(f.dAcqua)+' e solo '+p.nome(f.sopra[0])+' resta a galla.',
     (f,p)=>f.sopraPrima>1&&'Resta a galla soltanto '+p.nome(f.sopra[0])+': le altre sono sotto l’indice.',
     (f,p)=>f.sopraPrima>1&&p.Nome(f.sopra[0])+' è rimasta sola sopra l’acqua.',
     (f,p)=>f.sopraPrima===0&&p.Nome(f.sopra[0])+' è la prima a tirare la testa fuori dall’acqua.',
     (f,p)=>f.sopraPrima===0&&'Una torna a respirare: '+p.nome(f.sopra[0])+' è sopra l’acqua.',
     (f,p)=>f.sopraPrima===1&&!f.emerse.length&&'Sopra l’acqua c’è ancora solo '+p.nome(f.sopra[0])+': le altre rincorrono.',
     (f,p)=>f.sopraPrima===1&&!f.emerse.length&&p.Nome(f.sopra[0])+' galleggia da sola, '+p.punti(f.sopra[0].g)+' sopra l’indice.',
     (f,p)=>f.sopraPrima===1&&f.emerse.length===1&&'Cambia chi sta a galla: adesso c’è solo '+p.nome(f.sopra[0])+'.'],
  S:[(f,p)=>f.sopraPrima>1&&'Resta in guadagno soltanto '+p.nome(f.sopra[0])+': le altre sono sott’acqua.',
     (f,p)=>f.sopraPrima>1&&p.Nome(f.sopra[0])+' è l’unica ancora in guadagno.',
     (f,p)=>f.sopraPrima===0&&p.Nome(f.sopra[0])+' è la prima a tornare in guadagno.',
     (f,p)=>f.sopraPrima===1&&!f.emerse.length&&'In guadagno c’è ancora solo '+p.nome(f.sopra[0])+'.',
     (f,p)=>f.sopraPrima===1&&f.emerse.length===1&&'Cambia chi sta a galla: adesso c’è solo '+p.nome(f.sopra[0])+'.']},
 solaSotto:{peso:f=>f.i&&f.n>2&&f.sotto.length===1&&f.sopra.length===f.n-1?(f.sottoPrima!==1?85:32):0,
  I:[(f,p)=>'Tutte a galla tranne '+p.nome(f.sotto[0])+'.',
     (f,p)=>f.sottoPrima>1&&'Sott’acqua è rimasta solo '+p.nome(f.sotto[0])+': le altre battono il mercato.',
     (f,p)=>f.sottoPrima===0&&'Va sotto solo '+p.nome(f.sotto[0])+': le altre restano a galla.',
     (f,p)=>f.sottoPrima===1&&p.Nome(f.sotto[0])+' è ancora l’unica sott’acqua, a '+p.punti(f.sotto[0].g)+' dall’indice.'],
  S:[(f,p)=>'Tutte in guadagno tranne '+p.nome(f.sotto[0])+'.',
     (f,p)=>'In perdita c’è solo '+p.nome(f.sotto[0])+': '+p.scarto(f.sotto[0])+' in meno dell’inizio.']},
 prima:{peso:f=>f.maiSopra.length===1&&f.sopra.length<f.n?89:0,
  I:[(f,p)=>'Prima volta sopra l’acqua per '+p.nome(f.maiSopra[0])+'!',
     (f,p)=>p.Nome(f.maiSopra[0])+' ce l’ha fatta: per la prima volta è davanti all’indice.'],
  S:[(f,p)=>'Prima volta in guadagno per '+p.nome(f.maiSopra[0])+'!']},
 emerge:{peso:f=>f.emerse.length===1?79:0,
  I:[(f,p)=>f.emerse[0].g>=.1&&p.Nome(f.emerse[0])+' torna a galla: adesso è '+p.punti(f.emerse[0].g)+' sopra l’indice.',
     (f,p)=>f.emerse[0].g<.1&&p.Nome(f.emerse[0])+' torna a galla per un soffio.',
     (f,p)=>p.Nome(f.emerse[0])+' risale: il mercato è di nuovo alle sue spalle.',
     (f,p)=>'Rieccola! '+p.Nome(f.emerse[0])+' rimette la testa fuori dall’acqua.',
     (f,p)=>p.Nome(f.emerse[0])+' rompe la superficie e passa davanti al mercato.',
     (f,p)=>f.dAcqua<-.15&&'L’acqua scende di '+p.punti(f.dAcqua)+' e '+p.nome(f.emerse[0])+' torna a galla.'],
  S:[(f,p)=>p.Nome(f.emerse[0])+' torna in guadagno.',
     (f,p)=>'Rieccola! '+p.Nome(f.emerse[0])+' è di nuovo sopra i soldi dell’inizio.',
     (f,p)=>p.Nome(f.emerse[0])+' riemerge: ha '+p.scarto(f.emerse[0])+' in più dell’inizio.']},
 emergono:{peso:f=>f.emerse.length>1&&f.sopra.length<f.n?80+Math.min(6,f.emerse.length):0,
  I:[(f,p)=>f.emerse.length<4&&'Risalgono in '+numero(f.emerse.length)+': '+p.lista(f.emerse)+' tornano sopra l’acqua.',
     (f,p)=>f.emerse.length<4&&'Boccata d’aria per '+p.lista(f.emerse)+': sono di nuovo davanti all’indice.',
     (f,p)=>f.emerse.length<4&&f.dAcqua<-.15&&'L’acqua scende di '+p.punti(f.dAcqua)+' e tornano a galla '+p.lista(f.emerse)+'.',
     f=>f.emerse.length>2&&'Ne tornano a galla '+numero(f.emerse.length)+', tutte insieme.'],
  S:[(f,p)=>f.emerse.length<4&&'Tornano in guadagno '+p.lista(f.emerse)+'.',
     (f,p)=>f.emerse.length<4&&'Boccata d’aria per '+p.lista(f.emerse)+': di nuovo sopra i soldi dell’inizio.']},
 affonda:{peso:f=>f.affondate.length===1?79:0,
  I:[(f,p)=>f.affondate[0].g<=-.1&&p.Nome(f.affondate[0])+' finisce sott’acqua: è '+p.punti(f.affondate[0].g)+' dietro l’indice.',
     (f,p)=>f.affondate[0].g>-.1&&p.Nome(f.affondate[0])+' finisce sott’acqua per un soffio.',
     (f,p)=>'Sotto il pelo dell’acqua '+p.nome(f.affondate[0])+': adesso rincorre l’indice.',
     (f,p)=>'Ahi, '+p.nome(f.affondate[0])+' va sotto: il mercato le passa davanti.',
     (f,p)=>f.dAcqua>.15&&'L’acqua sale di '+p.punti(f.dAcqua)+' e '+p.nome(f.affondate[0])+' non tiene il passo: va sotto.',
     (f,p)=>p.Nome(f.affondate[0])+' non resta a galla: adesso l’indice le è davanti.'],
  S:[(f,p)=>p.Nome(f.affondate[0])+' finisce in perdita: '+p.scarto(f.affondate[0])+' in meno dell’inizio.',
     (f,p)=>'Ahi, '+p.nome(f.affondate[0])+' va sotto i soldi dell’inizio.']},
 affondano:{peso:f=>f.affondate.length>1&&f.sotto.length<f.n?80+Math.min(6,f.affondate.length):0,
  I:[(f,p)=>f.affondate.length<4&&f.dAcqua>.15&&'L’acqua sale di '+p.punti(f.dAcqua)+' e vanno sotto '+p.lista(f.affondate)+'.',
     (f,p)=>f.affondate.length<4&&'Vanno giù in '+numero(f.affondate.length)+': '+p.lista(f.affondate)+' finiscono sotto l’indice.',
     (f,p)=>f.affondate.length<4&&f.dAcqua>.15&&'Il mercato accelera e lascia indietro '+p.lista(f.affondate)+'.',
     (f,p)=>f.affondate.length>2&&f.dAcqua>.15&&'L’acqua sale di '+p.punti(f.dAcqua)+' e ne manda sotto '+numero(f.affondate.length)+'.',
     f=>f.affondate.length>2&&'Ne finiscono sott’acqua '+numero(f.affondate.length)+' in un colpo solo.'],
  S:[(f,p)=>f.affondate.length<4&&'Finiscono in perdita '+p.lista(f.affondate)+'.',
     (f,p)=>f.affondate.length<4&&'Vanno giù in '+numero(f.affondate.length)+': '+p.lista(f.affondate)+' sono sotto i soldi dell’inizio.']},

 // ---- la classifica
 rimonta:{peso:f=>[...salgono(f)].some(([r,x])=>x.length>1&&r.posto>1)?73:0,
  T:[(f,p)=>{const [r,x]=rimonta(f);return p.Nome(r)+' ne supera '+numero(x.length)+' in un colpo solo e sale al '+p.posto(r.posto)+' posto.'},
     (f,p)=>{const [r,x]=rimonta(f);return 'Rimonta '+p.di(r)+': '+numero(x.length)+' sorpassi in un giorno, adesso è '+p.posta(r.posto)+'.'}]},
 sorpassi:{peso:f=>new Set(f.sorpassi.map(s=>s.chi)).size>1&&!f.testa?66:0,
  T:[(f,p)=>{const x=coppie(f);return x&&'Si rimescola la classifica: '+x.map(s=>p.nome(s.chi)+' supera '+p.nome(s.su)).join(', ')+'.'},
     (f,p)=>'Giornata di sorpassi: salgono '+p.lista([...salgono(f).keys()].slice(0,3))+'.',
     (f,p)=>{const x=coppie(f);return x&&'Sorpassi a ripetizione: '+x.map(s=>p.nome(s.chi)+' su '+p.nome(s.su)).join(', ')+'.'}]},
 sorpasso:{peso:f=>new Set(f.sorpassi.map(s=>s.chi)).size===1&&!f.testa?63:0,
  T:[(f,p)=>p.Nome(f.sorpassi[0].chi)+' supera '+p.nome(f.sorpassi[0].su)+' e sale al '+p.posto(f.sorpassi[0].chi.posto)+' posto.',
     (f,p)=>'Sorpasso! '+p.Nome(f.sorpassi[0].chi)+' si mette davanti '+p.a(f.sorpassi[0].su)+'.',
     (f,p)=>p.Nome(f.sorpassi[0].chi)+' infila '+p.nome(f.sorpassi[0].su)+': adesso è '+p.posta(f.sorpassi[0].chi.posto)+'.',
     (f,p)=>p.Nome(f.sorpassi[0].chi)+' guadagna un posto e lascia dietro '+p.nome(f.sorpassi[0].su)+'.',
     (f,p)=>p.Nome(f.sorpassi[0].chi)+' mette la freccia: '+p.nome(f.sorpassi[0].su)+' è alle spalle.',
     (f,p)=>'Cambio di posto: '+p.nome(f.sorpassi[0].chi)+' passa, '+p.nome(f.sorpassi[0].su)+' insegue.']},
 gruppo:{peso:f=>f.i&&f.n>2&&f.largo&&f.largo.punti<=.6?40:0,
  T:[(f,p)=>'Tutte in un fazzoletto: '+p.quanto(f.largo)+' tra la prima e l’ultima.',
     (f,p)=>'Gruppo compatto: dalla prima all’ultima ci sono '+p.quanto(f.largo)+'.']},
 fermi:{peso:f=>f.ordineDiFila>=3&&f.ordineDiFila%3===0?37:0,
  T:[(f,p)=>'Da '+numero(f.ordineDiFila)+' giorni nessuna cambia posto: '+p.nome(f.primo)+' sempre davanti.',
     f=>'Classifica bloccata da '+numero(f.ordineDiFila)+' giorni: nessun sorpasso.']},

 // ---- le onde: quanto si muovono il mercato e le concorrenti
 marea:{peso:f=>f.dAcqua>=forte?52+Math.min(24,f.dAcqua*7):0,
  I:[(f,p)=>'L’acqua sale di '+p.punti(f.dAcqua)+': bisogna nuotare forte.',
     (f,p)=>'Giornata forte per il mercato: l’acqua sale di '+p.punti(f.dAcqua)+'.',
     (f,p)=>'Sale la marea: l’indice guadagna '+p.punti(f.dAcqua)+' in un giorno.',
     (f,p)=>f.balzo&&f.balzo.d>f.dAcqua+.05&&'L’indice corre, ma '+p.nome(f.balzo)+' corre di più: '+p.mossa(f.balzo)+' in un giorno.',
     (f,p)=>f.balzo&&f.balzo.d<f.dAcqua-.05&&'L’acqua sale di '+p.punti(f.dAcqua)+': nessuna riesce a starle dietro.',
     (f,p)=>quante(f)>0&&quante(f)<f.n&&'Il mercato spinge, '+p.punti(f.dAcqua)+' in più: '+(quante(f)===1?'solo una su '+numero(f.n)+' fa meglio.':numero(quante(f))+' su '+numero(f.n)+' fanno meglio.')]},
 risacca:{peso:f=>f.dAcqua!==null&&f.dAcqua<=-forte?52+Math.min(24,-f.dAcqua*7):0,
  I:[(f,p)=>'L’acqua si abbassa di '+p.punti(f.dAcqua)+': giornata storta per il mercato.',
     (f,p)=>f.balzo&&f.balzo.d<-.05&&f.balzo.d>f.dAcqua+.05&&'Il mercato perde '+p.punti(f.dAcqua)+', '+p.nome(f.balzo)+' limita i danni.',
     (f,p)=>f.balzo&&f.balzo.d>.05&&'Il mercato perde '+p.punti(f.dAcqua)+', ma '+p.nome(f.balzo)+' sale lo stesso.',
     (f,p)=>'Bassa marea: l’indice lascia per strada '+p.punti(f.dAcqua)+'.',
     (f,p)=>quante(f)>1&&'Il mercato arretra di '+p.punti(f.dAcqua)+', ma '+(quante(f)===f.n?'tutte':numero(quante(f))+' su '+numero(f.n))+' fanno meglio.']},
 diFila:{peso:f=>f.acquaDiFila>=3?38+f.acquaDiFila:0,
  I:[f=>ORDINALI[f.acquaDiFila]&&maiuscola(ORDINALI[f.acquaDiFila])+'o giorno di fila in '+(f.acquaVerso>0?'salita':'discesa')+' per l’acqua.',
     (f,p)=>'L’acqua '+(f.acquaVerso>0?'sale':'scende')+' da '+numero(f.acquaDiFila)+' giorni, '+p.nome(f.primo)+' resta davanti.']},
 balzo:{peso:f=>f.balzo&&f.n>1&&f.balzo.d>=Math.max(.5,1.7*f.passo)&&f.balzo.d-f.gara.filter(r=>r!==f.balzo&&r.d!==null).reduce((m,r)=>Math.max(m,r.d),-9)>=.25?56+Math.min(26,f.balzo.d*6):0,
  T:[(f,p)=>'Che scatto '+p.nome(f.balzo)+': '+p.mossa(f.balzo)+' in più in un giorno solo.',
     (f,p)=>p.Nome(f.balzo)+' mette il turbo e guadagna '+p.mossa(f.balzo)+'.',
     (f,p)=>'La giornata è '+p.di(f.balzo)+': '+p.mossa(f.balzo)+' in più.',
     (f,p)=>'Vola '+p.nome(f.balzo)+': '+p.mossa(f.balzo)+' in un giorno.',
     (f,p)=>'Colpo di reni '+p.di(f.balzo)+': '+p.mossa(f.balzo)+' in più.',
     (f,p)=>p.Nome(f.balzo)+' cambia passo: '+p.mossa(f.balzo)+' in un giorno.']},
 tonfo:{peso:f=>f.tonfo&&f.n>1&&f.tonfo.d<=-Math.max(.5,1.7*f.passo)&&f.gara.filter(r=>r!==f.tonfo&&r.d!==null).reduce((m,r)=>Math.min(m,r.d),9)-f.tonfo.d>=.25?55+Math.min(26,-f.tonfo.d*6):0,
  T:[(f,p)=>'Giornataccia per '+p.nome(f.tonfo)+': '+p.mossa(f.tonfo)+' in meno.',
     (f,p)=>p.Nome(f.tonfo)+' scivola e perde '+p.mossa(f.tonfo)+' in un giorno.',
     (f,p)=>'Frena '+p.nome(f.tonfo)+', che lascia per strada '+p.mossa(f.tonfo)+'.',
     (f,p)=>'Scivolone '+p.di(f.tonfo)+': '+p.mossa(f.tonfo)+' in meno.',
     (f,p)=>'Passo falso '+p.di(f.tonfo)+', che perde '+p.mossa(f.tonfo)+'.']},
 record:{peso:f=>f.record.length?39+(f.record[0]===f.primo?4:0):0,
  T:[(f,p)=>p.Nome(f.record[0])+' tocca il suo punto più alto: '+p.valore(f.record[0])+'.',
     (f,p)=>'Mai così in alto '+p.nome(f.record[0])+': '+p.valore(f.record[0])+'.',
     (f,p)=>f.record.length>2&&'Primato personale per '+p.lista(f.record.slice(0,3))+'.']},
 minimi:{peso:f=>f.minimi.length?38:0,
  T:[(f,p)=>'Punto più basso finora per '+p.nome(f.minimi.at(-1))+': '+p.valore(f.minimi.at(-1))+'.',
     (f,p)=>'Mai così in basso '+p.nome(f.minimi.at(-1))+': '+p.valore(f.minimi.at(-1))+'.']},
 calma:{peso:f=>f.i&&Math.max(Math.abs(f.dAcqua||0),...f.gara.map(r=>Math.abs(r.d||0)))<=.25?35:0,
  T:[(f,p)=>'Mare calmo: nessuna si muove più di '+p.mossa([...f.gara].sort((a,b)=>Math.abs(b.d||0)-Math.abs(a.d||0))[0])+'.',
     f=>f.stessoOrdine&&'Giornata piatta: si rema piano e le posizioni non cambiano.',
     (f,p)=>'Giornata tranquilla, '+p.nome(f.primo)+' resta davanti.']},

 // ---- le mosse delle AI (l'app riceve solo le ultime: se non ci sono, si tace)
 mossa:{peso:f=>f.i&&mosseAi(f).length===1?43:0,
  T:[(f,p)=>{const m=mosseAi(f)[0];return m.compra.length&&!m.vendi.length&&'Mossa '+p.di(m.r)+': compra '+elenco(m.compra.slice(0,2))+'.'},
     (f,p)=>{const m=mosseAi(f)[0];return m.compra.length&&m.vendi.length&&p.Nome(m.r)+' vende '+m.vendi[0]+' e compra '+m.compra[0]+'.'},
     (f,p)=>{const m=mosseAi(f)[0];return m.compra.length&&m.vendi.length&&'Ai box '+p.nome(m.r)+': fuori '+m.vendi[0]+', dentro '+m.compra[0]+'.'},
     (f,p)=>{const m=mosseAi(f)[0];return m.vendi.length&&!m.compra.length&&p.Nome(m.r)+' alleggerisce: vende '+elenco(m.vendi.slice(0,2))+'.'}]},
 mosse:{peso:f=>f.i&&mosseAi(f).length>1?42:0,
  T:[(f,p)=>'Giornata di mosse: ritoccano il conto '+p.lista(mosseAi(f).map(m=>m.r).slice(0,4))+'.',
     (f,p)=>'Cambi di titoli per '+p.lista(mosseAi(f).map(m=>m.r).slice(0,4))+'.']},

 // ---- il calendario e la Scimmia
 mese:{peso:f=>f.meseNuovo?54:0,
  T:[(f,p)=>'Si entra in '+p.mese(f.giorno)+': in testa c’è '+p.nome(f.primo)+'.',
     (f,p)=>'Primo giorno di borsa di '+p.mese(f.giorno)+': comanda '+p.nome(f.primo)+'.',
     (f,p)=>'Comincia '+p.mese(f.giorno)+' e davanti c’è '+p.nome(f.primo)+', '+p.valore(f.primo)+'.']},
 tondo:{peso:f=>f.i>0&&(f.i+1)%50===0?61:0,
  T:[(f,p)=>'Giorno numero '+(f.i+1)+' di gara: in testa '+p.nome(f.primo)+'.',
     (f,p)=>(f.i+1)+' giorni di borsa alle spalle: comanda '+p.nome(f.primo)+' con '+p.valore(f.primo)+'.']},
 scimmia:{peso:f=>f.i&&f.primo?.c.tipo==='casuale'?31:f.i&&f.fuori[0]?.c.tipo==='casuale'&&f.fuori[0].euro>f.primo.euro+.5?34:0,
  I:[()=>'Davanti a tutte c’è la Scimmia, che gioca a caso.',
     ()=>'La Scimmia tira a caso e per ora le mette tutte in fila.'],
  S:[()=>'La Scimmia, fuori gara, ha più soldi di tutte: è fortuna.',
     ()=>'Fuori gara c’è la Scimmia, che gioca a caso e ha più soldi di tutte.']},

 // ---- quando non succede niente di speciale: come stanno le cose
 stato:{peso:()=>12,
  T:[(f,p)=>f.secondo&&p.Nome(f.primo)+' guida, '+p.nome(f.secondo)+' insegue a '+p.quanto(f.distacco)+'.',
     (f,p)=>f.ultimo&&f.giorniInTesta>1&&'Sempre '+p.nome(f.primo)+' davanti, in coda c’è '+p.nome(f.ultimo)+'.',
     (f,p)=>f.ultimo&&p.Nome(f.ultimo)+' è ultima, a '+p.quanto(f.largo)+' dalla prima.',
     (f,p)=>f.gara.length>3&&'Le prime tre: '+p.lista(f.gara.slice(0,3))+'.',
     (f,p)=>'Comanda '+p.nome(f.primo)+' con '+p.valore(f.primo)+'.'],
  I:[(f,p)=>f.sopra.length>1&&f.sotto.length&&maiuscola(numero(f.sopra.length))+' su '+numero(f.n)+' battono il mercato, '+p.nome(f.primo)+' davanti a tutte.',
     (f,p)=>f.stessoOrdine&&Math.abs(f.dAcqua)>=.1&&'L’acqua '+(f.dAcqua>0?'sale':'scende')+' di '+p.punti(f.dAcqua)+', l’ordine non cambia.',
     (f,p)=>f.sopra.length>1&&f.sopra.length<4&&'A galla ci sono '+p.lista(f.sopra)+'.'],
  S:[(f,p)=>f.secondo&&'Davanti '+p.nome(f.primo)+' con '+p.valore(f.primo)+', '+p.nome(f.secondo)+' è a '+p.quanto(f.distacco)+'.']},
};
const rimonta=f=>[...salgono(f)].filter(([r,x])=>x.length>1&&r.posto>1).sort((a,b)=>b[1].length-a[1].length)[0];
/** Due sorpassi che non ripetono nessun nome: «Grok supera Claude, Gemini supera la Scimmia». */
function coppie(f){const visti=new Set(),out=[];for(const s of f.sorpassi)if(!visti.has(s.chi)&&!visti.has(s.su)){visti.add(s.chi);visti.add(s.su);out.push(s)}return out.length>1?out.slice(0,2):null}
/** Quante, quel giorno, sono andate meglio dell'indice. */
const quante=f=>f.gara.filter(r=>r.d!==null&&r.d>f.dAcqua+.005).length;
const mosseAi=f=>f.mosse.filter(m=>m.r.c.tipo==='ai');

/** Quanti modelli di frase ci sono in tutto. */
export const quantiModelli=Object.values(SITUAZIONI).reduce((n,s)=>n+(s.I?.length||0)+(s.S?.length||0)+(s.T?.length||0),0);

/**
 * La telecronaca di tutta la corsa: per ogni giorno {i, giorno, testo, peso, modello}.
 * Si calcola dal primo giorno in avanti, così la frase di un giorno passato non cambia quando ne arrivano di nuovi.
 */
export function telecronaca(corsa){
 const nomi=corsa.conti.filter(c=>!c.articolo).map(c=>c.nome),p=parole(corsa),tot=corsa.giorni.length,usati=new Map(),recenti=[],out=[],prime=new Set();let regno=0,somma=0,quanti=0;
 corsa.fatti.forEach((base,i)=>{
  for(const r of base.gara)if(r.d!==null){somma+=Math.abs(r.d);quanti++}
  const f={...base,tot,passo:quanti?somma/quanti:0,fine:i===tot-1,alle:corsa.provvisorio,regno,giaPrima:!!base.testa&&prime.has(base.testa.chi.c),meseNuovo:i>0&&base.giorno.slice(0,7)!==corsa.giorni[i-1].slice(0,7)};
  regno=base.giorniInTesta;if(base.primo)prime.add(base.primo.c);
  let scelta=null;
  const candidate=Object.entries(SITUAZIONI).map(([nome,s],k)=>{const peso=s.peso(f)||0;return {nome,s,k,peso,punti:peso-(recenti[0]===nome?30:recenti[1]===nome?14:recenti[2]===nome?7:0)}}).filter(x=>x.peso>0).sort((a,b)=>b.punti-a.punti||b.peso-a.peso||a.k-b.k);
  for(const giro of [1,0]){
   for(const x of candidate){
    const modelli=[...(x.s.T||[]).map((t,k)=>['T'+k,t]),...((p.soldi?x.s.S:x.s.I)||[]).map((t,k)=>[(p.soldi?'S':'I')+k,t])]
     .map(([k,t])=>({modello:x.nome+'.'+k,testo:t(f,p)})).filter(m=>m.testo&&m.testo.length<=LUNGA&&m.testo!==out[i-1]?.testo&&m.modello!==out[i-1]?.modello)
     // prima i modelli che non si sentono da più tempo; a pari merito decide l'impronta del giorno
     .map(m=>({...m,ricca:Math.abs(f.dAcqua||0)>=.8&&/^L’acqua (sale|scende)/.test(m.testo)?1:0,ultimo:usati.has(m.modello)?i-usati.get(m.modello):999,caso:impronta(corsa.id+corsa.nome+f.giorno+m.modello)}));
    const freschi=modelli.filter(m=>m.ultimo>(giro?6:0));if(!freschi.length)continue;
    const eta=m=>Math.min(m.ultimo,40)+m.ricca*50,meglio=Math.max(...freschi.map(eta));
    scelta={...freschi.filter(m=>eta(m)===meglio).sort((a,b)=>a.caso-b.caso)[0],peso:x.peso,nome:x.nome};break;
   }
   if(scelta)break;
  }
  scelta||={modello:'vuoto',testo:'In testa '+p.nome(f.primo)+'.',peso:1,nome:'stato'};
  usati.set(scelta.modello,i);recenti.unshift(scelta.nome);recenti.length=Math.min(3,recenti.length);
  out.push({i,giorno:f.giorno,testo:scelta.testo,peso:scelta.peso,modello:scelta.modello,nomi});
 });
 return out;
}

/** «17 dicembre: l’acqua sale di 2,9 punti…»: la frase con la sua data davanti. Se la frase ha già i due punti, la data si chiude con un punto. */
export function conData(b){
 const d=date(b.giorno,'long').split(' ').slice(1).join(' ');if(b.testo.includes(':'))return d+'. '+b.testo;
 return d+': '+(b.nomi.some(n=>b.testo.startsWith(n+' '))?b.testo:b.testo.charAt(0).toLowerCase()+b.testo.slice(1));
}

/**
 * Quali frasi mostrare se si corre in fretta: le più importanti, distanti almeno `ogni` giorni una dall'altra (la prima e l'ultima sempre).
 * Restituisce gli indici dei giorni, in ordine.
 */
export function copione(battute,ogni){
 const n=battute.length;if(n<3||ogni<=1)return battute.map((_,i)=>i);
 const scelti=[0,n-1],libero=i=>scelti.every(j=>Math.abs(i-j)>=ogni);
 for(const b of [...battute].sort((a,b)=>b.peso-a.peso||a.i-b.i))if(libero(b.i))scelti.push(b.i);
 return scelti.sort((a,b)=>a-b);
}

/** Come va letta ad alta voce: i segni diventano parole. */
export function perVoce(t){
 return String(t).replace(/−\s?(?=\d)/g,'meno ').replace(/\+\s?(?=\d)/g,'più ').replace(/(\d)\s?%/g,'$1 per cento').replace(/(\d)\s?€/g,'$1 euro').replace(/[«»]/g,'').replace(/\bGPT\b/g,'Gi Pi Ti').replace(/\b30k\b/g,'trentamila').replace(/\b3k\b/g,'tremila').replace(/’/g,'\'');
}
