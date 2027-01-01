// «Aggiungi la tua voce»: papà tiene premuto, parla per sei secondi al massimo e la musica del video si abbassa mentre parla. Il permesso del microfono si
// chiede solo in quel momento. La registrazione resta nella memoria di questa pagina: finisce soltanto dentro il video, non si salva, non va in rete, e
// sparisce quando si chiude il riquadro. Si carica solo dopo «Fai un video» (vedi video.js).
import {rifinisci,sonorita,FREQUENZA} from './musica.js';

export const MASSIMO=6;
const SR=FREQUENZA,ARRIVA=.45,SOTTO=.2;                                        // la voce comincia a 0,45 secondi; sotto la voce la musica scende di 14 decibel

/** Qui si può registrare? No nelle APK, dove il browser non ha il microfono e se il permesso è già stato negato. */
export async function puoParlare(){
 if(window.Android||!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder!=='function')return false;
 try{return (await navigator.permissions.query({name:'microphone'})).state!=='denied'}catch{return true}
}

/** Quanto è forte il suono, un pezzetto alla volta. */
const forze=(x,Q)=>Float64Array.from({length:Math.ceil(x.length/Q)},(_,k)=>{let s=0;const a=Math.min(x.length,(k+1)*Q);for(let i=k*Q;i<a;i++)s+=x[i]**2;return Math.sqrt(s/(a-k*Q))});
/** Le parole troppo forti scendono e quelle deboli salgono un poco: di solito la prima è la più forte, perché il telefono non si è ancora regolato. */
function livella(v){
 const Q=480,f=forze(v,Q),n=f.length,medio=[...f].sort((a,b)=>a-b)[n*.7|0]||1e-6;let l=medio;
 const g=Array.from(f,(x,k)=>{x=Math.max(x,f[k+1]||0,f[k+2]||0);l+=(x-l)*(x>l?.7:.08);return Math.min(1.8,Math.max(.2,(medio/l)**.75))});
 for(let i=0;i<v.length;i++){const p=Math.max(0,i/Q-.5),k=Math.min(n-1,p|0),q=p-k;v[i]*=g[k]*(1-q)+g[Math.min(n-1,k+1)]*q}
}
/** Toglie il rimbombo e i silenzi prima e dopo, e porta la voce al volume giusto. null = non ha parlato nessuno. */
export function pulisci(x){
 const w=2*Math.PI*85/SR,al=Math.sin(w)/1.414,c=Math.cos(w),a0=1+al,y=new Float64Array(x.length);let x1=0,x2=0,y1=0,y2=0;
 for(let i=0;i<x.length;i++){const v=((1+c)/2*(x[i]-2*x1+x2)+2*c*y1-(1-al)*y2)/a0;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}
 const Q=960,f=forze(y,Q);f[0]=f[1]=0;                                         // i primi centesimi sono lo scatto del microfono
 // chi parla fa pause: un soffio debole e sempre uguale è il rumore della stanza
 const ordine=[...f].sort((a,b)=>a-b),basso=ordine[ordine.length*.1|0]||0,forte=ordine.at(-5)||0;if(forte<.004||(forte<.04&&forte<basso*2.5))return null;
 // il fruscio può essere diverso all'inizio e alla fine, perché il telefono si regola da solo: si misura nei due punti
 const soglia=b=>Math.min(forte*.3,Math.max(forte*.05,b*2,.0015)),apre=soglia(Math.min(...f.slice(2,20))),chiude=soglia(Math.min(...f.slice(-20)));
 const prima=f.findIndex((x,k)=>x>apre&&f[k+1]>apre&&f[k+2]>apre),ultima=f.findLastIndex((x,k)=>x>chiude&&f[k-1]>chiude&&f[k-2]>chiude);if(prima<0||ultima<prima)return null;
 const da=Math.max(0,prima*Q-SR*.08|0),a=Math.min(y.length,(ultima+1)*Q+SR*.16|0,da+MASSIMO*SR),v=Float32Array.from(y.subarray(da,a)),n=v.length;livella(v);
 const su=SR*.015|0,giu=SR*.06|0;for(let i=0;i<su;i++)v[i]*=i/su;for(let i=0;i<giu;i++)v[n-1-i]*=i/giu;
 // una registrazione corta si misura ripetuta: sotto i quattro decimi di secondo la norma non dà un numero
 const lunga=n<SR/2?Float32Array.from({length:SR},(_,i)=>v[i%n]):v,g=Math.min(20,10**((-15-sonorita([lunga,lunga]))/20));for(let i=0;i<n;i++)v[i]*=g;
 return v;
}
/** La musica (o il silenzio, se è null) con sopra la voce. */
export async function mescola(musica,voce,{durata=8,respiro=()=>{}}={}){
 const n=Math.round(durata*SR),da=ARRIVA*SR|0,a=da+voce.length,scende=SR*.25|0,sale=SR*.6|0,sx=new Float64Array(n),dx=new Float64Array(n);
 for(let i=0;i<n;i++){
  const p=i<da?Math.max(0,1-(da-i)/scende):i<a?1:Math.max(0,1-(i-a)/sale),g=1-(1-SOTTO)*p*p*(3-2*p),v=i>=da&&i<a?voce[i-da]:0;
  sx[i]=(musica?musica.sinistra[i]*g:0)+v;dx[i]=(musica?musica.destra[i]*g:0)+v;
 }
 const [sinistra,destra]=await rifinisci(sx,dx,{respiro});return {sinistra,destra,frequenza:SR,durata};
}

/**
 * Il tasto: si tiene premuto e si parla, come per i messaggi vocali; chi preferisce può toccare una volta per cominciare e una per finire (vale anche per la
 * tastiera). zitto(): fa tacere la musica. cambiata(): la voce è nuova, o non c'è più. dire(testo): la riga di stato del riquadro. occupato(): comincia o
 * finisce di ascoltare (si chiede a occupata()).
 */
export function riquadroVoce({icona='',zitto,cambiata,dire,occupato}){
 let voce=null,fase='',premuto=false,ferma=false,tocco=0,dove=[0,0],attesa=0,quando=0,flusso=null,rec=null,ore=0,giro=0;
 const crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e};
 const box=crea('div',null,'voce'),parla=crea('button',null,'voceParla'),che=crea('b'),come=crea('small'),togli=crea('button','Togli la voce');parla.type=togli.type='button';
 parla.innerHTML=icona;const righe=crea('span');righe.append(che,come);parla.append(righe);box.append(parla,togli);
 const mostra=()=>{
  parla.classList.toggle('ascolto',fase==='ascolto');parla.disabled=fase==='lavoro';togli.hidden=!voce||!!fase;box.classList.toggle('conVoce',!togli.hidden);
  if(fase==='ascolto'){che.textContent='Ti ascolto… '+Math.max(0,Math.ceil(MASSIMO-(performance.now()-quando)/1000));come.textContent=premuto?'lascia quando hai finito':'tocca quando hai finito'}
  else{che.textContent=fase?'Un momento…':voce?'Rifai la voce':'Aggiungi la tua voce';come.textContent=fase==='lavoro'?'\u00a0':voce&&!fase?'':'tieni premuto e parla'}
 };
 const passa=f=>{fase=f;mostra();occupato()};
 const spegni=()=>{clearInterval(ore);for(const t of flusso?.getTracks()||[])t.stop();flusso=null;rec=null};
 async function comincia(){
  clearTimeout(attesa);attesa=0;const io=++giro;zitto();passa('attesa');
  let daChiedere=false;try{daChiedere=(await navigator.permissions.query({name:'microphone'})).state==='prompt'}catch{/* non si sa */}
  try{
   const f=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
   if(io!==giro){for(const t of f.getTracks())t.stop();return}
   flusso=f;
   // la prima volta il telefono ha appena chiesto il permesso: il dito non è più sul tasto, e si ricomincia con calma
   if(daChiedere&&!premuto){spegni();passa('');dire('Bene: adesso tieni premuto il tasto e parla.');return}
   const pezzi=[];rec=new MediaRecorder(flusso);rec.ondataavailable=e=>{if(e.data.size)pezzi.push(e.data)};rec.onstop=()=>{const tipo=rec?.mimeType;spegni();if(io===giro)finita(new Blob(pezzi,{type:tipo}),io)};
   await new Promise((si,no)=>{rec.onstart=si;rec.onerror=()=>no(Error('il microfono non parte'));setTimeout(rec.onerror,4000);rec.start(200)});if(io!==giro)return;
   quando=performance.now();passa('ascolto');dire('Parla: ti ascolto.');
   ore=setInterval(()=>{if(performance.now()-quando>=MASSIMO*1000)smetti();else mostra()},120);
   if(!premuto&&ferma)smetti();                                                // ha già lasciato il tasto dopo averlo tenuto
  }catch(e){
   if(io!==giro)return;if(rec)rec.onstop=null;spegni();passa('');                 // se intanto si è ricominciato, il microfono acceso è quello nuovo
   if(e.name==='NotAllowedError'||e.name==='SecurityError'){box.remove();dire('Senza il permesso del microfono la voce non si può aggiungere. Il video va bene com’è.')}
   else{console.warn('voce:',e);dire('Il microfono non risponde. Il video va bene com’è.')}
  }
 }
 // si ascolta ancora un quarto di secondo: l'ultima sillaba arriva quando il dito si è già alzato
 const smetti=()=>{if(fase!=='ascolto')return;clearInterval(ore);passa('lavoro');const r=rec;setTimeout(()=>{if(r.state!=='inactive')r.stop()},250)};
 async function finita(blob,io){
  let nuova=null;try{const b=await new OfflineAudioContext(1,SR,SR).decodeAudioData(await blob.arrayBuffer());nuova=pulisci(b.getChannelData(0))}catch(e){console.warn('voce:',e)}
  if(io!==giro)return;
  if(!nuova){passa('');dire('Non ho sentito niente. Riprova: tieni premuto e parla vicino al telefono.');return}
  voce=nuova;passa('');cambiata();
 }
 parla.addEventListener('pointerdown',e=>{
  if(e.button)return;e.preventDefault();parla.focus({preventScroll:true});try{parla.setPointerCapture(e.pointerId)}catch{/* fa lo stesso */}
  if(fase==='ascolto'){smetti();return}if(fase)return;premuto=true;ferma=false;tocco=e.timeStamp;dove=[e.clientX,e.clientY];clearTimeout(attesa);attesa=setTimeout(comincia,140);
 });
 // chi striscia subito il dito voleva scorrere la pagina, non parlare (si guarda l'ora del tocco: su un telefono lento gli avvisi arrivano in ritardo)
 const smonta=()=>{giro++;fase='';clearTimeout(attesa);attesa=0;premuto=false;if(rec&&rec.state!=='inactive')try{rec.stop()}catch{/* già fermo */}spegni()},niente=()=>{smonta();passa('')};
 parla.addEventListener('pointermove',e=>{if(premuto&&e.timeStamp-tocco<220&&Math.hypot(e.clientX-dove[0],e.clientY-dove[1])>14)niente()});
 // un tocco breve non basta a parlare: vale come «comincia», e il prossimo tocco finisce
 const lascia=e=>{if(!premuto)return;if(attesa&&e.type!=='pointerup'){niente();return}premuto=false;ferma=e.timeStamp-tocco>450;if(attesa)comincia();else if(fase==='ascolto'){if(ferma)smetti();else mostra()}};
 for(const t of ['pointerup','pointercancel','lostpointercapture'])parla.addEventListener(t,lascia);
 parla.addEventListener('contextmenu',e=>e.preventDefault());                  // tenere premuto non deve aprire il menu del telefono
 parla.addEventListener('click',e=>{if(e.detail)return;if(fase==='ascolto')smetti();else if(!fase){premuto=ferma=false;comincia()}});       // la tastiera, o il lettore di schermo
 togli.onclick=()=>{voce=null;mostra();parla.focus({preventScroll:true});cambiata()};mostra();
 return {box,voce:()=>voce,occupata:()=>!!fase,smetti,chiudi(){smonta();voce=null}};
}
