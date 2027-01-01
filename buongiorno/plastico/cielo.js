// Il cielo vero sopra il plastico: che stagione è, a che ora sorge e tramonta il sole nella città di papà, che tempo fa adesso, quanta neve c'è.
const rad=x=>x*Math.PI/180,GIORNO=864e5;

/** Le stesse date di locale.js (la prova controlla che restino uguali). */
export function stagioneDi(iso){const m=iso.slice(5);return m>='12-21'||m<'03-20'?'inverno':m<'06-21'?'primavera':m<'09-22'?'estate':'autunno'}
/** Un giorno che rappresenta la stagione: serve all'anteprima, per sapere quando fa buio. */
export const giornoDi=(stagione,anno)=>anno+({inverno:'-01-15',primavera:'-04-20',estate:'-07-10',autunno:'-10-20'})[stagione];

/** Giorno e ora di Roma, l'ora con la virgola: {iso, ora}. */
export function adessoARoma(quando=new Date()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(quando).map(x=>[x.type,x.value]));
 return {iso:p.year+'-'+p.month+'-'+p.day,ora:+p.hour+ +p.minute/60};
}
/** Quante ore è avanti l'orologio italiano su quello di Greenwich, quel giorno. */
const avanti=iso=>{const m=Date.parse(iso+'T12:00:00Z');return adessoARoma(new Date(m)).ora-12};

/** Alba e tramonto in ore italiane, con la formula breve degli almanacchi: sbaglia di un paio di minuti, e senza rete funziona lo stesso. */
export function sole(iso,{lat=41.8919,lon=12.5113}={}){
 const g=Math.round(Date.parse(iso+'T12:00:00Z')/GIORNO-10957.5)-lon/360,M=rad(357.5291+.98560028*g),L=M+rad(1.9148*Math.sin(M)+.02*Math.sin(2*M)+282.9372),mezzogiorno=12-lon/15+(.0053*Math.sin(M)-.0069*Math.sin(2*L))*24;
 const alto=Math.asin(Math.sin(L)*Math.sin(rad(23.4397))),c=(Math.sin(rad(-.833))-Math.sin(rad(lat))*Math.sin(alto))/(Math.cos(rad(lat))*Math.cos(alto)),mezzo=Math.acos(Math.max(-1,Math.min(1,c)))*12/Math.PI,z=avanti(iso);
 return {alba:mezzogiorno-mezzo+z,tramonto:mezzogiorno+mezzo+z};
}
/**
 * Dall'ora vera a quella della scena. Ogni mondo ha il suo sole, che sorge e tramonta sempre alla stessa ora (della = [alba, tramonto]):
 * si allungano e si accorciano il giorno e la notte, così sul plastico fa buio quando fa buio fuori dalla finestra.
 */
export function oraDiScena(ora,{alba,tramonto},[A,T]){
 if(ora<alba)return ora/alba*A;if(ora<tramonto)return A+(ora-alba)/(tramonto-alba)*(T-A);return T+(ora-tramonto)/(24-tramonto)*(24-T);
}

/** Dal codice del servizio meteo ai quattro tempi che i mondi sanno fare. */
export function tempoDa(codice){
 if(codice===null||codice===undefined||codice==='')return null;const n=Number(codice);if(!Number.isFinite(n))return null;
 return n===45||n===48?'nebbia':(n>=71&&n<=77)||n===85||n===86?'neve':n>=51?'pioggia':'sereno';
}
const numero=iso=>Math.floor(Date.parse(iso+'T12:00:00Z')/GIORNO),dado=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return((n^n>>>15)>>>0)/4294967296};
/**
 * A Roma non nevica quasi mai, sul plastico sì: dal 7 gennaio al 28 febbraio una volta la settimana, in un giorno che cambia (circa uno su sei). Lo decide solo
 * la data: lo stesso su ogni telefono, mai due volte nella stessa settimana e sempre con almeno quattro giorni in mezzo, perché la neve si sciolga.
 */
export function nevicaSulPlastico(iso){
 const m=iso.slice(5);if(m<'01-07'||m>'02-28')return false;
 const oggi=numero(iso);let lunedi=numero(iso.slice(0,4)+'-01-07');lunedi-=(lunedi+3)%7;                       // (il giorno zero, 1° gennaio 1970, era un giovedì)
 for(let prima=-99;lunedi<=oggi;lunedi+=7){prima=Math.max(lunedi+Math.floor(dado(lunedi)*7),prima+5);if(prima===oggi)return true}
 return false;
}
/** Quanta neve c'è sul plastico quel giorno, da 0 a 1. tempo: quello vero di oggi. Fiocca davvero: 1. Dalla vigilia di Natale all'Epifania resta la coltre; quando ha nevicato, il giorno dopo si scioglie. */
export function neveDi(iso,tempo=null){
 const m=iso.slice(5),fa=n=>new Date((numero(iso)-n)*GIORNO).toISOString().slice(0,10);
 return tempo==='neve'||nevicaSulPlastico(iso)?1:m>='12-24'||m<='01-06'?.85:nevicaSulPlastico(fa(1))?.45:nevicaSulPlastico(fa(2))?.15:0;
}

/** Il tempo che fa adesso, dallo stesso servizio e per la stessa città della cartolina (che però guarda la giornata intera). Senza rete, o se non risponde: null. */
export async function tempoVero(citta,ms=6000){
 const stop=new AbortController(),t=setTimeout(()=>stop.abort(),ms),oggi=adessoARoma().iso;
 try{
  const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+citta.lat+'&longitude='+citta.lon+'&current=weather_code&daily=weather_code&timezone=Europe%2FRome&start_date='+oggi+'&end_date='+oggi,{signal:stop.signal});if(!r.ok)return null;
  const j=await r.json();return tempoDa(j.current?.weather_code)??tempoDa(j.daily?.weather_code?.[0]);
 }catch{return null}finally{clearTimeout(t)}
}
