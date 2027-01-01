// «Com'è cresciuto»: un video di otto secondi, dal tavolo vuoto a oggi, con i pezzi che arrivano uno dopo l'altro e il treno che gira. Si prepara sul telefono,
// senza server, come il video della cartolina: stesso codificatore (video-codec.js), stessi colori (video.js), stesso montaggio (lib/mp4-muxer.js, licenza MIT).
import {strade} from '../video-codec.js';
import {caratteri,scriviAlCentro,binario,schiarita,mandaFile} from './scatto.js';

export const FPS=30,DURATA=8,QUADRI=FPS*DURATA;
// il primo mezzo secondo è il plastico di oggi (è l'anteprima che si vede in chat), poi il buio di un cambio di diapositiva e il tavolo vuoto; alla fine un secondo
// fermo per leggere. CHIARO: il quadro in cui torna la luce, intero per il codificatore. (Una dissolvenza gli mangiava i bit, e il prato rinasceva a quadretti.)
const OGGI=.6,CHIARO=21,PRIMO=1.25,ULTIMO=6.2,CADUTA=.75,FERMO=ULTIMO+CADUTA+.08,LARGO=720,SCENA=748,ATTESA=12000,MEZZOGIRO=449;
class Fermato extends Error{}
const respiro=(()=>{const c=new MessageChannel(),coda=[];c.port1.onmessage=()=>coda.shift()?.();return()=>new Promise(r=>{coda.push(r);c.port2.postMessage(0)})})();
const entro=(promessa,ms,che)=>{let t;return Promise.race([promessa,new Promise((_,no)=>{t=setTimeout(()=>no(Error(che)),ms)})]).finally(()=>clearTimeout(t))};

/** A che secondo arriva ogni pezzo: con calma i primi e gli ultimi, di corsa quelli in mezzo. */
export function arrivi(n){
 if(n===1)return [PRIMO+.6];
 return Array.from({length:n},(_,i)=>{const u=i/(n-1);return PRIMO+(ULTIMO-PRIMO)*(u+.6*Math.sin(2*Math.PI*u)/(2*Math.PI))});
}
/** Che cosa c'è sul tavolo al secondo t: {pezzi, arrivo}. */
export function alSecondo(tempi,t){
 if(t<OGGI)return {pezzi:tempi.length,arrivo:1};
 let k=0;while(k<tempi.length&&tempi[k]<=t)k++;if(!k)return {pezzi:0,arrivo:1};
 const dura=Math.min(CADUTA,(tempi[k]??1/0)-tempi[k-1]);return {pezzi:k,arrivo:dura<2.2/FPS?1:Math.min(1,(t-tempi[k-1])/dura)};
}

/** Il quadro numero i, disegnato su g (720×alto): la scena sopra, il titolo, e sotto la fascia di carta con il trenino che va avanti insieme al tempo. */
function quadro(g,alto,i,{scena,tela,tempi,secondi,titolo,nomi,date,oggi,conto}){
 const t=i/FPS,ora=alSecondo(tempi,t),fine=t>=FERMO||t<OGGI;
 scena.punta(t<OGGI?0:MEZZOGIRO*((t-OGGI)/(DURATA-OGGI)-1));scena.disegna(secondi+t*1.7,ora);if(!i)scena.luce=schiarita(tela);g.filter=scena.luce||'none';g.drawImage(tela,0,0,LARGO,SCENA);g.filter='none';
 if(t>=OGGI&&i<CHIARO){g.fillStyle='#140e0b';g.fillRect(0,0,LARGO,SCENA)}
 const v=g.createLinearGradient(0,0,0,170);v.addColorStop(0,'#140e0bcc');v.addColorStop(1,'#140e0b00');g.fillStyle=v;g.fillRect(0,0,LARGO,170);
 g.fillStyle='#fdf3dd';scriviAlCentro(g,titolo,LARGO/2,82,'400',62,'Playball,Lora,serif',660);
 g.fillStyle='#faf8f1';g.fillRect(0,SCENA,LARGO,alto-SCENA);g.fillStyle='#c39a4e';g.fillRect(0,SCENA,LARGO,3);
 g.save();g.beginPath();g.rect(0,0,LARGO,alto);g.clip();binario(g,60+600*(t<OGGI?1:Math.min(1,(t-OGGI)/(FERMO-OGGI))),SCENA+2,1400,0);g.restore();
 const k=ora.pezzi,y=SCENA+(alto-SCENA)*.56;
 g.fillStyle='#204e42';scriviAlCentro(g,fine?conto[0].toUpperCase()+conto.slice(1):k?nomi[k-1]:'Il primo giorno',LARGO/2,y,'600',42,'Lora,Georgia,serif',660);
 g.fillStyle='#93452d';scriviAlCentro(g,fine?oggi:k?date[k-1]:date[0],LARGO/2,y+44,'italic 600',28,'Lora,Georgia,serif',660);
}

const COLORI={primaries:'bt709',transfer:'bt709',matrix:'bt709',fullRange:false};
/** Strada maestra: ogni quadro si disegna, si converte e si dà al codificatore del telefono, più in fretta che si può. */
async function codifica(dipingi,g,{misura:[w,h],config},{avanti,controllo}){
 const [{Muxer,ArrayBufferTarget},{inYUV}]=await Promise.all([import('../lib/mp4-muxer.js'),import('../video.js')]);
 const cassa=new Muxer({target:new ArrayBufferTarget(),video:{codec:config.codec.startsWith('avc')?'avc':'vp9',width:w,height:h},fastStart:'in-memory'});let guasto=null,usciti=0,ultimo=performance.now(),piani,piccola=null;
 if(w!==LARGO){const c=document.createElement('canvas');c.width=w;c.height=h;piccola=c.getContext('2d',{willReadFrequently:true,alpha:false});piccola.imageSmoothingQuality='high'}
 const enc=new VideoEncoder({output:(p,dati)=>{try{cassa.addVideoChunk(p,dati?.decoderConfig?{...dati,decoderConfig:{...dati.decoderConfig,colorSpace:COLORI}}:dati)}catch(e){guasto=e}usciti++;ultimo=performance.now()},error:e=>{guasto=e}});
 try{
  enc.configure(config);
  for(let i=0;i<QUADRI;i++){
   controllo();if(guasto)throw guasto;dipingi(i);if(piccola)piccola.drawImage(g.canvas,0,0,w,h);
   piani=inYUV((piccola||g).getImageData(0,0,w,h).data,w,h,piani);
   const f=new VideoFrame(piani,{format:'I420',codedWidth:w,codedHeight:h,timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS),colorSpace:COLORI});
   if(!usciti&&!enc.encodeQueueSize)ultimo=performance.now();enc.encode(f,{keyFrame:!i||i%90===CHIARO});f.close();avanti((i+1)/QUADRI*.98);
   while(enc.encodeQueueSize>8){controllo();if(guasto)throw guasto;if(performance.now()-ultimo>ATTESA)throw Error('il codificatore non risponde');await new Promise(r=>setTimeout(r,4))}
   await respiro();
  }
  await entro(enc.flush(),ATTESA,'il codificatore non finisce');if(guasto)throw guasto;if(usciti<QUADRI)throw Error('mancano dei fotogrammi');
  cassa.finalize();avanti(1);return new Blob([cassa.target.buffer],{type:'video/mp4'});
 }finally{if(enc.state!=='closed')try{enc.close()}catch{/* già chiuso */}}
}
/** Strada di riserva: la scena si recita in tempo reale e il browser la registra. */
async function registra(dipingi,g,{tipo},{avanti,controllo}){
 dipingi(0);const flusso=g.canvas.captureStream(FPS),pezzi=[],rec=new MediaRecorder(flusso,{mimeType:tipo,videoBitsPerSecond:4e6}),finito=new Promise((si,no)=>{rec.onstop=si;rec.onerror=e=>no(e.error||Error('registrazione interrotta'))});
 rec.ondataavailable=e=>{if(e.data.size)pezzi.push(e.data)};
 try{
  rec.start();const via=performance.now();for(let i=0,prima=0;i<QUADRI;){controllo();if(i!==prima){dipingi(i);prima=i}avanti(i/QUADRI);await new Promise(r=>document.hidden?setTimeout(r,30):requestAnimationFrame(r));i=Math.floor((performance.now()-via)/1000*FPS)}
  rec.stop();await entro(finito,ATTESA,'la registrazione non finisce');const v=new Blob(pezzi,{type:'video/mp4'});if(v.size<20000)throw Error('registrazione vuota');avanti(1);return v;
 }finally{if(rec.state!=='inactive')try{rec.stop()}catch{/* già fermo */}for(const t of flusso.getTracks())t.stop()}
}

/** Prepara il video e restituisce il Blob MP4. tela: dove si vedono nascere i quadri. percorsi: solo per le prove. */
export async function faiFilm({palco,tela=document.createElement('canvas'),segnale=null,avanti=()=>{},percorsi=null,...testi}){
 const controllo=()=>{if(segnale?.aborted)throw new Fermato('fermato')},vie=percorsi||await strade('bassa',{tutte:true});if(!vie.length)throw Error('qui non si può fare un MP4');
 await caratteri();controllo();const tempi=arrivi(testi.n);let guasto=null;
 for(const via of vie)try{
  const alto=Math.round(LARGO*via.misura[1]/via.misura[0]);tela.width=LARGO;tela.height=alto;const g=tela.getContext('2d',{willReadFrequently:true,alpha:false});
  return await palco.conMisura(LARGO/2,SCENA/2,2,async({tela:viva,secondi,disegna,gira})=>{
   let verso=0;const scena={disegna,punta:x=>{gira(x-verso,0);verso=x}},dipingi=i=>quadro(g,alto,i,{scena,tela:viva,tempi,secondi,...testi});
   try{return via.modo==='codifica'?await codifica(dipingi,g,via,{avanti,controllo}):await registra(dipingi,g,via,{avanti,controllo})}
   finally{scena.punta(0)}                                                             // l'inquadratura torna quella di prima, anche se ci si è fermati a metà
  });
 }catch(e){if(e instanceof Fermato||segnale?.aborted)throw e;guasto=e;console.warn('video: questa strada non va, provo la prossima',via.config?.codec||via.tipo,e)}
 throw guasto;
}

// ---- nella pagina: il video nasce al posto della scena, poi si guarda e si manda
const crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e};
const tasto=(testo,fa,classe='')=>{const b=crea('button',null,classe);b.type='button';b.append(crea('span',testo));b.onclick=fa;return b};
/** Apre il riquadro del video; finisce quando papà torna al plastico. chiudi(): il tasto «Torna»; quando la pagina vuole chiuderlo chiama la funzione data a chiudibile. */
export function apriFilm({box,fascia,calma,nome,dire,scarica,chiudibile,chiudi,...dati}){
 return new Promise(chiuso=>{
  const stop=new AbortController(),tela=crea('canvas',null,'cartaFilm'),barra=crea('div',null,'filmBarra'),stato=crea('h2','Preparo il video…'),nota=crea('p','Ci vuole qualche secondo: non chiudere la pagina.'),linea=crea('progress',null,'linea'),tasti=crea('div',null,'tasti');
  let indirizzo='',vista=null,sveglia=null;barra.setAttribute('role','region');barra.setAttribute('aria-label','Il video del plastico');stato.setAttribute('role','status');linea.max=100;linea.value=0;linea.setAttribute('aria-label','Quanto manca al video');tela.setAttribute('aria-hidden','true');
  const fine=()=>{stop.abort();vista?.pause();if(indirizzo)URL.revokeObjectURL(indirizzo);vista?.remove();tela.remove();barra.remove();fascia.classList.remove('conFilm');box.classList.remove('film');sveglia?.release?.().catch(()=>{});chiuso()};
  chiudibile(fine);tasti.append(tasto('Ferma',()=>chiudi()));barra.append(stato,nota,linea,tasti);fascia.append(barra);fascia.classList.add('conFilm');box.classList.add('film');
  tela.width=LARGO;tela.height=896;if(calma){const g=tela.getContext('2d');g.fillStyle='#2c231e';g.fillRect(0,0,LARGO,896)}else tela.getContext('2d',{willReadFrequently:true,alpha:false}).drawImage(dati.palco.tela,0,0,LARGO,896);
  const mostra=calma?document.createElement('canvas'):tela;box.append(tela);navigator.wakeLock?.request('screen').then(s=>{if(stop.signal.aborted)s.release().catch(()=>{});else sveglia=s}).catch(()=>{});
  faiFilm({...dati,tela:mostra,segnale:stop.signal,avanti:q=>{linea.value=Math.round(q*100)}}).then(async video=>{
   if(stop.signal.aborted)return;const file=new File([video],nome+'.mp4',{type:'video/mp4'}),condivide=!!navigator.canShare?.({files:[file]});
   vista=crea('video',null,'cartaFilm');Object.assign(vista,{muted:true,loop:true,playsInline:true,autoplay:!calma,controls:true,disablePictureInPicture:true});vista.setAttribute('controlslist','nodownload noplaybackrate noremoteplayback');vista.setAttribute('aria-label','Il video del plastico che cresce');indirizzo=URL.createObjectURL(video);vista.src=indirizzo;
   await new Promise(ok=>{vista.onloadeddata=vista.onerror=ok;setTimeout(ok,5000)});if(stop.signal.aborted)return;tela.replaceWith(vista);if(!calma)vista.play().catch(()=>{});sveglia?.release?.().catch(()=>{});sveglia=null;
   linea.remove();stato.textContent='Ecco com’è cresciuto';nota.textContent='Otto secondi, '+(video.size/1e6).toLocaleString('it-IT',{maximumFractionDigits:1,minimumFractionDigits:1})+' MB.';let mandando=false;
   const invia=tasto(condivide?'Mandalo su WhatsApp':'Salva il video',async()=>{if(mandando)return;mandando=true;const e=await mandaFile(file,scarica);mandando=false;if(e==='salvata')dire('Video salvato tra i file scaricati.')},'principale');
   tasti.replaceChildren(invia,...(condivide?[tasto('Salva il video',()=>{scarica(video,file.name);dire('Video salvato tra i file scaricati.')})]:[]),tasto('Torna al plastico',()=>chiudi()));invia.focus({preventScroll:true});
  }).catch(e=>{if(stop.signal.aborted)return;console.warn('Il video non riesce:',e);tela.remove();linea.remove();stato.textContent='Il video qui non riesce';nota.textContent='C’è sempre la foto: «Mandalo su WhatsApp».';tasti.replaceChildren(tasto('Torna al plastico',()=>chiudi(),'principale'))});
 });
}
