// Sa fare un video MP4 questo telefono? File piccolo, a parte: serve ad app.js per decidere se mostrare il tasto «Fai un video», e a video.js per sapere come.
// WhatsApp vuole un MP4 con H.264. Si prova dal più bello al più semplice: 720×1280, poi più piccolo (certi telefoni non codificano misure grandi).
// Tutte le misure sono multiple di 16, come vogliono i codificatori dei telefoni.
export const MISURE={alta:[[720,1280],[576,1024],[432,768]],bassa:[[720,896],[576,720],[432,544]]};
const PROFILI=['avc1.64001f','avc1.4d001f','avc1.42e01f','avc1.42001f'];
/** Quattro milioni e mezzo di bit al secondo a 720×1280: otto secondi stanno sotto i 6 MB anche con un codificatore che sfora un po'. */
export const bitAlSecondo=([w,h])=>Math.round(4.5e6*Math.sqrt(w*h/921600));

/**
 * Le strade possibili, dalla migliore: {modo:'codifica', misura, config} oppure {modo:'registra', misura, tipo}. Elenco vuoto = niente video.
 * Di suo si ferma alla prima buona; con «tutte» dà anche quelle di riserva: per ogni misura il profilo migliore e quello più semplice.
 */
export async function strade(forma='alta',{tutte=false}={}){
 const out=[];
 if(typeof VideoEncoder==='function'&&typeof VideoFrame==='function')for(const misura of MISURE[forma]){
  const buone=[];
  for(const codec of PROFILI){
   const config={codec,width:misura[0],height:misura[1],bitrate:bitAlSecondo(misura),framerate:30,latencyMode:'quality',avc:{format:'avc'}};
   try{if((await VideoEncoder.isConfigSupported(config)).supported){buone.push({modo:'codifica',misura,config});if(!tutte)return buone}}catch{/* questo profilo non c'è */}
  }
  out.push(...new Set([buone[0],buone.at(-1)].filter(Boolean)));
 }
 if(typeof MediaRecorder==='function'&&typeof HTMLCanvasElement.prototype.captureStream==='function'){
  const tipo=['video/mp4;codecs=avc1.42E01F','video/mp4;codecs=avc1','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t)),conSuono=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2'].find(t=>MediaRecorder.isTypeSupported(t))||'';
  if(tipo)out.push({modo:'registra',misura:MISURE[forma][0],tipo,conSuono});
 }
 return out;
}
/**
 * Come scrivere la musica: AAC, l'unico che WhatsApp vuole dentro un MP4. Lo sanno fare Chrome su Android, Windows e Mac, non su Linux; Windows accetta
 * solo questi quattro pesi. null = qui non si può: il video esce muto, come prima che ci fosse la musica.
 */
export async function suonoPossibile(){
 if(typeof AudioEncoder!=='function'||typeof AudioData!=='function')return null;
 for(const bitrate of [128000,96000,160000,192000]){
  const config={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate};
  try{if((await AudioEncoder.isConfigSupported(config)).supported)return config}catch{/* questo peso non c'è */}
 }
 return null;
}
