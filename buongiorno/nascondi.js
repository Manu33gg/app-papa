// «Trova il biglietto»: un gioco per chi riceve la cartolina. Nella foto, dove non ci sono scritte, si nasconde un minuscolo biglietto del treno, inclinato e
// intonato a quello che ha intorno; guardando bene si trova sempre. Vale per le foto dell'app e per quelle di papà, nell'immagine e nel video.
// Si carica solo quando papà mette la spunta in «Personalizza». Il posto si sceglie qui; lo disegnano papa.js e art.js insieme alla foto.
export const DOMANDA='C’è un biglietto nascosto: lo trovi?';
const LARGO=74,ALTO=42,PASSO=4,GIRO=Math.PI*2;                                // il biglietto, in punti della cartolina (1080 di larghezza): su un telefono è grande come un'unghia
// dove si vede la foto nei modelli che hanno riquadri fissi: [da x, da y, a x, a y]; nella cartolina di papà si guardano i riquadri veri
const ZONE={cartolina:[70,425,1010,735],notte:[70,425,1010,735],polaroid:[170,255,890,630]};
const fra=(a,b,v)=>Math.min(b,Math.max(a,v)),liscio=(a,b,x)=>{const p=fra(0,1,(x-a)/(b-a));return p*p*(3-2*p)};
/** Un dado truccato: la stessa cartolina nasconde il biglietto sempre nello stesso posto. */
export function dado(testo){let h=2166136261;for(const c of testo)h=Math.imul(h^c.charCodeAt(0),16777619);h>>>=0;return()=>{h=h+0x6D2B79F5|0;let v=Math.imul(h^h>>>15,1|h);v=v+Math.imul(v^v>>>7,61|v)^v;return((v^v>>>14)>>>0)/4294967296}}

/** I riquadri coperti dalle scritte, con il loro contorno: [x0, y0, x1, y1]. */
const coperti=carta=>(carta._blocchi||[]).map(b=>[b.x-14,b.y-14,b.x+b.w+14,b.y+b.h+14]);
const toccano=(x,y,l,[a,b,c,d])=>x+l>a&&x-l<c&&y+l*.72>b&&y-l*.72<d;
/** Il biglietto in quel punto finirebbe sotto una scritta? (succede se papà sposta i testi) */
export const coperto=(carta,p)=>coperti(carta).some(r=>toccano(p.x,p.y,LARGO*.62,r));

/**
 * Sceglie dove nasconderlo, guardando la cartolina già disegnata (senza biglietto). Il posto buono è un po' mosso (foglie, sassi, tetti), né nero né bianco,
 * lontano dalle scritte e dai colori della pelle: su un viso no. Restituisce {x, y, gira, colore} oppure null se non c'è un angolo libero.
 * lontano: un posto da non ripetere (serve a «Cambia posto»).
 */
export function posto(carta,modello,seme,lontano=null){
 const W=Math.round(carta.width/PASSO),H=Math.round(carta.height/PASSO),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(carta,0,0,W,H);const d=g.getImageData(0,0,W,H).data;c.width=0;
 // somme progressive: media, quanto è mosso e quanta «pelle» c'è in qualunque rettangolo, in quattro letture
 const w=W+1,S=new Float64Array(w*(H+1)),Q=new Float64Array(w*(H+1)),P=new Float64Array(w*(H+1));
 for(let y=0;y<H;y++){let s=0,q=0,p=0;for(let x=0;x<W;x++){
  const i=(y*W+x)*4,r=d[i],v=d[i+1],b=d[i+2],l=r*.299+v*.587+b*.114,cb=128+(b-l)*.564,cr=128+(r-l)*.713;s+=l;q+=l*l;if(l>60&&cb>85&&cb<124&&cr>137&&cr<170)p++;
  const k=(y+1)*w+x+1;S[k]=S[k-w]+s;Q[k]=Q[k-w]+q;P[k]=P[k-w]+p}}
 const zona=(T,x,y,a,b)=>{const x0=fra(0,W,x-a),x1=fra(0,W,x+a),y0=fra(0,H,y-b),y1=fra(0,H,y+b);return [T[y1*w+x1]-T[y0*w+x1]-T[y1*w+x0]+T[y0*w+x0],(x1-x0)*(y1-y0)]};
 const mosso=(x,y,a,b)=>{const [s,n]=zona(S,x,y,a,b),[q]=zona(Q,x,y,a,b);return [s/n,Math.sqrt(Math.max(0,q/n-(s/n)**2))]};
 const papa=modello==='papa',fregio=(carta._blocchi||[]).some(b=>b.id==='fregio'),[X0,Y0,X1,Y1]=papa?[64,fregio?790:650,1016,1868]:ZONE[modello]||ZONE.cartolina,via=papa?coperti(carta):[],buoni=[];
 for(let y=Y0+LARGO/2;y<=Y1-LARGO/2;y+=20)for(let x=X0+LARGO/2;x<=X1-LARGO/2;x+=20){
  if(via.some(r=>toccano(x,y,LARGO*.62,r)))continue;
  const a=Math.round(x/PASSO),b=Math.round(y/PASSO),[m,t]=mosso(a,b,10,7),[,T]=mosso(a,b,24,17),[p,n]=zona(P,a,b,16,14);
  const voto=(.12+.88*liscio(5,17,t)*(1-liscio(52,82,t)))*(.1+.9*liscio(26,58,m)*(1-liscio(206,240,m)))*(1-.94*liscio(.12,.4,p/n))*(.55+.45*liscio(8,34,T))*(lontano&&Math.hypot(x-lontano.x,y-lontano.y)<240?.02:1);
  buoni.push([voto,x,y]);
 }
 if(!buoni.length)return null;
 buoni.sort((a,b)=>b[0]-a[0]);const r=dado(seme),scelti=buoni.filter((b,i)=>i<8||(i<buoni.length*.16&&b[0]>buoni[0][0]*.55)),[,x,y]=scelti[Math.floor(r()*scelti.length)];
 // il colore di quello che c'è intorno
 let R=0,V=0,B=0,n=0;const a=Math.round(x/PASSO),b=Math.round(y/PASSO);for(let j=-9;j<=9;j++)for(let i=-13;i<=13;i++){const k=(fra(0,H-1,b+j)*W+fra(0,W-1,a+i))*4;R+=d[k];V+=d[k+1];B+=d[k+2];n++}
 return {x,y,gira:(r()<.5?-1:1)*(.2+r()*.45)+(r()<.25?Math.PI/2:0),colore:[R/n,V/n,B/n]};
}

/** Il biglietto: cartoncino chiaro con i due tagli tondi, la fascia rossa e le righe stampate, sfumato verso i colori che ha intorno. Stacca quanto basta: né un fanale né un trucco (un po' di più in basso, dove il velo della cartolina lo scurisce). */
export function disegna(g,{x,y,gira,colore:[r,v,b]}){
 const luce=r*.299+v*.587+b*.114,stacco=(30+luce*.17)*(1+.45*liscio(1000,1850,y)),chiaro=luce<176,carta=[238,217,170],k=chiaro?fra(.14,.9,stacco/Math.max(20,216-luce)):0,base=chiaro?[r+(carta[0]-r)*k,v+(carta[1]-v)*k,b+(carta[2]-b)*k]:[r-46,v-52,b-66].map(c=>Math.max(0,c));
 const tinta=(c,q,a=1)=>`rgba(${base.map((n,i)=>Math.round(fra(0,255,n+(c[i]-n)*q))).join()},${a})`,w=LARGO/2,h=ALTO/2,taglio=5.5;
 g.save();g.translate(x,y);g.rotate(gira);
 g.beginPath();g.moveTo(-w+3,-h);g.lineTo(w-3,-h);g.quadraticCurveTo(w,-h,w,-h+3);g.lineTo(w,-taglio);g.arc(w,0,taglio,-Math.PI/2,Math.PI/2,true);g.lineTo(w,h-3);g.quadraticCurveTo(w,h,w-3,h);g.lineTo(-w+3,h);g.quadraticCurveTo(-w,h,-w,h-3);g.lineTo(-w,taglio);g.arc(-w,0,taglio,Math.PI/2,-Math.PI/2,true);g.lineTo(-w,-h+3);g.quadraticCurveTo(-w,-h,-w+3,-h);g.closePath();
 g.shadowColor='rgba(0,0,0,.42)';g.shadowBlur=6;g.shadowOffsetY=2.5;g.fillStyle=tinta(base,0,.95);g.fill();g.shadowColor='transparent';
 g.lineWidth=1.3;g.strokeStyle=tinta([70,44,22],.55,.75);g.stroke();
 g.save();g.clip();g.fillStyle=tinta([172,40,30],.6,.8);g.fillRect(-w,-h+6,LARGO,7);g.restore();
 // quello che c'è stampato: si legge solo ingrandendo
 g.fillStyle=tinta([48,28,16],.78,.86);g.textAlign='center';g.textBaseline='middle';g.font='700 10.5px "Lora",Georgia,serif';g.fillText('BIGLIETTO',0,1.5);g.font='600 6.7px "Lora",Georgia,serif';g.fillText('ANDATA E RITORNO',0,12);
 g.beginPath();g.arc(w-13,-h+9.5,2.6,0,GIRO);g.fillStyle=tinta([30,20,14],.7,.75);g.fill();                     // il buco del controllore
 g.restore();
}

/** Dove si trova, a parole: per chi non vede il cerchio. */
export const aParole=(p,alto)=>(p.y<alto*.45?'in alto':p.y>alto*.72?'in basso':'a metà')+(p.x<400?', a sinistra':p.x>680?', a destra':', verso il centro');
/** Fa vedere il punto a papà con un cerchio sopra la cartolina: non sta nell'immagine, quindi non parte con lei. */
export function indica(carta,p){
 const posto=carta.parentElement,r=carta.getBoundingClientRect(),q=posto.getBoundingClientRect(),k=r.width/1080,lato=Math.max(54,LARGO*1.9*k),e=document.createElement('span');document.querySelector('.eccolo')?.remove();
 if(getComputedStyle(posto).position==='static')posto.style.position='relative';
 e.className='eccolo';e.setAttribute('aria-hidden','true');e.style.cssText=`position:absolute;left:${r.left-q.left+p.x*k-lato/2}px;top:${r.top-q.top+p.y*k-lato/2}px;width:${lato}px;height:${lato}px;border:4px solid #ffd35c;border-radius:50%;box-shadow:0 0 0 3px #2b1a12b3,0 0 18px 6px #ffd35c80;pointer-events:none`;posto.append(e);
 const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,a=calmo?null:e.animate([{transform:'scale(2.6)',opacity:0},{transform:'scale(1)',opacity:1,offset:.45},{transform:'scale(1.12)',opacity:1,offset:.7},{transform:'scale(1)',opacity:1}],{duration:950,iterations:4,easing:'ease-out'});
 if(a)a.onfinish=()=>e.remove();else setTimeout(()=>e.remove(),4500);
}
