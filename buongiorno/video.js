// Il video della cartolina: si prepara sul telefono, senza server, si guarda e si manda. Si carica solo quando si tocca «Fai un video».
// La regia è in scena.js, il tempo e le feste in effetti.js, la scelta del codificatore in video-codec.js; il file MP4 lo monta lib/mp4-muxer.js (licenza MIT).
import {creaScena,FPS} from './scena.js';
import {strade} from './video-codec.js';

const PESO_MASSIMO=6e6,ATTESA=12000;
class Fermato extends Error{}
const respiro=(()=>{const c=new MessageChannel(),coda=[];c.port1.onmessage=()=>coda.shift()?.();return()=>new Promise(r=>{coda.push(r);c.port2.postMessage(0)})})();   // lascia lavorare la pagina tra un fotogramma e l'altro
const entro=(promessa,ms,che)=>{let t;return Promise.race([promessa,new Promise((_,no)=>{t=setTimeout(()=>no(Error(che)),ms)})]).finally(()=>clearTimeout(t))};

/**
 * Da RGB ai piani Y, U, V con i colori della televisione (BT.709, da 16 a 235). Si fa qui e non si lascia al browser, che dalla tela
 * tirerebbe fuori un video «a gamma piena»: quando WhatsApp lo ricomprime, i chiari e gli scuri si bruciano.
 */
export function inYUV(px,w,h,out=new Uint8Array(w*h*3/2)){
 const d=new Uint32Array(px.buffer,px.byteOffset,w*h);let u=w*h,v=u+(u>>2);
 for(let y=0,a=0;y<h;y+=2,a+=w)for(let x=0;x<w;x+=2,a+=2){
  const p=d[a],q=d[a+1],s=d[a+w],t=d[a+w+1];
  out[a]=11966*(p&255)+40254*(p>>8&255)+4064*(p>>16&255)+1081344>>16;out[a+1]=11966*(q&255)+40254*(q>>8&255)+4064*(q>>16&255)+1081344>>16;
  out[a+w]=11966*(s&255)+40254*(s>>8&255)+4064*(s>>16&255)+1081344>>16;out[a+w+1]=11966*(t&255)+40254*(t>>8&255)+4064*(t>>16&255)+1081344>>16;
  const rb=(p&0xff00ff)+(q&0xff00ff)+(s&0xff00ff)+(t&0xff00ff),R=rb&0xffff,B=rb>>>16,G=(p>>8&255)+(q>>8&255)+(s>>8&255)+(t>>8&255);
  out[u++]=-6596*R-22189*G+28784*B+33685504>>18;out[v++]=28784*R-26145*G-2639*B+33685504>>18;
 }
 return out;
}
const COLORI={primaries:'bt709',transfer:'bt709',matrix:'bt709',fullRange:false};

/** La tela della misura giusta: la scena è disegnata a 720 punti; se il video è più piccolo si riduce, se è un filo più basso si taglia un bordo sottile. */
function sulVideo(scena,g,[w,h]){
 if(scena.largo===w&&scena.alto===h)return()=>g.getImageData(0,0,w,h).data;
 if(scena.largo===w)return()=>g.getImageData(0,scena.alto-h>>1,w,h).data;
 const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true,alpha:false});q.imageSmoothingQuality='high';
 return()=>{q.drawImage(g.canvas,0,0,w,h);return q.getImageData(0,0,w,h).data};
}

/** Strada maestra: ogni fotogramma si disegna, si converte e si dà al codificatore del telefono, più in fretta che si può. */
async function codifica(scena,g,{misura:[w,h],config},{avanti,controllo}){
 const {Muxer,ArrayBufferTarget}=await import('./lib/mp4-muxer.js'),cassa=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width:w,height:h},fastStart:'in-memory'});
 let guasto=null,usciti=0,ultimo=performance.now();
 const enc=new VideoEncoder({output:(pezzo,dati)=>{try{cassa.addVideoChunk(pezzo,dati?.decoderConfig?{...dati,decoderConfig:{...dati.decoderConfig,colorSpace:COLORI}}:dati)}catch(e){guasto=e}usciti++;ultimo=performance.now()},error:e=>{guasto=e}});
 // il codificatore va più piano di chi disegna: si aspetta; se non dà più segni di vita, si cambia strada
 const pronto=async quanti=>{while(enc.encodeQueueSize>quanti){controllo();if(guasto)throw guasto;if(performance.now()-ultimo>ATTESA)throw Error('il codificatore non risponde');await new Promise(r=>setTimeout(r,4))}};
 try{
  enc.configure(config);
  const prendi=sulVideo(scena,g,[w,h]);let piani;
  for(let n=0;n<scena.fotogrammi;n++){
   controllo();if(guasto)throw guasto;
   if(n<=scena.fermi){scena.disegna(g,n);piani=inYUV(prendi(),w,h,piani)}                 // da «fermi» in poi l'immagine è sempre la stessa: non si ridisegna
   const f=new VideoFrame(piani,{format:'I420',codedWidth:w,codedHeight:h,timestamp:Math.round(n*1e6/FPS),duration:Math.round(1e6/FPS),colorSpace:COLORI});
   if(!usciti&&!enc.encodeQueueSize)ultimo=performance.now();
   enc.encode(f,{keyFrame:n===0});f.close();                                               // una sola immagine intera, la prima: ogni altra farebbe un piccolo scatto
   avanti((n+1)/scena.fotogrammi*.98);
   await pronto(8);await respiro();
  }
  await entro(enc.flush(),ATTESA,'il codificatore non finisce');
  if(guasto)throw guasto;if(usciti<scena.fotogrammi)throw Error('mancano dei fotogrammi');
  cassa.finalize();avanti(1);return new Blob([cassa.target.buffer],{type:'video/mp4'});
 }finally{if(enc.state!=='closed')try{enc.close()}catch{/* già chiuso */}}
}

/** Strada di riserva: la scena si recita in tempo reale e il browser la registra. */
async function registra(scena,g,{tipo},{avanti,controllo}){
 scena.disegna(g,0);
 const flusso=g.canvas.captureStream(FPS),pezzi=[],rec=new MediaRecorder(flusso,{mimeType:tipo,videoBitsPerSecond:4.5e6}),finito=new Promise((si,no)=>{rec.onstop=si;rec.onerror=e=>no(e.error||Error('registrazione interrotta'))});
 rec.ondataavailable=e=>{if(e.data.size)pezzi.push(e.data)};
 try{
  rec.start();const inizio=performance.now();
  for(let n=0,prima=-1;n<scena.fotogrammi;){
   controllo();if(n!==prima){scena.disegna(g,n);prima=n;avanti(n/scena.fotogrammi)}
   await new Promise(r=>document.hidden?setTimeout(r,30):requestAnimationFrame(r));n=Math.floor((performance.now()-inizio)/1000*FPS);
  }
  rec.stop();await entro(finito,ATTESA,'la registrazione non finisce');
  const video=new Blob(pezzi,{type:'video/mp4'});if(video.size<20000)throw Error('registrazione vuota');avanti(1);return video;
 }finally{if(rec.state!=='inactive')try{rec.stop()}catch{/* già fermo */}for(const t of flusso.getTracks())t.stop()}
}

/**
 * Prepara il video. dati: gli stessi di drawCard. Restituisce {video (Blob MP4), modo, codec, misura, secondi, ms, scena: {festa, tempo}}.
 * tela: dove disegnare i fotogrammi (se è nella pagina si vede il video che nasce); segnale: un AbortSignal per fermare tutto.
 */
export async function preparaVideo(dati,{occasione='',tela=document.createElement('canvas'),avanti=()=>{},segnale=null,percorsi=null}={}){
 const inizio=performance.now(),controllo=()=>{if(segnale?.aborted)throw new Fermato('fermato')},forma=dati.model==='papa'?'alta':'bassa';
 const vie=percorsi||await strade(forma,{tutte:true});if(!vie.length)throw Error('qui non si può fare un MP4');
 controllo();await respiro();
 const scena=await creaScena(dati,{occasione,respiro:async()=>{controllo();await respiro()}});tela.width=scena.largo;tela.height=scena.alto;
 const g=tela.getContext('2d',{willReadFrequently:true,alpha:false});let guasto=null;
 try{
  for(const via of vie){
   try{
    let video=via.modo==='codifica'?await codifica(scena,g,via,{avanti,controllo}):await registra(scena,g,via,{avanti,controllo});
    if(video.size>PESO_MASSIMO&&via.modo==='codifica')video=await codifica(scena,g,{...via,config:{...via.config,bitrate:Math.round(via.config.bitrate*.55)}},{avanti,controllo});
    return {video,modo:via.modo,codec:via.config?.codec||via.tipo,misura:via.misura,secondi:scena.fotogrammi/FPS,ms:Math.round(performance.now()-inizio),scena:{festa:scena.festa,tempo:scena.tempo}};
   }catch(e){if(e instanceof Fermato)throw e;guasto=e;console.warn('video: questa strada non va, provo la prossima',via.config?.codec||via.tipo,e)}
  }
  throw guasto;
 }finally{scena.libera()}
}

// ---- Il riquadro nella pagina: prende il posto della cartolina finché il video serve, poi rimette tutto com'era.
const crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e};
const tasto=(testo,fa,classe,icona)=>{const b=crea('button',null,classe);b.type='button';if(icona){b.innerHTML=icona;b.dataset.icon='si'}b.append(testo);b.onclick=fa;return b};
const peso=n=>(n/1e6).toLocaleString('it-IT',{maximumFractionDigits:1,minimumFractionDigits:1})+' MB';

/**
 * Apre il riquadro, prepara il video e lo fa vedere. Finisce quando papà torna alla cartolina.
 * carta: la tela della cartolina ferma. nome: nome del file, senza .mp4. dire: avviso in fondo alla pagina. scarica(blob, nome). mandata(): dopo l'invio.
 */
export function apriVideo(dati,{occasione='',carta,nome,dire,scarica,mandata,icone={}}){
 return new Promise(chiuso=>{
  const studio=carta.closest('.studio'),posto=carta.parentElement,fermo=matchMedia('(prefers-reduced-motion:reduce)').matches,stop=new AbortController();
  const tela=crea('canvas',null,'cartaVideo'),barra=crea('div',null,'moveBar videoBar'),stato=crea('p'),linea=crea('progress'),tasti=crea('div',null,'moveTools');
  stato.setAttribute('role','status');stato.tabIndex=-1;linea.max=100;linea.value=0;linea.setAttribute('aria-label','Quanto manca al video');barra.setAttribute('role','region');barra.setAttribute('aria-label','Video della cartolina');
  tela.setAttribute('aria-hidden','true');let indirizzo='',vista=null,sveglia=null;
  const chiudi=()=>{
   stop.abort();vista?.pause();vista?.removeAttribute('src');vista?.load();if(indirizzo)URL.revokeObjectURL(indirizzo);indirizzo='';
   vista?.remove();tela.remove();tela.width=0;barra.remove();carta.hidden=false;studio.classList.remove('conVideo');document.removeEventListener('visibilitychange',riaccendi);removeEventListener('hashchange',chiudi);sveglia?.release?.().catch(()=>{});sveglia=null;chiuso();
  };
  // lo schermo resta acceso mentre si prepara, dove si può
  const accendi=()=>navigator.wakeLock?.request('screen').then(s=>{if(stop.signal.aborted||vista)s.release().catch(()=>{});else sveglia=s}).catch(()=>{}),riaccendi=()=>{if(!document.hidden&&!vista&&!stop.signal.aborted)accendi()};
  const ferma=tasto('Ferma',()=>{dire('Video fermato.');chiudi()});
  stato.textContent='Preparo il video: ci vuole qualche secondo.';tasti.append(ferma);ferma.classList.add('largo');barra.append(stato,linea,tasti);
  // chi preferisce meno movimento vede la cartolina ferma e la linea che avanza; gli altri vedono il video che nasce
  if(!fermo){tela.width=720;tela.height=dati.model==='papa'?1280:900;posto.append(tela);carta.hidden=true;tela.getContext('2d',{willReadFrequently:true,alpha:false}).drawImage(carta,0,0,tela.width,tela.height)}
  posto.after(barra);studio.classList.add('conVideo');posto.scrollIntoView({block:'start',behavior:fermo?'auto':'smooth'});accendi();document.addEventListener('visibilitychange',riaccendi);
  addEventListener('hashchange',chiudi);                                      // chi va in un'altra pagina dell'app ritrova la cartolina, non un video vecchio

  const guasto=()=>{linea.remove();stato.textContent='Su questo telefono il video non riesce. La cartolina si manda come sempre, con «Invia su WhatsApp».';tasti.replaceChildren(tasto('Torna alla cartolina',chiudi,'primary'));tela.remove();carta.hidden=false};
  preparaVideo(dati,{occasione,tela,segnale:stop.signal,avanti:q=>{linea.value=Math.round(q*100)}}).then(async({video,secondi})=>{
   if(stop.signal.aborted)return;
   const file=new File([video],nome+'.mp4',{type:'video/mp4'}),condivide=!!navigator.canShare?.({files:[file]});
   vista=crea('video',null,'cartaVideo');Object.assign(vista,{muted:true,loop:true,playsInline:true,autoplay:!fermo,controls:true,disablePictureInPicture:true});vista.setAttribute('playsinline','');vista.setAttribute('controlslist','nodownload noplaybackrate noremoteplayback');vista.setAttribute('aria-label','Il video della cartolina: '+(carta.getAttribute('aria-label')||''));
   indirizzo=URL.createObjectURL(video);vista.src=indirizzo;
   await new Promise((si,no)=>{vista.onloadeddata=si;vista.onerror=()=>no(vista.error||Error('il video non si apre'));setTimeout(si,6000)});if(stop.signal.aborted)return;
   tela.replaceWith(vista);if(!vista.isConnected)posto.append(vista);carta.hidden=true;tela.width=0;linea.remove();sveglia?.release?.().catch(()=>{});sveglia=null;if(!fermo)vista.play().catch(()=>{});
   stato.textContent='Il video è pronto: '+secondi+' secondi, '+peso(video.size)+'.';
   const salva=tasto('Salva il video',()=>{scarica(video,file.name);dire('Video salvato: lo trovi tra i file scaricati.')},'',icone.salva);
   let mandando=false;
   const invia=tasto('Invia il video',async()=>{
    // la condivisione deve partire dentro il tocco: per questo prima si prepara e poi si manda
    if(mandando)return;mandando=true;
    try{await navigator.share({files:[file]});mandata();stato.textContent='Mandato. Puoi mandarlo anche a qualcun altro.'}
    catch(e){if(e.name!=='AbortError'){scarica(video,file.name);dire('Non riesco ad aprire WhatsApp: ho salvato il video tra i file scaricati.')}}finally{mandando=false}
   },'primary',icone.invia);
   if(!condivide){salva.className='primary';salva.classList.add('largo')}
   tasti.replaceChildren(...(condivide?[invia]:[]),salva,tasto('Torna alla cartolina',chiudi,condivide?'':'largo'));(condivide?invia:salva).focus({preventScroll:true});
  }).catch(e=>{if(stop.signal.aborted)return;console.error(e);guasto()});
 });
}
