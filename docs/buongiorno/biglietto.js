// Il modello «Biglietto del treno»: la cartolina diventa un vecchio biglietto ferroviario di cartoncino, di una compagnia inventata.
// L'hanno disegnato le AI in una gara giudicata da due giurie alla cieca (31 dicembre 2026): primo Claude, secondo GPT, e poi tutti e due corretti con le
// osservazioni della giuria. Nell'app escono un giorno per uno. I disegni stanno in biglietto-claude.js e biglietto-gpt.js e si caricano solo quando servono.
import {cardWords} from './papa.js';
import {giorniSpeciali} from './locale.js';

const NOMI={claude:'Claude',gpt:'GPT'},W=1080,H=1350;
const CARATTERI=['400 48px Lora','600 48px Lora','700 48px Lora','italic 400 48px Lora','italic 600 48px Lora','400 48px Playball'];
const giornoDellAnno=iso=>Math.round((Date.parse(iso)-Date.parse(iso.slice(0,4)+'-01-01'))/864e5)+1;
/** Di chi è il biglietto di quel giorno: nei giorni dispari dell'anno Claude, nei pari GPT. Mattina e sera dello stesso giorno sono dello stesso autore. */
export const autoreDi=iso=>giornoDellAnno(iso)%2?'claude':'gpt';

// Dove porta il treno quando la cartolina è per tutti: nei giorni di festa si va con l'augurio, gli altri con il giorno della settimana.
const METE={'01-01':{mattina:'UN ANNO FELICE'},'01-06':{mattina:'UNA CALZA PIENA'},pasqua:{mattina:'UNA PASQUA SERENA'},pasquetta:{mattina:'UNA BELLA GITA'},
 '08-15':{mattina:'UN POSTO AL FRESCO'},'12-24':{mattina:'UNA VIGILIA SERENA',sera:'UN NATALE SERENO'},'12-25':{mattina:'UN NATALE SERENO'},'12-31':{sera:'UN ANNO FELICE'}};
const SETTIMANA=['UNA BUONA DOMENICA','UNA BUONA SETTIMANA','UNA BUONA GIORNATA','UNA BUONA GIORNATA','UNA BELLA GIORNATA','UN BUON FINE SETTIMANA','UN SABATO TRANQUILLO'];
function meta(d,dedication){
 const per=/^Per (.+?)\s*♥?$/.exec(dedication||'');if(per)return per[1].toLocaleUpperCase('it-IT');
 const normale=/^buon(giorno|asera|anotte)$/i.test(d.saluto||''),festa=!normale&&giorniSpeciali(d.data).map(k=>METE[k]?.[d.momento]).find(Boolean);
 if(festa)return festa;
 if(d.momento==='sera')return /^buonasera$/i.test(d.saluto||'')?'UNA SERATA SERENA':'UNA NOTTE SERENA';
 return /domenica/i.test(d.saluto||'')?'UN GIORNO DI RIPOSO':SETTIMANA[new Date(d.data+'T12:00:00Z').getUTCDay()];
}

const bello=t=>String(t||'').replace(/'/g,'’');                              // l'apostrofo curvo, come nelle frasi
/** Dai dati della cartolina (gli stessi di drawCard) a quello che c'è scritto sul biglietto. Quello che manca resta vuoto e il disegno si ricompone. */
export function datiBiglietto({d,img=null,message='',dedication='',signature='',contrast=false}){
 const t=cardWords(d),sera=d.momento==='sera',f=t.forecast,[anno,mese,giorno]=d.data.split('-');
 const scritto=bello(message).replace(/[ \t]+\n/g,'\n').replace(/\n{2,}/g,'\n').trim(),firmato=/^([\s\S]+?)\n— ([^\n]+)$/.exec(scritto);
 const gradi=[f?.min,f?.max].every(v=>v!=null)?f.min+'° / '+f.max+'°':'';
 return {saluto:d.saluto,data:t.date,giorno,mese:'GEN FEB MAR APR MAG GIU LUG AGO SET OTT NOV DIC'.split(' ')[mese-1],anno,ora:sera?'20:30':'7:30',
  da:(d.meteo?.citta||'').toLocaleUpperCase('it-IT'),a:meta(d,dedication),tempo:f?(sera?'Domani: ':'')+[f.descrizione?.toLocaleLowerCase('it-IT'),gradi].filter(Boolean).join(' • '):'',
  santo:bello(t.saint),frase:firmato?firmato[1]:scritto,autore:firmato?firmato[2]:'',nato:bello(t.name),natoRiga:bello(t.bio),firma:bello(signature),classe:'1ª',feriale:feriale(d.data),serie:String(giornoDellAnno(d.data)).padStart(3,'0')+' '+anno.slice(2),
  sera,foto:img,contrasto:contrast};
}

// I giorni festivi veri, quando sull'orario non ci sono i martelletti dei «feriali» (dal 2026 è festa anche il 4 ottobre, San Francesco).
const FESTIVI=['01-01','01-06','pasqua','pasquetta','04-25','05-01','06-02','08-15','10-04','11-01','12-08','12-25','12-26'];
const feriale=iso=>new Date(iso+'T12:00:00Z').getUTCDay()>0&&!giorniSpeciali(iso).some(k=>FESTIVI.includes(k));

const FAMIGLIE={Lora:'"Lora",Georgia,"Times New Roman",serif',Playball:'"Playball",Georgia,serif'};
/**
 * La funzione che scrive tutti i testi del biglietto: dentro il riquadro {x,y,w,h}, a capo da sola, rispetta i \n, rimpicciolisce finché ci sta.
 * registro: per le prove, l'elenco delle scritte {s, corpo, dentro, decoro, posti}. posti: per ogni riga i quattro angoli, in punti della cartolina.
 * decoro: le scritte che sono disegno e non si devono leggere (sulla macchina, in tondo sul timbro).
 */
export function creaTesto(g,registro=null){
 return (stringa,{x,y,w,h},massimo,{font='Lora',colore='#222',allinea='left',peso=400,corsivo=false,minimo=12,decoro=false}={})=>{
  const s=String(stringa??'').trim();if(!s)return {dimensione:0,righe:0,basso:y};
  g.save();let n=massimo,righe=[],largo=0;
  for(;;n--){
   g.font=(corsivo?'italic ':'')+peso+' '+n+'px '+(FAMIGLIE[font]||font);righe=[];
   for(const par of s.split('\n')){let riga='';for(const p of par.split(/\s+/)){const q=riga?riga+' '+p:p;if(riga&&g.measureText(q).width>w){righe.push(riga);riga=p}else riga=q}righe.push(riga)}
   largo=Math.max(...righe.map(r=>g.measureText(r).width));if((largo<=w+.5&&righe.length*n*1.22<=h+.5)||n<=minimo)break;
  }
  const passo=n*1.22,alto=y+(h-righe.length*passo)/2;
  g.fillStyle=colore;g.textAlign=allinea;g.textBaseline='alphabetic';
  righe.forEach((r,i)=>g.fillText(r,allinea==='center'?x+w/2:allinea==='right'?x+w:x,alto+passo*(i+.5)+n*.34));
  if(registro){
   const m=g.getTransform(),k=g.canvas.width/W,punto=(a,b)=>[(m.a*a+m.c*b+m.e)/k,(m.b*a+m.d*b+m.f)/k];
   registro.push({s,corpo:n,decoro,dentro:largo<=w+1&&righe.length*passo<=h+1,schiacciata:Math.hypot(m.a,m.b)/Math.hypot(m.c,m.d),
    posti:righe.map((r,i)=>{const l=g.measureText(r).width,x0=allinea==='center'?x+(w-l)/2:allinea==='right'?x+w-l:x,b=alto+passo*(i+.5)+n*.34;return [punto(x0,b-n*.7),punto(x0+l,b-n*.7),punto(x0+l,b+n*.14),punto(x0,b+n*.14)]})});
  }
  g.restore();
  return {dimensione:n,righe:righe.length,basso:alto+righe.length*passo};
 };
}

// Le parole che non stanno bene in fondo a una riga: vanno a capo con quella dopo («San / Corrado», «la / luna»).
const LEGA=/^(san|sant[aeio]|beat[aeio]|e|ed|o|a|ad|di|d[aei]|de[li]|dell[aeo]|al|alla|in|nel|nella|con|su|per|tra|fra|il|lo|la|i|gli|le|un|una|che|non|si|ci|se|•|—)$/i;
/**
 * Divide [[parola, larghezza], …] in righe: quante ne servono per stare in «cap», oppure «quante». Le righe vengono pari e si va a capo dove si respira.
 * Restituisce {righe, larga (la più lunga), voto (più basso = si legge meglio)}.
 */
export function aRighe(parole,spazio,cap=Infinity,quante=0){
 const n=parole.length,fin=[0];for(const [,l] of parole)fin.push(fin[fin.length-1]+l+spazio);
 const lunga=(i,j)=>fin[j]-fin[i]-spazio;let servono=1;for(let i=0,j=1;j<=n;j++)if(j-i>1&&lunga(i,j)>cap){servono++;i=j-1}
 const L=Math.min(n,Math.max(servono,quante)),media=lunga(0,n)/L,passi=[];let meglio=Array(n+1).fill(Infinity);meglio[0]=0;
 for(let k=1;k<=L;k++){
  const ora=Array(n+1).fill(Infinity),da=Array(n+1).fill(0);
  for(let j=k;j<=n;j++)for(let i=k-1;i<j;i++){
   const l=lunga(i,j);if(meglio[i]===Infinity||(l>cap&&j-i>1))continue;
   const q=l/media-1,ultima=parole[j-1][0];let c=meglio[i]+q*q-.015*(L-k)*q;
   if(k<L)c+=LEGA.test(ultima)?.14:/[.!?;:…»]$/.test(ultima)?-.05:/,$/.test(ultima)?-.035:0;
   if(j-i===1&&q<-.5)c+=.08;
   if(c<ora[j]){ora[j]=c;da[j]=i}
  }
  meglio=ora;passi.push(da);
 }
 const righe=[];let larga=0;for(let k=L,j=n;k>0;k--){const i=passi[k-1][j];righe.unshift(parole.slice(i,j).map(p=>p[0]).join(' '));larga=Math.max(larga,lunga(i,j));j=i}
 return {righe,larga,voto:meglio[n]/L};
}
/** La frase con gli a capo già scelti per un riquadro w × h: grande più che si può, ma non a costo di righe spezzate male. I versi restano com'erano. */
export function spezza(g,frase,{w,h,max,min,peso=600,passo=1.3}){
 g.save();g.font=peso+' 100px '+FAMIGLIE.Lora;const largo=t=>g.measureText(t).width/100,spazio=largo('a a')-largo('aa'),versi=frase.split('\n');
 let esito=frase;
 if(versi.length>1){
  // un verso che non ci sta nemmeno al corpo più piccolo si divide, gli altri no
  if(versi.some(r=>largo(r)*min>w))esito=versi.map(r=>largo(r)*min>w?aRighe(r.split(/\s+/).map(p=>[p,largo(p)]),spazio,w/min).righe.join('\n'):r).join('\n');
 }else{
  const parole=frase.split(/\s+/).map(p=>[p,largo(p)]);let migliore=-1;
  for(let L=1;L<=Math.min(12,parole.length);L++){
   const {righe,larga,voto}=aRighe(parole,spazio,Infinity,L),corpo=Math.min(max,h/(L*passo),w/larga),punti=corpo*(1-2*voto);
   if(corpo>=min*.98&&punti>migliore){migliore=punti;esito=righe.join('\n')}
  }
  if(migliore<0)esito=aRighe(parole,spazio,w/min).righe.join('\n');
 }
 g.restore();return esito;
}

/** Il disegno di GPT ha gli spazi fissi: con un testo scritto a mano molto lungo si usa quello di Claude, che si ricompone. */
export const regge=(chi,v)=>chi!=='gpt'||(v.frase.length<=300&&v.frase.split('\n').length<=6&&!v.frase.split('\n').some(r=>v.frase.includes('\n')&&r.length>60));

/**
 * Prepara il biglietto di quel giorno: una funzione (tela, dati di drawCard, {foro, registro}) che lo disegna subito e dice dove stanno foro e fumaiolo (serve
 * al video), con {chi, nome} dell'autore. Aspetta i caratteri, se no al primo disegno esce quello di riserva. null se i file non arrivano: la cartolina torna
 * quella di sempre.
 */
export async function caricaBiglietto(dati){
 const suo=autoreDi(dati.d.data),altro=suo==='claude'?'gpt':'claude',v=datiBiglietto(dati),turno=regge(suo,v)?[suo,altro]:[altro,suo];
 const rare=v.nato+v.santo+v.a,attesa=Promise.race([Promise.all([...CARATTERI.map(f=>document.fonts.load(f,'Aàª°').catch(()=>{})),document.fonts.load('700 48px Lora',rare).catch(()=>{})]),new Promise(r=>setTimeout(r,3000))]);
 for(const chi of turno)try{
  const {drawBiglietto}=await import('./biglietto-'+chi+'.js');await attesa;
  return Object.assign((tela,ora,{foro=true,registro=null}={})=>{
   const g=tela.getContext('2d'),v=datiBiglietto(ora);g.save();g.setTransform(tela.width/W,0,0,tela.height/H,0,0);g.clearRect(0,0,W,H);
   try{return drawBiglietto(g,{...v,foro,testo:creaTesto(g,registro)})}finally{g.restore()}
  },{chi,nome:NOMI[chi]});
 }catch(e){console.warn('biglietto: il disegno di '+NOMI[chi]+' non arriva',e)}
 return null;
}
