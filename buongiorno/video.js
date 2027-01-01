// Il video della cartolina: si prepara sul telefono, senza server, si guarda e si manda. Si carica solo quando si tocca «Fai un video».
// La regia è in scena.js, il tempo e le feste in effetti.js, la scelta del codificatore in video-codec.js, la musichetta in musica.js; il file MP4 lo monta
// lib/mp4-muxer.js (licenza MIT). Fotogrammi e musica si codificano per conto loro e si uniscono alla fine: così cambiare musica è questione di un attimo.
import {creaScena,FPS} from './scena.js';
import * as codec from './video-codec.js';
import {suona,battiti,musichePer,nomeBrano,FREQUENZA} from './musica.js';
// chi aveva l'app aperta mentre arrivava la versione nuova ha ancora in memoria il video-codec.js di prima, senza la parte della musica: il video esce lo stesso, muto
const {strade}=codec,suonoPossibile=codec.suonoPossibile||(async()=>null);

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

/** Strada maestra: ogni fotogramma si disegna, si converte e si dà al codificatore del telefono, più in fretta che si può. Dà i fotogrammi già compressi. */
async function codifica(scena,g,{misura:[w,h],config},{avanti,controllo}){
 let guasto=null,ultimo=performance.now();const pezzi=[];
 const enc=new VideoEncoder({output:(p,dati)=>{const b=new Uint8Array(p.byteLength);p.copyTo(b);pezzi.push({b,tipo:p.type,da:p.timestamp,dura:p.duration||Math.round(1e6/FPS),dati:dati?.decoderConfig?{...dati,decoderConfig:{...dati.decoderConfig,colorSpace:COLORI}}:undefined});ultimo=performance.now()},error:e=>{guasto=e}});
 // il codificatore va più piano di chi disegna: si aspetta; se non dà più segni di vita, si cambia strada
 const pronto=async quanti=>{while(enc.encodeQueueSize>quanti){controllo();if(guasto)throw guasto;if(performance.now()-ultimo>ATTESA)throw Error('il codificatore non risponde');await new Promise(r=>setTimeout(r,4))}};
 try{
  enc.configure(config);
  const prendi=sulVideo(scena,g,[w,h]);let piani;
  for(let n=0;n<scena.fotogrammi;n++){
   controllo();if(guasto)throw guasto;
   if(n<=scena.fermi){scena.disegna(g,n);piani=inYUV(prendi(),w,h,piani)}                 // da «fermi» in poi l'immagine è sempre la stessa: non si ridisegna
   const f=new VideoFrame(piani,{format:'I420',codedWidth:w,codedHeight:h,timestamp:Math.round(n*1e6/FPS),duration:Math.round(1e6/FPS),colorSpace:COLORI});
   if(!pezzi.length&&!enc.encodeQueueSize)ultimo=performance.now();
   enc.encode(f,{keyFrame:n===0});f.close();                                               // una sola immagine intera, la prima: ogni altra farebbe un piccolo scatto
   avanti((n+1)/scena.fotogrammi*.97);
   await pronto(8);await respiro();
  }
  await entro(enc.flush(),ATTESA,'il codificatore non finisce');
  if(guasto)throw guasto;if(pezzi.length<scena.fotogrammi)throw Error('mancano dei fotogrammi');
  return {misura:[w,h],pezzi,peso:pezzi.reduce((s,p)=>s+p.b.length,0)};
 }finally{if(enc.state!=='closed')try{enc.close()}catch{/* già chiuso */}}
}

/**
 * La musica in AAC, a pacchetti di 1024 campioni. Ogni codificatore ci mette davanti un po' di silenzio suo (13 millesimi di secondo su Windows, fino a 44
 * su altri): se ne toglie altrettanto dal nostro, che ne ha 50 prima della prima nota, e così la musica resta a tempo con le immagini.
 */
async function codificaSuono({sinistra,destra,durata},config,controllo){
 let guasto=null;const pacchetti=[],quanti=Math.round(durata*FREQUENZA/1024),salta=1024,fine=sinistra.length+4096;
 const enc=new AudioEncoder({output:(p,dati)=>{const b=new Uint8Array(p.byteLength);p.copyTo(b);pacchetti.push({b,dati})},error:e=>{guasto=e}});
 try{
  enc.configure(config);
  for(let i=salta;i<fine;i+=4096){
   controllo();if(guasto)throw guasto;
   const dati=new Float32Array(8192);dati.set(sinistra.subarray(i,i+4096),0);dati.set(destra.subarray(i,i+4096),4096);
   const a=new AudioData({format:'f32-planar',sampleRate:FREQUENZA,numberOfFrames:4096,numberOfChannels:2,timestamp:Math.round((i-salta)*1e6/FREQUENZA),data:dati});enc.encode(a);a.close();
  }
  await entro(enc.flush(),ATTESA,'la musica non finisce');if(guasto)throw guasto;if(pacchetti.length<quanti-2)throw Error('manca un pezzo di musica');
  return pacchetti.slice(0,quanti).map((p,i)=>({...p,da:i*1024e6/FREQUENZA,dura:1024e6/FREQUENZA}));           // la traccia finisce insieme alle immagini, a otto secondi
 }finally{if(enc.state!=='closed')try{enc.close()}catch{/* già chiuso */}}
}

/** Il file MP4: fotogrammi e musica intrecciati nel tempo, come li vogliono i telefoni. */
async function monta({misura:[w,h],pezzi},pacchetti){
 const {Muxer,ArrayBufferTarget}=await import('./lib/mp4-muxer.js'),cassa=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width:w,height:h},...(pacchetti?{audio:{codec:'aac',numberOfChannels:2,sampleRate:FREQUENZA}}:{}),fastStart:'in-memory'});
 let k=0;const musica=fino=>{for(;k<(pacchetti?.length||0)&&pacchetti[k].da<=fino;k++){const p=pacchetti[k];cassa.addAudioChunkRaw(p.b,'key',p.da,p.dura,p.dati)}};
 for(const p of pezzi){musica(p.da);cassa.addVideoChunkRaw(p.b,p.tipo,p.da,p.dura,p.dati)}
 musica(1/0);cassa.finalize();return new Blob([cassa.target.buffer],{type:'video/mp4'});
}

/** Strada di riserva: la scena si recita in tempo reale e il browser la registra, con la musica che le suona accanto senza passare dall'altoparlante. */
async function registra(scena,g,{tipo,conSuono},pcm,{avanti,controllo}){
 scena.disegna(g,0);
 const flusso=g.canvas.captureStream(FPS),pezzi=[],musica=pcm&&conSuono?new AudioContext({sampleRate:FREQUENZA}):null;let fonte=null;
 try{
  if(musica){
   await entro(musica.resume(),2000,'la musica non parte');const uscita=musica.createMediaStreamDestination(),b=musica.createBuffer(2,pcm.sinistra.length,FREQUENZA);b.copyToChannel(pcm.sinistra,0);b.copyToChannel(pcm.destra,1);
   fonte=musica.createBufferSource();fonte.buffer=b;fonte.connect(uscita);for(const t of uscita.stream.getAudioTracks())flusso.addTrack(t);
  }
  const rec=new MediaRecorder(flusso,{mimeType:fonte?conSuono:tipo,videoBitsPerSecond:4.5e6,audioBitsPerSecond:128000}),finito=new Promise((si,no)=>{rec.onstop=si;rec.onerror=e=>no(e.error||Error('registrazione interrotta'))});
  rec.ondataavailable=e=>{if(e.data.size)pezzi.push(e.data)};
  try{
   rec.start();fonte?.start();const inizio=performance.now();
   for(let n=0,prima=-1;n<scena.fotogrammi;){
    controllo();if(n!==prima){scena.disegna(g,n);prima=n;avanti(n/scena.fotogrammi)}
    await new Promise(r=>document.hidden?setTimeout(r,30):requestAnimationFrame(r));n=Math.floor((performance.now()-inizio)/1000*FPS);
   }
   rec.stop();await entro(finito,ATTESA,'la registrazione non finisce');
  }finally{if(rec.state!=='inactive')try{rec.stop()}catch{/* già fermo */}}
  const video=new Blob(pezzi,{type:'video/mp4'});if(video.size<20000)throw Error('registrazione vuota');avanti(1);return video;
 }finally{for(const t of flusso.getTracks())t.stop();musica?.close().catch(()=>{})}
}

// Il suono di un brano, tenuto da parte finché serve: lo stesso che si sente con «Ascolta» finisce nel file.
let ultimoSuono={brano:''};
const suonoDi=async brano=>ultimoSuono.brano===brano?ultimoSuono.pcm:(ultimoSuono={brano,pcm:await suona(brano,{respiro})}).pcm;

/**
 * Prepara il video. dati: gli stessi di drawCard. Restituisce {video (Blob MP4), modo, codec, misura, secondi, ms, scena: {festa, tempo}, chiesta (il brano voluto), musica (quello che c'è davvero, o ''),
 * suona (c'è una traccia del suono?), conMusica(brano, voce): lo stesso video con un'altra musica ('' = nessuna) e, se c'è, la voce di papà (voce.js), senza
 * rifare i fotogrammi; manca se il video è stato registrato}.
 * tela: dove disegnare i fotogrammi (se è nella pagina si vede il video che nasce); segnale: un AbortSignal per fermare tutto; musica(): il brano
 * scelto in quel momento, o '' (si chiede all'inizio, per far entrare i riquadri a tempo, e alla fine, perché papà può averlo cambiato).
 */
export async function preparaVideo(dati,{occasione='',tela=document.createElement('canvas'),avanti=()=>{},segnale=null,percorsi=null,musica=()=>''}={}){
 const inizio=performance.now(),controllo=()=>{if(segnale?.aborted)throw new Fermato('fermato')},forma=dati.model==='papa'?'alta':'bassa';
 const [vie,aac]=await Promise.all([percorsi||strade(forma,{tutte:true}),suonoPossibile()]);if(!vie.length)throw Error('qui non si può fare un MP4');
 controllo();await respiro();
 const scena=await creaScena(dati,{occasione,respiro:async()=>{controllo();await respiro()},battiti:battiti(musica())});tela.width=scena.largo;tela.height=scena.alto;
 const g=tela.getContext('2d',{willReadFrequently:true,alpha:false});let guasto=null;
 // la musica non deve mai far perdere il video: se non riesce, esce muto
 const unisci=async(film,brano,voce=null)=>{
  let pacchetti=null;
  if((brano||voce)&&aac)try{
   let pcm=brano?await suonoDi(brano):null;if(voce)pcm=await(await import('./voce.js')).mescola(pcm,voce,{respiro});
   pacchetti=await codificaSuono(pcm,aac,controllo);
  }catch(e){if(e instanceof Fermato)throw e;console.warn('video: la musica non riesce, lo faccio muto',e)}
  return {video:await monta(film,pacchetti),musica:pacchetti?brano:'',chiesta:brano,suona:!!pacchetti};
 };
 try{
  for(const via of vie){
   try{
    const come={modo:via.modo,codec:via.config?.codec||via.tipo,misura:via.misura,secondi:scena.fotogrammi/FPS,scena:{festa:scena.festa,tempo:scena.tempo}};let fatto;
    if(via.modo==='codifica'){
     let film=await codifica(scena,g,via,{avanti,controllo});
     if(film.peso>PESO_MASSIMO)film=await codifica(scena,g,{...via,config:{...via.config,bitrate:Math.round(via.config.bitrate*.55)}},{avanti,controllo});
     fatto={...await unisci(film,musica()),conMusica:(brano,voce)=>unisci(film,brano,voce)};avanti(1);
    }else{
     const brano=via.conSuono?musica():'';let pcm=null;if(brano)try{pcm=await suonoDi(brano)}catch(e){console.warn('video: la musica non riesce, lo faccio muto',e)}
     try{fatto={video:await registra(scena,g,via,pcm,{avanti,controllo}),musica:pcm?brano:'',chiesta:brano,suona:!!pcm}}
     catch(e){if(e instanceof Fermato||!pcm)throw e;console.warn('video: la registrazione con la musica non riesce',e);fatto={video:await registra(scena,g,via,null,{avanti,controllo}),musica:'',chiesta:brano,suona:false}}
    }
    return {...come,...fatto,ms:Math.round(performance.now()-inizio)};
   }catch(e){if(e instanceof Fermato)throw e;guasto=e;console.warn('video: questa strada non va, provo la prossima',via.config?.codec||via.tipo,e)}
  }
  throw guasto;
 }finally{scena.libera()}
}

// ---- Il riquadro nella pagina: prende il posto della cartolina finché il video serve, poi rimette tutto com'era.
const crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e};
const tasto=(testo,fa,classe,icona)=>{const b=crea('button',null,classe);b.type='button';if(icona){b.innerHTML=icona;b.dataset.icon='si'}b.append(crea('span',testo));b.onclick=fa;return b};
const scrivi=(b,testo)=>{b.lastElementChild.textContent=testo};
// «Senza musica» si ricorda anche domani; il brano cambiato a mano vale per quella cartolina, finché l'app resta aperta
const MUTO='buongiorno-musica',cambiati=new Map();
const vuoleMusica=()=>{try{return localStorage.getItem(MUTO)!=='no'}catch{return true}},ricorda=si=>{try{if(si)localStorage.removeItem(MUTO);else localStorage.setItem(MUTO,'no')}catch{/* vale per questa volta */}};

/**
 * La musica nel riquadro: «Con la musica / Senza musica», il nome del brano, «Ascolta» e «Un'altra musica».
 * cambiata(): il brano non è più quello di prima. nelVideo(suona): se il video è pronto lo fa sentire (o tacere) e dice true; se no il brano suona da solo.
 * parla(): c'è la voce di papà? occupata(): la sta registrando adesso? Intanto gli altri tasti aspettano.
 */
function riquadroMusica({musiche,quale,cambiata,nelVideo,parla,occupata,icone}){
 let con=vuoleMusica(),k=cambiati.get(quale)||0,altoparlante=null,fonte=null,sentendo=false,richiesta=0;
 const box=crea('div',null,'musica'),nome=crea('p',null,'musicaNome'),brano=()=>con?musiche[k]:'';
 const mostra=()=>{
  si.setAttribute('aria-pressed',String(con));no.setAttribute('aria-pressed',String(!con));si.disabled=no.disabled=occupata();altra.disabled=occupata()||!con;ascolta.disabled=occupata()||(!con&&!parla());
  nome.textContent=con?nomeBrano(musiche[k]):parla()?'Solo la tua voce.':'Il video è muto.';scrivi(ascolta,sentendo?'Silenzio':'Ascolta');
 };
 const zitto=()=>{richiesta++;sentendo=false;if(fonte){fonte.onended=null;try{fonte.stop()}catch{/* già finita */}fonte=null}nelVideo(false);mostra()};
 const senti=async()=>{
  zitto();const io=richiesta,scelto=brano();if(!scelto&&!parla())return;sentendo=true;mostra();
  if(nelVideo(true))return;
  try{
   altoparlante||=new AudioContext();const parte=altoparlante.resume(),pcm=await suonoDi(scelto);await parte;if(io!==richiesta)return;
   const b=altoparlante.createBuffer(2,pcm.sinistra.length,FREQUENZA);b.copyToChannel(pcm.sinistra,0);b.copyToChannel(pcm.destra,1);
   fonte=altoparlante.createBufferSource();fonte.buffer=b;fonte.connect(altoparlante.destination);fonte.onended=()=>{fonte=null;sentendo=false;mostra()};fonte.start();
  }catch(e){console.warn('la musica non si sente',e);if(io===richiesta)zitto()}
 };
 const accendi=x=>{if(con===x)return;con=x;ricorda(x);zitto();cambiata(false)};
 const si=tasto('Con la musica',()=>accendi(true)),no=tasto('Senza musica',()=>accendi(false)),ascolta=tasto('Ascolta',()=>{if(sentendo)zitto();else senti()},'',icone.ascolta);
 const altra=tasto('Un’altra musica',()=>{k=(k+1)%musiche.length;cambiati.set(quale,k);zitto();if(!cambiata(true))senti()},'',icone.altra);
 nome.setAttribute('role','status');box.setAttribute('role','group');box.setAttribute('aria-label','La musica del video');box.append(si,no,nome,ascolta,altra);mostra();
 return {box,brano,senti,zitto,mostra,segna(suona){sentendo=suona;mostra()},chiudi(){zitto();altoparlante?.close().catch(()=>{});altoparlante=null}};
}

/**
 * Apre il riquadro, prepara il video e lo fa vedere. Finisce quando papà torna alla cartolina.
 * carta: la tela della cartolina ferma. nome: nome del file, senza .mp4. dire: avviso in fondo alla pagina. scarica(blob, nome). mandata(): dopo l'invio.
 */
export async function apriVideo(dati,{occasione='',carta,nome,dire,scarica,mandata,icone={}}){
 // prima di disegnare si guarda se qui la musica si può mettere: dove non si può il riquadro resta com'era e il video è muto
 const vie=await strade(dati.model==='papa'?'alta':'bassa',{tutte:true}),sa=vie[0]?.modo==='codifica'?!!await suonoPossibile():!!vie[0]?.conSuono;
 return new Promise(chiuso=>{
  const studio=carta.closest('.studio'),posto=carta.parentElement,fermo=matchMedia('(prefers-reduced-motion:reduce)').matches,stop=new AbortController();
  const tela=crea('canvas',null,'cartaVideo'),barra=crea('div',null,'moveBar videoBar'),stato=crea('p'),linea=crea('progress'),tasti=crea('div',null,'moveTools');
  stato.setAttribute('role','status');stato.tabIndex=-1;linea.max=100;linea.value=0;linea.setAttribute('aria-label','Quanto manca al video');barra.setAttribute('role','region');barra.setAttribute('aria-label','Video della cartolina');
  tela.setAttribute('aria-hidden','true');let indirizzo='',vista=null,sveglia=null,pronto=null,file=null,giro=0,sistemo=false,invia=null,salva=null,voce=null;
  const chiudi=()=>{
   stop.abort();voce?.chiudi();musica?.chiudi();vista?.pause();vista?.removeAttribute('src');vista?.load();if(indirizzo)URL.revokeObjectURL(indirizzo);indirizzo='';pronto=null;
   vista?.remove();tela.remove();tela.width=0;barra.remove();carta.hidden=false;studio.classList.remove('conVideo');document.removeEventListener('visibilitychange',riaccendi);removeEventListener('hashchange',chiudi);sveglia?.release?.().catch(()=>{});sveglia=null;chiuso();
  };
  // lo schermo resta acceso mentre si prepara, dove si può
  const accendi=()=>navigator.wakeLock?.request('screen').then(s=>{if(stop.signal.aborted||vista)s.release().catch(()=>{});else sveglia=s}).catch(()=>{}),riaccendi=()=>{if(document.hidden){musica?.zitto();voce?.smetti()}else if(!vista&&!stop.signal.aborted)accendi()};

  // ---- la musica: finché il video non c'è suona da sola, poi si sente dentro il video (una volta, dall'inizio: poi torna muto e continua a girare)
  const musica=!sa?null:riquadroMusica({musiche:musichePer(dati.d.data,dati.d.momento,occasione),quale:[dati.d.data,dati.d.momento,occasione].join('/'),icone,parla:()=>!!voce?.voce(),occupata:()=>!!voce?.occupata(),
   nelVideo(suona){
    if(!vista||!pronto?.suona)return false;
    vista.muted=!suona;vista.loop=!suona;if(suona||(!fermo&&vista.paused)){if(suona)vista.currentTime=0;vista.play().catch(()=>{vista.muted=true;musica.segna(false)})}else if(fermo)vista.pause();
    return true;
   },
   cambiata(poiSuona){if(!pronto)return false;cambiaMusica(poiSuona);return true}});      // true: il brano nuovo lo farà sentire il video
  /** Un'altra musica (o nessuna) sotto lo stesso video: i fotogrammi sono già pronti, ci vuole un attimo. Conta solo l'ultimo tocco. */
  async function cambiaMusica(poiSuona){
   const io=++giro,brano=musica.brano(),vecchio=()=>io!==giro||stop.signal.aborted;
   if(!pronto.conMusica){rifai();return}
   sistemo=true;siPuoMandare();dici('Un attimo: sistemo il suono…');
   try{const r=await pronto.conMusica(brano,voce?.voce());if(vecchio())return;Object.assign(pronto,r);await monta(r.video);if(vecchio())return;dillo(poiSuona&&r.suona);if(poiSuona&&r.suona)musica.senti()}
   catch(e){if(!vecchio()){console.error(e);guasto()}}
  }
  // la riga di stato non si accorcia finché il video non è di nuovo pronto: il tasto su cui papà tiene il dito non deve scappare
  const dici=t=>{stato.style.minHeight=stato.offsetHeight+'px';stato.textContent=t};
  // non si manda un video a metà: né mentre si cambia il suono, né mentre papà parla
  const siPuoMandare=()=>{for(const b of [invia,salva])if(b)b.disabled=sistemo||!!voce?.occupata()};
  // «Aggiungi la tua voce»: se qui si può si guarda mentre il video si prepara, così i tasti compaiono tutti insieme e niente si sposta sotto il dito
  const perVoce=musica&&import('./voce.js').then(async m=>await m.puoParlare()?m:null).catch(e=>{console.warn('video: niente voce',e);return null});
  const aggiungiVoce=({riquadroVoce})=>{
   voce=riquadroVoce({icona:icone.voce,zitto:()=>musica.zitto(),dire:dici,occupato(){musica.mostra();siPuoMandare()},cambiata(){musica.mostra();cambiaMusica(true)}});musica.box.append(voce.box);
  };
  const ferma=tasto('Ferma',()=>{dire('Video fermato.');chiudi()});ferma.classList.add('largo');

  const guasto=()=>{musica?.zitto();musica?.box.remove();linea.remove();stato.textContent='Su questo telefono il video non riesce. La cartolina si manda come sempre, con «Invia su WhatsApp».';tasti.replaceChildren(tasto('Torna alla cartolina',chiudi,'primary'));vista?.remove();tela.remove();carta.hidden=false};
  /** Mette il file nel riquadro e lo prepara per l'invio. */
  async function monta(video){
   const nuovo=URL.createObjectURL(video);file=new File([video],nome+'.mp4',{type:'video/mp4'});
   if(!vista){
    vista=crea('video',null,'cartaVideo');Object.assign(vista,{muted:true,loop:true,playsInline:true,autoplay:!fermo,controls:true,disablePictureInPicture:true});vista.setAttribute('playsinline','');vista.setAttribute('controlslist','nodownload noplaybackrate noremoteplayback');vista.setAttribute('aria-label','Il video della cartolina: '+(carta.getAttribute('aria-label')||''));
    vista.addEventListener('ended',()=>{vista.muted=true;vista.loop=true;musica?.segna(false);if(!fermo){vista.currentTime=0;vista.play().catch(()=>{})}});
    // papà può usare anche l'altoparlante che c'è sul video: il tasto «Ascolta» lo segue
    vista.addEventListener('volumechange',()=>{if(vista.muted===vista.loop)return;vista.loop=vista.muted;musica?.segna(!vista.muted)});
   }
   if(vista.isConnected){vista.style.width=vista.offsetWidth+'px';vista.style.height=vista.offsetHeight+'px'}      // mentre il file nuovo si apre il posto resta quello, se no la pagina salta
   vista.muted=true;vista.loop=true;vista.src=nuovo;if(indirizzo)URL.revokeObjectURL(indirizzo);indirizzo=nuovo;
   await new Promise((si,no)=>{vista.onloadeddata=si;vista.onerror=()=>no(vista.error||Error('il video non si apre'));setTimeout(si,6000)});vista.onerror=null;vista.style.width=vista.style.height='';
  }
  /** Il video è pronto: che cosa c'è dentro e come si sente. siSente: la musica parte da sola proprio adesso, il tasto non serve. */
  const dillo=siSente=>{
   const parla=!!voce?.voce(),manca=(pronto.chiesta||parla)&&!pronto.suona,suoni=[pronto.musica&&'la musica',parla&&'la tua voce'].filter(Boolean).join(' e ');      // il suono era voluto e non è riuscito: si dice, se no papà crede di averlo mandato
   stato.textContent=manca?'Il video è pronto, ma è muto: su questo telefono il suono non riesce.':'Il video è pronto.'+(suoni&&!siSente?' Per sentire '+suoni+' tocca «Ascolta».':'');stato.style.minHeight='';sistemo=false;siPuoMandare();
   if(manca)musica.box.remove();
  };

  /** Prepara tutto da capo: la prima volta, e quando si cambia musica a un video che il browser ha registrato in diretta. */
  function rifai(){
   vista?.remove();if(vista){vista.pause();vista=null}pronto=null;linea.value=0;stato.textContent='Preparo il video: ci vuole qualche secondo.';tasti.replaceChildren(ferma);barra.replaceChildren(stato,linea,...(musica?[musica.box]:[]),tasti);
   // chi preferisce meno movimento vede la cartolina ferma e la linea che avanza; gli altri vedono il video che nasce
   if(fermo)carta.hidden=false;else{tela.width=720;tela.height=dati.model==='papa'?1280:900;posto.append(tela);carta.hidden=true;tela.getContext('2d',{willReadFrequently:true,alpha:false}).drawImage(carta,0,0,tela.width,tela.height)}
   accendi();
   preparaVideo(dati,{occasione,tela,segnale:stop.signal,musica:()=>musica?.brano()||'',avanti:q=>{linea.value=Math.round(q*100)}}).then(async r=>{
    if(stop.signal.aborted)return;
    await monta(r.video);const microfono=await Promise.race([perVoce,new Promise(si=>setTimeout(si,1500))]);if(stop.signal.aborted)return;
    pronto=r;tela.remove();posto.append(vista);carta.hidden=true;tela.width=0;linea.remove();sveglia?.release?.().catch(()=>{});sveglia=null;if(!fermo)vista.play().catch(()=>{});
    const condivide=!!navigator.canShare?.({files:[file]});let mandando=false;
    salva=tasto('Salva il video',()=>{scarica(file,file.name);dire('Video salvato: lo trovi tra i file scaricati.')},'',icone.salva);
    invia=tasto('Invia il video',async()=>{
     // la condivisione deve partire dentro il tocco: per questo prima si prepara e poi si manda
     if(mandando)return;mandando=true;musica?.zitto();
     try{await navigator.share({files:[file]});mandata();stato.textContent='Mandato. Puoi mandarlo anche a qualcun altro.'}
     catch(e){if(e.name!=='AbortError'){scarica(file,file.name);dire('Non riesco ad aprire WhatsApp: ho salvato il video tra i file scaricati.')}}finally{mandando=false}
    },'primary',icone.invia);
    if(!condivide){salva.className='primary';salva.classList.add('largo')}
    if(microfono&&!voce&&r.conMusica&&(r.suona||!r.chiesta))aggiungiVoce(microfono);
    dillo();tasti.replaceChildren(...(condivide?[invia]:[]),salva,tasto('Torna alla cartolina',chiudi,condivide?'':'largo'));(condivide?invia:salva).focus({preventScroll:true});
    if(musica&&r.chiesta!==musica.brano())cambiaMusica(false);                    // ha cambiato idea proprio mentre il file si chiudeva
   }).catch(e=>{if(stop.signal.aborted)return;console.error(e);guasto()});
  }
  rifai();posto.after(barra);studio.classList.add('conVideo');posto.scrollIntoView({block:'start',behavior:fermo?'auto':'smooth'});document.addEventListener('visibilitychange',riaccendi);
  addEventListener('hashchange',chiudi);                                      // chi va in un'altra pagina dell'app ritrova la cartolina, non un video vecchio
 });
}
