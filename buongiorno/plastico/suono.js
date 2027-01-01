// Il fischio della locomotiva e quattro sbuffi, fatti dal programma: nessuna registrazione. Suona solo quando papà la tocca, un secondo e mezzo, piano.
const NOTE=[[784,.5],[988,.34],[1176,.2]];                  // tre canne accordate, come nei fischi a vapore

/** Mette il suono in un contesto audio (quello vero, o uno che scrive in memoria per le prove). da: a che secondo comincia. Restituisce quando finisce. */
export function componi(ctx,da=0){
 const uscita=ctx.createGain(),rumore=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.8),ctx.sampleRate),r=rumore.getChannelData(0);let q=1;
 for(let i=0;i<r.length;i++){q=q*16807%2147483647;r[i]=q/1073741823.5-1}
 uscita.gain.value=.17;uscita.connect(ctx.destination);
 const soffio=(quando,dura,tipo,hz,Q,forza,sale)=>{
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=rumore;s.loop=true;f.type=tipo;f.frequency.value=hz;f.Q.value=Q;
  g.gain.setValueAtTime(0,quando);g.gain.linearRampToValueAtTime(forza,quando+sale);g.gain.exponentialRampToValueAtTime(.0004,quando+dura);g.gain.linearRampToValueAtTime(0,quando+dura+.02);
  s.connect(f).connect(g).connect(uscita);s.start(quando);s.stop(quando+dura+.03);
 };
 const fischio=(quando,dura)=>{
  for(const [hz,forza] of NOTE){
   const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';
   o.frequency.setValueAtTime(hz*.9,quando);o.frequency.linearRampToValueAtTime(hz,quando+.09);o.frequency.setValueAtTime(hz,quando+dura-.12);o.frequency.linearRampToValueAtTime(hz*.93,quando+dura+.05);
   g.gain.setValueAtTime(0,quando);g.gain.linearRampToValueAtTime(forza,quando+.05);g.gain.setValueAtTime(forza,quando+dura-.12);g.gain.linearRampToValueAtTime(0,quando+dura+.05);
   o.connect(g).connect(uscita);o.start(quando);o.stop(quando+dura+.06);
  }
  soffio(quando,dura,'bandpass',2300,.8,.32,.03);
 };
 fischio(da+.02,.26);fischio(da+.4,.52);
 [1.02,1.24,1.43,1.6].forEach((t,i)=>soffio(da+t,.17,'lowpass',820,.6,.75-.12*i,.012));
 return da+1.8;
}

let ctx=null,fino=0;
/** Fischia. Da chiamare dentro un tocco: i telefoni non fanno suonare le pagine da sole. */
export function fischia(){
 try{
  ctx||=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  if(ctx.currentTime<fino-.9)return false;fino=componi(ctx,ctx.currentTime+.01);return true;      // chi tocca tre volte di fila non sente tre fischi uno sull'altro
 }catch{return false}
}
export function silenzio(){try{ctx?.close().catch(()=>{})}catch{/* già chiuso */}ctx=null;fino=0}
