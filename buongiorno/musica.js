// La musichetta del video: un carillon e pochi strumenti finti, suonati qui, un numero dopo l'altro. Niente registrazioni e niente da scaricare:
// lo stesso brano dà lo stesso suono, campione per campione, su ogni telefono, e si può misurare anche senza browser (tests/prova_musica.mjs).
// I brani sono in musica-brani.js. Si carica solo quando si tocca «Fai un video»: chi lo mette nel file è video.js.
import {BRANI} from './musica-brani.js';
import {giorniSpeciali} from './locale.js';

export const FREQUENZA=48000;
/** Volume percepito di tutti i brani (LUFS, norma ITU-R BS.1770: è quello che si usa per i video sul telefono) e picco massimo (dB). */
export const VOLUME=-16,PICCO=-2;
const SR=FREQUENZA,TAU=Math.PI*2,INIZIO=.05;                                   // la prima nota arriva dopo cinque centesimi di secondo

// ---- Leggere le note
const SCALA={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export const altezza=n=>{const [,l,s,o]=/^([A-G])([#b]?)(\d)$/.exec(n);return SCALA[l]+(s==='#'?1:s==='b'?-1:0)+12*(+o+1)};
/** Una voce scritta come in musica-brani.js → [{t, d, m:[altezze], sgrana}], in sedicesimi. */
export function leggi(testo,su=0){
 const out=[];let t=0,d=4;
 for(const x of testo.split(/\s+/)){
  if(!x||x==='|')continue;
  if(/^[\d.]/.test(x)){const [a,b=1]=x.split('/');d=a/b;continue}
  if(x!=='-')out.push({t,d,m:x.replace('~','').split('+').map(n=>altezza(n)+su),sgrana:x[0]==='~'});
  t+=d;
 }
 return out;
}
/** Da sedicesimi a secondi, con il rallentando della fine. */
export function orologio(b){
 const u=15/b.tempo,fine=Math.max(...b.voci.flatMap(v=>leggi(v[3]).map(n=>n.t+n.d))),[da,quanto]=b.rall||[fine,1],lungo=Math.max(1,fine-da);
 return t=>INIZIO+u*(t<=da?t:t+(quanto-1)*(t-da)**2/(2*lungo));
}
/** Ogni quanti sedicesimi cade un accento: due per battuta nei tempi larghi e in quelli a tre ottavi per movimento, uno solo nei valzer (accento in musica-brani.js). */
const accento=b=>b.accento||{12:6,16:8,18:6,24:6}[b.battuta]||b.battuta;
/** I momenti, in secondi, in cui cade ogni ottavo del brano: servono a far entrare i riquadri a tempo (scena.js). */
export function battiti(chiave,fino=6){
 const b=BRANI[chiave];if(!b)return[];
 const s=orologio(b),a=accento(b),out=[];for(let t=b.levata%2;s(t)<=fino;t+=2)out.push({t:s(t),forte:(t-b.levata)%a===0});
 return out;
}

// ---- Gli strumenti. Ognuno scrive una nota dentro «v» (la voce, un canale solo), dal campione «da».
const caso=seme=>{let h=seme>>>0;return()=>{h=h+0x6D2B79F5|0;let v=Math.imul(h^h>>>15,1|h);v=v+Math.imul(v^v>>>7,61|v)^v;return((v^v>>>14)>>>0)/2147483648-1}};
const HZ=m=>440*2**((m-69)/12);
/**
 * Lamelle e campane: poche onde semplici che si spengono ognuna per conto suo. modi: [rapporto con la nota, forza, secondi per spegnersi (−60 dB)].
 * morbido: secondi dell'attacco. fine: da questo secondo in poi la lamella è fermata (si spegne in «coda» secondi).
 */
function lamella(v,da,f,forza,modi,{morbido=.002,fine=9,coda=.25}={}){
 const A=Math.max(1,morbido*SR|0),F=fine*SR|0,smorza=10**(-3/(coda*SR));
 for(const [r,a,t60] of modi){
  const w=TAU*f*r/SR;if(w>TAU*.42)continue;                                   // sopra i 20 kHz non si sente niente
  const n=Math.min(v.length-da,F+coda*1.1*SR|0,t60*1.15*SR|0);let ro=10**(-3/(t60*SR)),k=2*ro*Math.cos(w),q=ro*ro,y1=0,y2=-Math.sin(w)/ro*forza*a;
  for(let i=0;i<n;i++){
   if(i===F){ro*=smorza;k=2*ro*Math.cos(w);q=ro*ro}
   const y=k*y1-q*y2;y2=y1;y1=y;v[da+i]+=i<A?y*(.5-.5*Math.cos(Math.PI*i/A)):y;
  }
 }
}
/**
 * Corda pizzicata (Karplus-Strong): la forma della corda nel momento in cui il dito la lascia gira in un anello lungo quanto l'onda, e a ogni giro
 * perde un po' di voce, prima gli acuti. taglio: quanto è morbido il dito (Hz). dove: dove si pizzica, in frazioni di corda. soffio: quanto rumore c'è.
 */
function corda(v,da,f,forza,{t60=2.4,taglio=800,dove=.2,soffio=.18,acuti=.5,fine=9,coda=.12,seme=1}={}){
 const giro=SR/f,S=acuti,N=Math.floor(giro-S-.12),resto=giro-S-N,c=(1-resto)/(1+resto),linea=new Float64Array(N),r=caso(seme),k=Math.exp(-TAU*taglio/SR),passo=Math.max(1,Math.round(N*dove));
 let p=0,q=0,w=0,media=0,e=0;
 for(let i=-2*N;i<N;i++){const g=(i+2*N)%N,x=(g===0?1:g===passo?-1:0)*Math.sqrt(N)+r()*soffio*2;p=p*k+x*(1-k);q=q*k+p*(1-k);w=w*k+q*(1-k);if(i>=0){linea[i]=w;media+=w/N}}
 for(let i=0;i<N;i++){linea[i]-=media;e+=linea[i]**2}
 const g=forza*.3/Math.sqrt(e/N+1e-12);for(let i=0;i<N;i++)linea[i]*=g;
 const tieni=10**(-3*giro/(t60*SR)),F=fine*SR|0,n=Math.min(v.length-da,F+coda*1.3*SR|0,t60*1.1*SR|0),smorza=10**(-3/(coda*SR));let x1=0,a1=0,b1=0,j=0,vol=1;
 for(let i=0;i<n;i++){
  const x=linea[j],l=(1-S)*x+S*x1,y=c*l+a1-c*b1;x1=x;a1=l;b1=y;linea[j]=y*tieni;if(++j===N)j=0;
  if(i>F)vol*=smorza;v[da+i]+=(i<96?.5-.5*Math.cos(Math.PI*i/96):1)*vol*x;
 }
}
/** Il colpetto del meccanismo o del martelletto: un soffio brevissimo. */
function tocco(v,da,forza,taglio,lungo,seme){const r=caso(seme),k=Math.exp(-TAU*taglio/SR),n=Math.min(v.length-da,lungo*5*SR|0);let p=0,q=0;for(let i=0;i<n;i++){p=p*k+r()*(1-k);q=q*k+p*(1-k);v[da+i]+=(p-q)*forza*4*Math.exp(-i/(lungo*SR))*Math.min(1,i/24)}}
/** Archi: un'onda ricca letta da tre strumenti appena scordati tra loro, con un vibrato che arriva dopo; entrano e se ne vanno piano. */
const onde=new Map();
function onda(f){
 const k=Math.round(12*Math.log2(f/440)/2);if(onde.has(k))return onde.get(k);
 const T=new Float32Array(2049);let e=0;
 for(let h=1;h<=30&&h*f<9500;h++){const a=1/h/(1+(h*f/3000)**2)*(1+.5*Math.exp(-(((h*f-480)/260)**2)));for(let i=0;i<2048;i++)T[i]+=a*Math.sin(TAU*h*i/2048+h*h*.7)}
 for(let i=0;i<2048;i++)e+=T[i]**2;e=Math.sqrt(e/2048);for(let i=0;i<2048;i++)T[i]/=e;T[2048]=T[0];onde.set(k,T);return T;
}
function archi(v,da,f,forza,{fine=1,sale=.09,coda=.28,seme=1}={}){
 const T=onda(f),n=Math.min(v.length-da,(fine+coda)*SR|0),A=Math.min(sale,fine*.6)*SR,F=fine*SR,C=coda*SR,r=caso(seme);
 for(const [cent,a] of [[-5,.36],[0,.4],[6,.34]]){
  let fase=(r()*.5+.5)*2048;const passo=f*2**(cent/1200)*2048/SR,vw=TAU*(5.1+r()*.25)/SR,vf=r()*3;
  for(let i=0;i<n;i++){
   const e=(i<A?.5-.5*Math.cos(Math.PI*i/A):1)*(i>F?.5+.5*Math.cos(Math.PI*Math.min(1,(i-F)/C)):1),k=fase|0,z=fase-k;
   v[da+i]+=forza*.3*a*e*(T[k]+(T[k+1]-T[k])*z);
   fase+=passo*(1+.0042*Math.min(1,Math.max(0,i/SR-.18)*3)*Math.sin(vw*i+vf));while(fase>=2048)fase-=2048;
  }
 }
}
/** Un timbro: come si suona una nota lunga «d» secondi, di forza da 0 a 1. */
export const TIMBRI={
 // Le proporzioni dei modi e quanto durano sono quelle misurate su strumenti veri: il pettine d'acciaio di un carillon ha il secondo modo a quattro volte la nota…
 carillon(v,da,f,forza,d,seme){const t=Math.min(2.5,1.85*(700/f)**.35),o={morbido:.0012,fine:Math.max(d*1.6,.6),coda:.5};lamella(v,da,f,forza*.5,[[1,1,t],[2.004,.03,t*.5],[4.02,.24,t*.55],[8.29,.022,.24],[10.88,.014,.12]],o);tocco(v,da,forza*.05,3200,.006,seme)},
 // …la celesta ha piastre d'acciaio libere ai due capi (1 : 2,76 : 5,4 : 8,93) su una cassa di legno, colpite da un martelletto di feltro
 celesta(v,da,f,forza,d,seme){const t=Math.min(2.8,2.2*(600/f)**.3);lamella(v,da,f,forza*.52,[[1,1,t],[2.756,.03,.22],[5.404,Math.min(.24,.24*(560/f)**1.6),.17],[8.933,.022,.2]],{morbido:.003,fine:Math.max(d,.16),coda:Math.min(.45,.12+d*.4)});tocco(v,da,forza*.03,1500,.01,seme)},
 // campane gentili: senza la terza minore delle campane vere, che litigherebbe con gli accordi allegri
 campane(v,da,f,forza,d,seme){lamella(v,da,f,forza*.4,[[.5,.2,3.4],[1,1,2.8],[1.5,.08,1.5],[2.005,.42,1.7],[3.01,.16,.9],[4.13,.1,.5],[5.42,.05,.3]],{morbido:.003,fine:Math.max(d*1.8,1),coda:.8})},
 chitarra(v,da,f,forza,d,seme){corda(v,da,f,forza,{t60:Math.min(3.6,2.9*(196/f)**.35),taglio:130+4.6*f,dove:.21,acuti:.28,fine:d*1.15,coda:.22,seme})},
 // il mandolino ha le corde doppie, e le note lunghe si fanno con il tremolo
 mandolino(v,da,f,forza,d,seme){
  const passo=1/12.5,colpi=d>.42?Math.max(2,Math.round(d*.94/passo)):1,ogni=colpi>1?d*.94/colpi:d;
  for(let k=0;k<colpi;k++){
   const da2=da+Math.round(k*ogni*SR),forte=forza*(colpi>1?(k?.42+.13*(k%2?0:1)+.12*Math.sin(Math.PI*k/colpi):.8):.8),o={t60:1.9*(440/f)**.4,taglio:2300+4.6*f,dove:.13,acuti:.2,soffio:.3,fine:k<colpi-1?ogni:d-ogni*(colpi-1),coda:k<colpi-1?.03:.2};
   corda(v,da2,f*1.0009,forte*1.05,{...o,seme:seme+k*2});corda(v,Math.min(da2+90,v.length-1),f*.9991,forte*.95,{...o,seme:seme+k*2+1});
  }
 },
 archi(v,da,f,forza,d,seme){archi(v,da,f,forza,{fine:d,sale:Math.min(.09,.03+d*.2),coda:Math.min(.28,.05+d*.45),seme})},
};

// ---- La stanza e il volume
/** Un riverbero leggero e corto (alla Schroeder): quattro echi che si smorzano e due passaggi che li sciolgono, diversi a sinistra e a destra. */
function stanza(x,echi,giri,out,quanto){
 const s=new Float64Array(x.length);
 for(const N of echi){const l=new Float64Array(N),g=10**(-3*N/(1.25*SR));let j=0,p=0;for(let i=0;i<x.length;i++){const y=l[j];p=y*.68+p*.32;l[j]=x[i]+p*g;if(++j===N)j=0;s[i]+=y}}
 for(const N of giri){const l=new Float64Array(N);let j=0;for(let i=0;i<s.length;i++){const y=l[j],z=s[i]+y*.5;l[j]=z;s[i]=y-z*.5;if(++j===N)j=0}}
 for(let i=0;i<s.length;i++)out[i]+=s[i]*quanto*.25;
}
const biquadro=(x,[b0,b1,b2,a1,a2])=>{const y=new Float64Array(x.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}return y};
/** Il volume che sente l'orecchio, in LUFS: norma ITU-R BS.1770-4 a 48 kHz, con le due soglie (i silenzi non contano). */
export function sonorita(canali){
 const passo=SR/10,blocchi=[],pesati=canali.map(x=>biquadro(biquadro(x,[1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585]),[1,-2,1,-1.99004745483398,.99007225036621]));
 for(let a=0;a+4*passo<=canali[0].length;a+=passo){let s=0;for(const y of pesati)for(let i=a;i<a+4*passo;i++)s+=y[i]*y[i];blocchi.push(s/(4*passo))}
 const db=e=>-.691+10*Math.log10(e+1e-20),media=l=>l.reduce((a,b)=>a+b,0)/(l.length||1),primi=blocchi.filter(e=>db(e)>-70),soglia=db(media(primi))-10;
 return db(media(primi.filter(e=>db(e)>soglia)));
}
/** Tiene i picchi sotto il tetto: abbassa il volume un attimo prima del picco e lo rialza piano, così non si sente. Dice se ha toccato qualcosa. */
function tetto(sx,dx,massimo){
 const B=32,n=Math.ceil(sx.length/B),g=new Float64Array(n+1).fill(1);let agito=false;
 for(let b=0;b<n;b++){let p=0;for(let i=b*B,z=Math.min(sx.length,i+B);i<z;i++)p=Math.max(p,Math.abs(sx[i]),Math.abs(dx[i]));if(p>massimo){g[b]=massimo/p;agito=true}}
 if(!agito)return false;
 const avanti=g.slice();for(let b=0;b<n;b++)for(let k=1;k<=5&&b-k>=0;k++)avanti[b-k]=Math.min(avanti[b-k],g[b]+(1-g[b])*Math.max(0,k-2)/4);      // scende in quattro millesimi di secondo
 const su=1-Math.exp(-B/(.09*SR));let v=1;for(let b=0;b<=n;b++){v=Math.min(avanti[b],v+(1-v)*su);g[b]=v}
 for(let b=0;b<n;b++)for(let i=b*B,z=Math.min(sx.length,i+B),k=0;i<z;i++,k++){const q=Math.min(g[b],g[Math.max(0,b-1)])+(Math.min(g[b+1]??g[b],g[b])-Math.min(g[b],g[Math.max(0,b-1)]))*k/B;sx[i]*=q;dx[i]*=q}
 return true;
}
/** Volume giusto, picchi sotto il tetto, inizio pulito e fine che sfuma fino al silenzio. */
export async function rifinisci(sx,dx,{volume=VOLUME,sfuma=1.1,respiro=()=>{}}={}){
 const n=sx.length,alto=[.99585,-1.9917,.99585,-1.99168,.99172];                 // via i rimbombi sotto i 45 Hz, che un telefono non fa sentire
 const a=biquadro(sx,alto),b=biquadro(dx,alto);await respiro();const da=n-Math.round(sfuma*SR),muto=n-Math.round(.04*SR);
 for(let i=0;i<n;i++){const v=(i<96?i/96:1)*(i<=da?1:i>=muto?0:.5+.5*Math.cos(Math.PI*(i-da)/(muto-da)));a[i]*=v;b[i]*=v}
 const limite=10**(PICCO/20);
 // se il tetto ha dovuto lavorare il volume è sceso un po': si rimisura e si ritocca
 for(let giro=0;giro<3;giro++){const g=10**((volume-sonorita([a,b]))/20);await respiro();for(let i=0;i<n;i++){a[i]*=g;b[i]*=g}if(!tetto(a,b,limite))break;await respiro()}
 return [Float32Array.from(a),Float32Array.from(b)];
}

/**
 * Suona un brano: {sinistra, destra, frequenza, durata}. durata: i secondi del video. respiro: da aspettare ogni tanto, per non fermare la pagina.
 * Per le prove: solo = il numero di una voce, da sola; grezzo = senza regolare il volume.
 */
export async function suona(chiave,{durata=8,respiro=()=>{},solo=null,grezzo=false}={}){
 const b=BRANI[chiave],n=Math.round(durata*SR),s=orologio(b),sx=new Float64Array(n),dx=new Float64Array(n),eco=new Float64Array(n);let seme=1,conta=0;
 for(const [timbro,forza,posto,testo,su=0] of solo===null?b.voci:[b.voci[solo]]){
  const v=new Float64Array(n),suono=TIMBRI[timbro],note=leggi(testo,su),fine=Math.max(...note.map(x=>x.t));
  for(const nota of note){
   const t=s(nota.t),d=s(nota.t+nota.d)-t,passo=(nota.t-b.levata)%b.battuta,peso=(passo===0?1:passo%accento(b)===0?.95:.87)*(.88+.14*Math.sin(Math.PI*Math.min(1,nota.t/fine/.85)));   // il primo tempo pesa un po' di più, e la frase cresce e poi si posa
   nota.m.sort((x,y)=>x-y).forEach((m,i)=>{
    const da=Math.round((t+i*(nota.sgrana?.028:timbro==='chitarra'?.008:0))*SR);if(da>=n)return;                       // la mano sfiora le corde una dopo l'altra
    suono(v,da,HZ(m),forza*peso*(nota.m.length>1?i===nota.m.length-1?.85:.62:1),d,seme++*7919);
   });
   if((conta+=nota.m.length)>=6){conta=0;await respiro()}
  }
  const l=Math.cos((posto+1)*Math.PI/4),r=Math.sin((posto+1)*Math.PI/4),sala=timbro==='chitarra'||timbro==='mandolino'?.7:1;
  for(let i=0;i<n;i++){sx[i]+=v[i]*l;dx[i]+=v[i]*r;eco[i]+=v[i]*sala}
 }
 await respiro();stanza(eco,[1687,1933,2143,2473],[557,173],sx,.2);await respiro();stanza(eco,[1723,1901,2213,2411],[523,191],dx,.2);await respiro();
 const [sinistra,destra]=grezzo?[Float32Array.from(sx),Float32Array.from(dx)]:await rifinisci(sx,dx,{respiro});return {sinistra,destra,frequenza:SR,durata};
}

// ---- Quale brano, quel giorno
/** Le feste: per i giorni di giorniSpeciali (locale.js) il brano della mattina e quello della sera; dove è vuoto si pesca tra quelli di tutto l'anno. */
export const FESTE={
 '12-31':['','candele'],'01-01':['libiamo',''],'01-06':['confetto',''],'02-14':['mattinata','notturno'],carnevale:['libiamo',''],
 '03-08':['primavera',''],'03-19':['donna',''],pasqua:['primavera',''],pasquetta:['funiculi',''],'04-25':['inno',''],'05-01':['gioia',''],mamma:['stellina','ninna'],'06-02':['inno',''],
 '08-10':['','stellina'],'08-15':['funiculi','lucia'],'12-08':['stelle',''],'12-13':['','lucia'],'12-24':['confetto','ninna'],'12-25':['stelle','']};
const SETTE=6,ISO=n=>new Date(n*864e5).toISOString().slice(0,10),GIORNO=iso=>Math.round(Date.parse(iso+'T00:00:00Z')/864e5),DAL=GIORNO('2026-12-14'),GIRO=9600288;   // GIRO: scelto perché fino al 2060 nessun brano torni entro sette giorni
const feste=new Map(),festa=n=>{if(!feste.has(n)){const g=giorniSpeciali(ISO(n)).map(k=>FESTE[k]).filter(Boolean);feste.set(n,[0,1].map(i=>g.map(x=>x[i]).find(Boolean)||''))}return feste.get(n)};
const usciti=[];                                                              // [mattina, sera] di ogni giorno, dal 14 dicembre 2026 in poi
/**
 * Il calendario si fa un giorno dopo l'altro, sempre nello stesso modo: così la stessa data dà lo stesso brano su ogni telefono. Passano davanti le
 * feste; per gli altri si scartano i brani usciti nei sei giorni prima e quelli prenotati da una festa nei sei giorni dopo, e tra i due che non si
 * sentono da più tempo sceglie il caso (ma un caso fissato dalla data).
 */
function calendario(n){
 for(let g=DAL+usciti.length;g<=n;g++){
  const oggi=[...festa(g)],prima=usciti.slice(-SETTE).flat(),dopo=[],poi=[];for(let k=1;k<=SETTE*2+1;k++)(k<=SETTE?dopo:poi).push(...festa(g+k));
  for(const i of [0,1])if(!oggi[i]){
   const r=caso(g*2+i+GIRO),da=k=>{for(let j=usciti.length-1;j>=0;j--)if(usciti[j].includes(k))return usciti.length-j;return 60+(r()+1)*20};
   const liberi=Object.keys(BRANI).filter(k=>BRANI[k].quando&&!oggi.includes(k)&&!prima.includes(k)&&!dopo.includes(k)),adatti=liberi.filter(k=>BRANI[k].quando.includes('ms'[i]));
   // passa avanti chi serve a una festa della settimana dopo (tra poco non si potrà usare); quelli buoni a tutte le ore si tengono un po' da parte, per
   // quando gli altri mancano. Se non ce n'è di adatti, meglio uno dell'altro momento che una ripetizione
   const fila=(adatti.length?adatti:liberi.length?liberi:['aria']).map(k=>[da(k)+(poi.includes(k)?6:0)-(BRANI[k].quando==='ms'?1.5:0),k]).sort((a,b)=>b[0]-a[0]);
   oggi[i]=fila[r()>.2&&fila.length>1&&!poi.includes(fila[0][1])?1:0][1];
  }
  usciti.push(oggi);
 }
 return usciti[n-DAL];
}
/** Le musiche per una cartolina: la prima è quella del giorno, poi quelle che ci stanno bene (per «Un'altra musica»). Fuori stagione, niente Natale. */
export function musichePer(data,momento='mattina',occasione=''){
 const i=momento==='sera'?1:0,n=Math.max(DAL,GIORNO(data)),delGiorno=/compleanno/i.test(occasione)?'auguri':calendario(n)[i],md=data.slice(5),natale=md>='12-01'||md<='01-06';
 const altri=Object.keys(BRANI).filter(k=>k!==delGiorno),adatti=altri.filter(k=>BRANI[k].quando.includes('ms'[i])),giro=caso(n*2+i+7),mischiati=adatti.map(k=>[giro(),k]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 return [delGiorno,...(natale?altri.filter(k=>k==='stelle'||k==='candele'&&(md>='12-26'||md<='01-06')):[]),...mischiati,...altri.filter(k=>BRANI[k].quando&&!adatti.includes(k)),...altri.filter(k=>k==='auguri'||k==='inno')];
}
/** Come si presenta: «Edvard Grieg, Il mattino». */
export const nomeBrano=k=>BRANI[k]?BRANI[k].autore[0].toLocaleUpperCase('it-IT')+BRANI[k].autore.slice(1)+', '+BRANI[k].titolo:'';
