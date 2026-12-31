// Il tempo che fa, le luci e le feste nel video della cartolina (vedi scena.js e video.js). Si carica solo quando si tocca «Fai un video».
// Tutto è disegnato in punti del video (720×1280) e dipende solo dal tempo t, in secondi, e dal seme della cartolina: la stessa cartolina
// dà sempre lo stesso video. Ogni effetto ha una o più di queste parti, dalla più lontana alla più vicina a chi guarda:
//   foto(g,t,q)    sopra la foto e insieme a lei: segue il movimento lento della foto
//   aria(g,t,q)    davanti alla foto, sotto i veli che fanno leggere l'intestazione
//   cielo(g,t,q)   sopra i veli, dietro i riquadri
//   davanti(g,t,q) davanti ai riquadri: poche cose e leggere, perché le parole si devono leggere sempre
// q va da 1 a 0: quanto si vede l'effetto (alla fine del video resta la cartolina com'è).
import {SCOPPI,scoppia} from './papa.js';
import {categoriaMeteo} from './sfondi.js';
import {giorniSpeciali} from './locale.js';

export const LARGO=720,ALTO=1280;
const GIRO=Math.PI*2;
export const tra=(a,b,x)=>x<a?a:x>b?b:x;
export const liscio=(a,b,x)=>{const p=tra(0,1,(x-a)/(b-a));return p*p*(3-2*p)};
/** Una tela tenuta nella memoria del processore: qui si rilegge ogni fotogramma, e passare dalla scheda grafica sarebbe più lento e meno sicuro. */
export function tela(w,h,opaca=false){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d',{willReadFrequently:true,alpha:!opaca})]}
/** Un dado truccato: dallo stesso seme escono sempre gli stessi numeri. */
export function dado(seme){let h=seme>>>0;return()=>{h=h+0x6D2B79F5|0;let v=Math.imul(h^h>>>15,1|h);v=v+Math.imul(v^v>>>7,61|v)^v;return((v^v>>>14)>>>0)/4294967296}}
export const semeDa=testo=>{let h=2166136261;for(const c of testo)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const mischia=(a,b)=>{let h=Math.imul(a^b*0x9E3779B1,0x85EBCA6B);h=Math.imul(h^h>>>13,0xC2B2AE35);return((h^h>>>16)>>>0)/4294967296};
const disco=(raggio,passi)=>{const [c,g]=tela(raggio*2,raggio*2),s=g.createRadialGradient(raggio,raggio,0,raggio,raggio,raggio);passi.forEach(([p,col])=>s.addColorStop(p,col));g.fillStyle=s;g.fillRect(0,0,raggio*2,raggio*2);return c};

// ---- Guardare la foto: dov'è il cielo, da dove viene la luce, quali luci sono accese.
// La foto si divide in quadretti di 8 punti (90×160). Il cielo si cerca colonna per colonna dall'alto, finché il colore cambia poco e non c'è
// trama fitta (foglie, tetti); poi si allarga di lato, sotto i rami e dietro la luna. Provato a occhio su tutte le foto della libreria.
export const COL=90,RIG=160,LATO=LARGO/COL,FITTO=4;
export async function guarda(foto,{sera=false,dentro=false}={},respiro=()=>{}){
 const W=COL*FITTO,H=RIG*FITTO,[,g]=tela(W,H,true);g.imageSmoothingQuality='high';g.drawImage(foto,0,0,W,Math.round(foto.height*W/foto.width));   // una cartolina più bassa lascia nero il fondo
 const px=g.getImageData(0,0,W,H).data,N=COL*RIG,col=new Float32Array(N*3),trama=new Float32Array(N),lum=new Float32Array(N),L=new Float32Array(W*H);
 for(let i=0,p=0;i<L.length;i++,p+=4)L[i]=px[p]*.3+px[p+1]*.59+px[p+2]*.11;
 for(let y=0;y<RIG;y++)for(let x=0;x<COL;x++){
  let r=0,v=0,b=0,e=0;
  for(let j=0;j<FITTO;j++)for(let i=0;i<FITTO;i++){
   const p=(y*FITTO+j)*W+x*FITTO+i,k=p*4;r+=px[k];v+=px[k+1];b+=px[k+2];
   const s=Math.max(x*FITTO+i+1<W?Math.abs(L[p]-L[p+1]):0,y*FITTO+j+1<H?Math.abs(L[p]-L[p+W]):0);if(s>e)e=s;
  }
  const n=y*COL+x;col[n*3]=r/16;col[n*3+1]=v/16;col[n*3+2]=b/16;trama[n]=e;lum[n]=(r*.3+v*.59+b*.11)/16;
 }
 await respiro();
 const o={col,lum,L,W,H,...cercaCielo(col,trama)};await respiro();
 o.sole=cercaSole(o,dentro);o.luci=sera?cercaLuci(L,px,W,H):[];
 return o;
}
function cercaCielo(col,trama){
 const quota=(lista,q)=>{lista.sort((a,b)=>a-b);return lista[Math.min(lista.length-1,Math.floor(lista.length*q))]};
 const scarto=(a,r,v,b)=>Math.abs(col[a*3]-r)*.35+Math.abs(col[a*3+1]-v)*.4+Math.abs(col[a*3+2]-b)*.25,vicini=(a,b)=>scarto(a,col[b*3],col[b*3+1],col[b*3+2]);
 const alto=[],salti=[];for(let y=0;y<28;y++)for(let x=0;x<COL;x++){alto.push(trama[y*COL+x]);if(y)salti.push(vicini(y*COL+x,(y-1)*COL+x))}
 const maxTrama=tra(7,26,4+quota(alto,.9)*1.7),maxSalto=tra(6.5,24,4.5+quota(salti,.9)*2.6);
 // il colore più comune in cima: una colonna che parte da un altro colore (un ramo, un muro) non comincia nel cielo
 const cima=[0,1,2].map(k=>{const v=[];for(let i=0;i<COL*5;i++)v.push(col[i*3+k]);return quota(v,.5)});
 const cielo=new Uint8Array(COL*RIG),alt=new Int16Array(COL);
 for(let x=0;x<COL;x++){
  const c=[col[x*3],col[x*3+1],col[x*3+2]];let y=0,male=0;
  if(scarto(x,...cima)<34)for(;y<RIG;y++){
   const i=y*COL+x,s=scarto(i,...c);
   // una stella è un puntino: il quadretto resta quasi dello stesso colore, quindi non ferma la colonna
   if(s<maxSalto&&(trama[i]<maxTrama||s<maxSalto*.3)){male=0;for(let k=0;k<3;k++)c[k]+=(col[i*3+k]-c[k])*.5}else if(++male>=2)break;
  }
  alt[x]=Math.max(0,y-male);
 }
 // una colonna che scende molto più delle vicine ha perso l'orizzonte (terra scura sotto un cielo scuro): si ferma poco sotto di loro
 for(let x=0;x<COL;x++){const v=[];for(let k=-12;k<=12;k++)if(alt[x+k]!==undefined)v.push(alt[x+k]);const fine=Math.min(alt[x],quota(v,.5)+22);for(let y=0;y<fine;y++)cielo[y*COL+x]=1}
 for(let giro=0,nuovi=1;giro<50&&nuovi;giro++){nuovi=0;for(const passo of [1,-1])for(let y=0;y<RIG;y++)for(let k=1;k<COL;k++){
  const x=passo>0?k:COL-1-k,i=y*COL+x,v=i-passo;
  if(!cielo[i]&&cielo[v]&&trama[i]<maxTrama&&vicini(i,v)<maxSalto){cielo[i]=1;nuovi++}
 }}
 let quanto=0;const fondo=[];for(let i=0;i<cielo.length;i++)quanto+=cielo[i];
 for(let x=0;x<COL;x++){let y=RIG-1;while(y>0&&!cielo[y*COL+x])y--;fondo.push(y)}
 const orizzonte=quota(fondo,.5);
 // il colore del cielo appena sopra l'orizzonte: serve alla nebbia
 let r=0,v=0,b=0,n=0;for(let y=Math.max(0,orizzonte-9);y<orizzonte;y++)for(let x=0;x<COL;x++){const i=y*COL+x;if(cielo[i]){r+=col[i*3];v+=col[i*3+1];b+=col[i*3+2];n++}}
 // quanto sono mosse le nuvole: differenze di chiaro sulla stessa riga
 let mosse=0,righe=0;for(let y=6;y<orizzonte-3;y+=3){let s=0,q=0,m=0;for(let x=0;x<COL;x++){const i=y*COL+x;if(cielo[i]){const l=col[i*3]*.3+col[i*3+1]*.59+col[i*3+2]*.11;s+=l;q+=l*l;m++}}if(m>30){mosse+=Math.sqrt(Math.max(0,q/m-(s/m)**2));righe++}}
 return {cielo,quanto:quanto/cielo.length,orizzonte:orizzonte*LATO,tinta:n?[r/n,v/n,b/n]:null,nuvole:righe?mosse/righe:0};
}
/** Il punto più chiaro: il sole (o il chiarore) nel cielo; se siamo dentro, la finestra. In frazioni della larghezza e dell'altezza. */
function cercaSole({lum,cielo},dentro){
 const m=new Float32Array(COL*RIG),fino=RIG*(dentro?.5:.72),v=[];let max=0;
 for(let y=2;y<fino;y++)for(let x=2;x<COL-2;x++){
  const i=y*COL+x;if(!dentro&&!cielo[i])continue;
  let s=0;for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++)s+=lum[i+j*COL+k];m[i]=s/25;v.push(m[i]);if(m[i]>max)max=m[i];
 }
 if(!v.length)return {x:.8,y:.1,visto:false};
 let n=0,sx=0,sy=0;for(let i=0;i<m.length;i++)if(m[i]>max-7){n++;sx+=i%COL;sy+=Math.floor(i/COL)}
 v.sort((a,b)=>a-b);
 // un sole si vede quando la macchia chiarissima è piccola e stacca dal resto; un cielo tutto bianco non ha un punto da cui viene la luce
 return {x:sx/n/COL,y:sy/n/RIG,visto:!dentro&&max>236&&max-v[v.length>>1]>9&&n/v.length<.13};
}
/** Le luci accese di sera (lampioni, finestre, candele): macchie calde che staccano da quello che hanno intorno; un tramonto no. */
function cercaLuci(L,px,W,H){
 const c=[],out=[];
 for(let y=4;y<H-4;y++)for(let x=4;x<W-4;x++){
  const p=y*W+x,l=L[p];if(l<130)continue;const k=p*4,caldo=px[k]-px[k+2];if(caldo<28&&l<215)continue;
  if(l>=L[p-1]&&l>=L[p+1]&&l>=L[p-W]&&l>=L[p+W])c.push([l+Math.min(60,caldo)*.5,x,y]);
 }
 c.sort((a,b)=>b[0]-a[0]);
 for(const [,x,y] of c){
  if(out.some(o=>(o.fx-x)**2+(o.fy-y)**2<22**2))continue;
  let vicino=0,giro=0,n=0;for(let j=-6;j<=6;j+=2)for(let i=-6;i<=6;i+=2)if((L[tra(0,H-1,y+j)*W+tra(0,W-1,x+i)])>118)vicino++;
  for(let a=0;a<12;a++){const q=tra(0,H-1,Math.round(y+Math.sin(a*GIRO/12)*17))*W+tra(0,W-1,Math.round(x+Math.cos(a*GIRO/12)*17));giro+=L[q];n++}
  if(L[y*W+x]-giro/n<48)continue;
  out.push({fx:x,fy:y,x:(x+.5)*LARGO/W,y:(y+.5)*ALTO/H,grande:vicino/49});if(out.length>=22)break;
 }
 return out;
}

// ---- Gli effetti. «o» è quello che si sa della scena: la foto guardata qui sopra, il momento, i riquadri, il dado.

/** Raggi di luce: due ventagli che si accendono e si spengono piano, ognuno per conto suo. Dietro gli alberi e i muri la luce arriva meno. */
async function raggi(o,{forza=.48}={}){
 const w=180,h=250,H=h*4,s=o.sole,r=o.dado,visto=s.visto&&s.y<.3;
 const S=o.dentro?[(s.x<.5?s.x-.3:s.x+.3)*w,(s.y-.3)*320]:visto?[s.x*w,s.y*320]:[(s.x<.5?-.12:1.12)*w,-22];
 const passa=new Float32Array(w*h),kx=COL/w,ky=RIG/320;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(o.dentro){passa[y*w+x]=1;continue}
  let n=0;for(let k=1;k<=12;k++){const a=k/12.5,qx=(S[0]+(x-S[0])*a)*kx|0,qy=(S[1]+(y-S[1])*a)*ky|0;n+=qx<0||qy<0||qx>=COL||qy>=RIG||o.cielo[qy*COL+qx]?1:0}
  passa[y*w+x]=.3+.7*(n/12)**2;
 }
 await o.respiro();
 const lungo=o.dentro?300:visto?215:330,ventagli=[];
 for(const j of [0,1]){
  // quanto è chiaro ogni angolo: una linea ondulata, liscia, diversa per ogni ventaglio
  const nodi=Array.from({length:96},()=>r()),tab=new Float32Array(960);
  for(let i=0;i<960;i++){const p=i/10,a=p|0,f=p-a,q=f*f*(3-2*f);tab[i]=Math.pow(nodi[a]*(1-q)+nodi[(a+1)%96]*q,2.4)}
  const [c,g]=tela(w,h),im=g.createImageData(w,h),d=im.data;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
   const dx=x-S[0],dy=y-S[1],dist=Math.hypot(dx,dy),ang=(Math.atan2(dy,dx)/GIRO+1)%1;
   const vivo=liscio(0,visto?34:20,dist)*Math.pow(Math.max(0,1-dist/lungo),1.15)*liscio(h,h-90,y);
   d[i]=255;d[i+1]=o.dentro?243:248;d[i+2]=o.dentro?220:233;d[i+3]=255*forza*(visto?1.4:1.75)*tab[ang*960|0]*vivo*passa[y*w+x];
  }
  g.putImageData(im,0,0);const [grande,G]=tela(LARGO,H);G.imageSmoothingQuality='high';G.drawImage(c,0,0,LARGO,H);
  ventagli.push({grande,passo:[4.1,5.6][j],fase:r()*GIRO});await o.respiro();
 }
 const alone=visto?disco(210,[[0,'rgba(255,253,246,.62)'],[.22,'rgba(255,252,242,.34)'],[.6,'rgba(255,250,238,.09)'],[1,'rgba(255,250,238,0)']]):null;
 return {
  aria(g,t,q){
   // quasi bianchi e stesi in modo normale: a occhio è come sommare la luce («screen»), ma al telefono costa un quarto
   for(const v of ventagli){g.globalAlpha=q*(.62+.38*Math.sin(t*GIRO/v.passo+v.fase));g.drawImage(v.grande,0,0)}
   if(alone){g.globalAlpha=q*(.78+.22*Math.sin(t*1.5));g.drawImage(alone,Math.round(s.x*LARGO-210),Math.round(s.y*ALTO-210))}
   g.globalAlpha=1;
  }
 };
}

/** Il pulviscolo che si vede controluce: pochi puntini morbidi che salgono piano. */
function pulviscolo(o,{quanti=30,colore='255,244,214',forza=1}={}){
 const r=o.dado,punto=disco(16,[[0,`rgba(${colore},.95)`],[.35,`rgba(${colore},.6)`],[.7,`rgba(${colore},.16)`],[1,`rgba(${colore},0)`]]);
 const v=Array.from({length:quanti},(_,i)=>{const largo=i%4===0;return {x:r()*LARGO,y:340+r()*900,d:largo?13+r()*15:4+r()*5,a:(largo?.3:.75)*forza,su:5+r()*13,onda:8+r()*18,w:.25+r()*.5,f:r()*GIRO,w2:.6+r()*1.1,f2:r()*GIRO}});
 return {aria(g,t,q){for(const p of v){
  const y=340+(((p.y-340-p.su*t)%900)+900)%900,x=p.x+Math.sin(t*p.w+p.f)*p.onda;
  g.globalAlpha=q*p.a*(.45+.55*Math.sin(t*p.w2+p.f2)**2)*liscio(340,430,y)*(1-liscio(1190,1240,y));g.drawImage(punto,x-p.d/2,y-p.d/2,p.d,p.d);
 }g.globalAlpha=1}};
}

/** Luccichii su acqua, brina e neve: i puntini più chiari della foto brillano uno alla volta. */
function luccichii(o,{quanti=24}={}){
 const {L,W,H,cielo}=o,r=o.dado,c=[];
 for(let y=Math.floor(H*.3);y<H*.9;y+=2)for(let x=6;x<W-6;x+=2){
  const p=y*W+x,l=L[p];if(l<176||cielo[(y/FITTO|0)*COL+(x/FITTO|0)])continue;
  const m=(L[p-6]+L[p+6]+L[p-6*W]+L[p+6*W])/4;if(l-m>34&&l>=L[p-1]&&l>=L[p+1])c.push([x,y]);
 }
 if(c.length<30)return null;
 const croce=stella(15,'255,252,240'),v=Array.from({length:quanti},()=>{const [x,y]=c[Math.floor(r()*c.length)];return {x:x*LARGO/W,y:y*ALTO/H,d:9+r()*11,passo:1.6+r()*1.9,f:r()}});
 return {foto(g,t,q){for(const p of v){const a=((t/p.passo+p.f)%1),b=a<.3?Math.sin(a/.3*Math.PI):0;if(b<.03)continue;g.globalAlpha=q*b*.85;const d=p.d*(.7+.3*b);g.drawImage(croce,p.x-d/2,p.y-d/2,d,d)}g.globalAlpha=1}};
}
/** Un puntino con quattro punte sottili. */
function stella(raggio,colore){
 const [c,g]=tela(raggio*2,raggio*2);g.translate(raggio,raggio);
 for(const [a,l] of [[0,1],[Math.PI/2,1]]){g.save();g.rotate(a);const s=g.createLinearGradient(-raggio*l,0,raggio*l,0);s.addColorStop(0,`rgba(${colore},0)`);s.addColorStop(.5,`rgba(${colore},.95)`);s.addColorStop(1,`rgba(${colore},0)`);g.fillStyle=s;g.beginPath();g.moveTo(-raggio*l,0);g.quadraticCurveTo(0,-raggio*.07,raggio*l,0);g.quadraticCurveTo(0,raggio*.07,-raggio*l,0);g.fill();g.restore()}
 const s=g.createRadialGradient(0,0,0,0,0,raggio*.5);s.addColorStop(0,`rgba(${colore},1)`);s.addColorStop(.3,`rgba(${colore},.55)`);s.addColorStop(1,`rgba(${colore},0)`);g.fillStyle=s;g.fillRect(-raggio,-raggio,raggio*2,raggio*2);
 return c;
}

/** La forma del cielo, tenuta un po' indietro dai bordi e sfumata: quello che si muove lì dentro passa dietro alberi e case. */
function sagomaCielo(o,indietro=3){
 let m=Float32Array.from(o.cielo);
 for(let n=0;n<indietro;n++){const v=m.slice();for(let y=0;y<RIG;y++)for(let x=0;x<COL;x++){const i=y*COL+x;if(m[i]&&((x&&!m[i-1])||(x<COL-1&&!m[i+1])||(y&&!m[i-COL])||(y<RIG-1&&!m[i+COL])))v[i]=0}m=v}
 for(let n=0;n<2;n++){const v=new Float32Array(m.length);for(let y=0;y<RIG;y++)for(let x=0;x<COL;x++){let s=0,k=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=tra(0,COL-1,x+i),b=tra(0,RIG-1,y+j);s+=m[b*COL+a];k++}v[y*COL+x]=s/k}m=v}
 return m;
}
function dipingiSagoma(m,colore,peso=()=>1){
 const [c,g]=tela(COL,RIG),im=g.createImageData(COL,RIG);
 for(let i=0;i<m.length;i++){im.data[i*4]=colore[0];im.data[i*4+1]=colore[1];im.data[i*4+2]=colore[2];im.data[i*4+3]=255*m[i]*peso(i%COL,Math.floor(i/COL))}
 g.putImageData(im,0,0);const [f,G]=tela(LARGO,ALTO);G.imageSmoothingQuality='high';G.drawImage(c,0,0,LARGO,ALTO);return f;
}

/** Le nuvole della foto si spostano davvero, dietro agli alberi e alle case, e si fermano dove stanno nella cartolina. */
function nuvole(o,{passo=30}={}){
 if(o.nuvole<4||o.quanto<.12)return null;
 // ai lati la sagoma sfuma: dove il cielo spostato non arriva resta quello fermo
 const f=dipingiSagoma(sagomaCielo(o,3),[0,0,0],x=>liscio(0,7,x)*liscio(COL-1,COL-8,x)),g=f.getContext('2d');g.globalCompositeOperation='source-in';g.drawImage(o.foto,0,0,LARGO,ALTO);
 const alto=Math.min(ALTO,Math.ceil(o.orizzonte+60)),[pezzo,G]=tela(LARGO,alto);G.drawImage(f,0,0);
 const verso=o.dado()<.5?-1:1;
 return {foto(g,t){const p=1-tra(0,1,t/o.fine);if(p>0)g.drawImage(pezzo,verso*passo*p*p*(1.6-.6*p),0)}};
}

/** L'ombra di una nuvola che attraversa la campagna. */
function ombra(o,{forza=.2}={}){
 const [c,g]=tela(300,130),s=g.createRadialGradient(0,0,0,0,0,150);s.addColorStop(0,`rgba(18,24,34,${forza})`);s.addColorStop(.45,`rgba(18,24,34,${forza*.72})`);s.addColorStop(1,'rgba(18,24,34,0)');
 g.translate(150,65);g.scale(1,.43);g.fillStyle=s;g.fillRect(-150,-152,300,304);
 const [grande,G]=tela(1100,430);G.imageSmoothingQuality='high';G.drawImage(c,0,0,1100,430);const y=Math.round(Math.max(520,o.orizzonte+20));
 return {aria(g,t,q){g.globalAlpha=q;g.drawImage(grande,Math.round(-760+t*190),y);g.globalAlpha=1}};
}

/** Pioggia in tre file (lontana, di mezzo, vicina). Su un fondo chiaro le gocce sono grigie, su uno scuro chiare, vicino a un lampione prendono la sua luce. */
function pioggia(o,{forza=1,vento=.15}={}){
 const r=o.dado,seme=Math.floor(r()*1e9),toni=[[232,241,250],[70,82,98],[255,224,170]];
 const tono=new Uint8Array(COL*RIG);for(let i=0;i<tono.length;i++){const x=(i%COL+.5)*LATO,y=(Math.floor(i/COL)+.5)*LATO;tono[i]=o.lum[i]>158?1:o.luci.some(l=>l.grande>.12&&Math.hypot(l.x-x,l.y-y)<60+l.grande*90)?2:0}
 const goccia=(lungo,largo,[a,b,c],alfa)=>{const [f,g]=tela(Math.ceil(lungo*vento+largo*2+4),lungo+4),x1=f.width-largo-1,x2=largo+1,s=g.createLinearGradient(0,0,0,lungo);s.addColorStop(0,`rgba(${a},${b},${c},0)`);s.addColorStop(.75,`rgba(${a},${b},${c},${alfa})`);s.addColorStop(1,`rgba(${a},${b},${c},${alfa*.55})`);g.strokeStyle=s;g.lineCap='round';g.lineWidth=largo;g.beginPath();g.moveTo(x1,2);g.lineTo(x2,lungo+1);g.stroke();return f};
 const file=[{n:150,lungo:[20,28],largo:1.1,v:820,alfa:[.5,.44,.62]},{n:90,lungo:[38,54],largo:1.7,v:1230,alfa:[.58,.48,.7]},{n:22,lungo:[80,110],largo:2.6,v:1750,alfa:[.42,.34,.46]}].map(f=>({...f,n:Math.round(f.n*forza),
  figure:toni.map((c,k)=>f.lungo.map(l=>goccia(l,f.largo,c,f.alfa[k])))}));
 const gocce=file.flatMap((f,k)=>Array.from({length:f.n},(_,i)=>({f,i:i+k*1000,fase:r(),v:f.v*(.92+r()*.16),taglia:i%2})));
 // gli schizzi: sei quadri di una coroncina che si apre; sul bordo alto dei riquadri e, più leggeri, per terra
 const schizzi=[0,1,2,3,4,5].map(k=>{const [c,g]=tela(26,18),p=(k+1)/6;g.strokeStyle=`rgba(${o.sera?'235,242,252':'255,255,255'},${.95*(1-p*.8)})`;g.fillStyle=g.strokeStyle;g.lineWidth=1.1;g.beginPath();g.ellipse(13,15,2+p*8,.8+p*1.9,0,0,GIRO);g.stroke();for(const s of [-1,-.35,.4,1]){g.beginPath();g.arc(13+s*(2+p*8),14-Math.sin(p*Math.PI)*(6+Math.abs(s)*3),1.15*(1-p*.5),0,GIRO);g.fill()}return c});
 const bordi=o.riquadri.filter(b=>b.piatto).flatMap(b=>Array.from({length:Math.round(b.w/44*forza)},(_,i)=>({b,i:i+Math.round(b.y)*7,f:r(),passo:.34+r()*.4})));
 const terra=Array.from({length:Math.round(26*forza)},(_,i)=>({i:i+5e4,f:r(),passo:.4+r()*.5})),da=Math.max(o.orizzonte+70,600),limite=o.finestra?700:ALTO;
 return {
  aria(g,t,q){
   for(const p of terra){if(!o.duro||o.finestra||o.dentro)break;const u=t/p.passo+p.f,c=Math.floor(u),k=(u-c)*p.passo/.24*6|0;if(k>5)continue;const y=da+mischia(seme+p.i,c*2+1)*(ALTO-60-da);g.globalAlpha=q*.5;const s=.55+.5*(y-da)/(ALTO-da);g.drawImage(schizzi[k],mischia(seme+p.i,c*2)*LARGO-13*s,y-15*s,26*s,18*s)}
   for(const p of gocce){
    const alto=ALTO+130,u=p.fase*alto+p.v*t,c=Math.floor(u/alto),y=u-c*alto-120,x=mischia(seme+p.i,c)*(LARGO+200)-y*vento;
    if(x<-20||x>LARGO+10||y>limite)continue;
    const k=tono[tra(0,RIG-1,(y+p.f.lungo[p.taglia]*.7)/LATO|0)*COL+tra(0,COL-1,x/LATO|0)];
    g.globalAlpha=q*(o.finestra?1-liscio(limite-160,limite,y):1);g.drawImage(p.f.figure[k][p.taglia],Math.round(x),Math.round(y));
   }
   g.globalAlpha=1;
  },
  davanti(g,t,q){for(const p of bordi){if(t<p.b.da)continue;const u=t/p.passo+p.f,c=Math.floor(u),k=(u-c)*p.passo/.2*6|0;if(k>5)continue;const x=p.b.x+12+mischia(seme+p.i,c)*(p.b.w-24),y=p.b.y-(p.b.targa&&Math.abs(x-LARGO/2)<p.b.targa?p.b.sale:0);g.globalAlpha=q*.85;g.drawImage(schizzi[k],Math.round(x-13),Math.round(y-14))}g.globalAlpha=1}
 };
}

/** Neve in tre file; qualche fiocco grande e sfocato passa anche davanti ai riquadri. Contro un cielo bianco un fiocco si vede scuro, contro un muro bianco. */
function neve(o,{forza=1}={}){
 const r=o.dado,fiocco=c=>disco(16,[[0,`rgba(${c},1)`],[.45,`rgba(${c},.9)`],[.75,`rgba(${c},.3)`],[1,`rgba(${c},0)`]]),bianco=fiocco('255,255,255'),grigio=fiocco('146,161,187'),morbido=disco(24,[[0,'rgba(255,255,255,.85)'],[.4,'rgba(255,255,255,.6)'],[.75,'rgba(236,242,250,.2)'],[1,'rgba(236,242,250,0)']]);
 const chiaro=Float32Array.from(o.lum,l=>liscio(206,240,l));
 const fila=(n,d,v,a)=>Array.from({length:Math.round(n*forza)},()=>({x:r()*(LARGO+80)-40,y:r()*(ALTO+60),d:d[0]+r()*(d[1]-d[0]),v:v[0]+r()*(v[1]-v[0]),a,onda:8+r()*22,w:.7+r()*1.1,f:r()*GIRO}));
 const lontani=fila(210,[3.4,5.6],[62,92],.85),mezzo=fila(95,[7,11],[105,150],.95),vicini=fila(12,[20,32],[190,250],.5);
 const cade=(g,lista,t,q,figura)=>{for(const p of lista){
  const y=((p.y+p.v*t)%(ALTO+60))-30,x=(((p.x+Math.sin(t*p.w+p.f)*p.onda-t*p.v*.12+40)%(LARGO+80))+LARGO+80)%(LARGO+80)-40;
  if(figura){g.globalAlpha=q*p.a;g.drawImage(figura,x-p.d/2,y-p.d/2,p.d,p.d);continue}
  const k=chiaro[tra(0,RIG-1,y/LATO|0)*COL+tra(0,COL-1,x/LATO|0)];
  if(k<.97){g.globalAlpha=q*p.a*(1-k);g.drawImage(bianco,x-p.d/2,y-p.d/2,p.d,p.d)}
  if(k>.03){g.globalAlpha=q*p.a*k*.5;g.drawImage(grigio,x-p.d/2,y-p.d/2,p.d,p.d)}
 }g.globalAlpha=1};
 return {aria(g,t,q){cade(g,lontani,t,q);cade(g,mezzo,t,q)},davanti(g,t,q){cade(g,vicini,t,q*.85,morbido)}};
}

/** Una nuvola di rumore morbido che si può affiancare a se stessa senza che si veda la giunta. */
function vapore(w,h,seme,periodo){
 const v=new Float32Array(w*h),caso=(x,y,k)=>mischia(seme+k*7919,(x%(periodo<<k))+y*4099);
 for(let k=0,a=.5;k<4;k++,a*=.52){const p=periodo<<k,l=w/p;for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const fx=x/l,fy=y/l*1.9,ix=fx|0,iy=fy|0,ux=fx-ix,uy=fy-iy,sx=ux*ux*(3-2*ux),sy=uy*uy*(3-2*uy);
  v[y*w+x]+=a*((caso(ix,iy,k)*(1-sx)+caso(ix+1,iy,k)*sx)*(1-sy)+(caso(ix,iy+1,k)*(1-sx)+caso(ix+1,iy+1,k)*sx)*sy);
 }}
 return v;
}
/** Banchi di nebbia che scorrono a due velocità, più fitti all'inizio: poi si apre e resta la foto. */
function nebbia(o){
 const base=o.tinta||(o.sera?[70,80,104]:[226,228,230]),chiaro=o.sera?.24:.42,tinta=base.map(c=>Math.round(c+(255-c)*chiaro)),passo=LARGO*2;
 const banchi=[{alto:620,y:o.orizzonte-330,v:-19,a:.82,p:3},{alto:560,y:o.orizzonte-120,v:-41,a:.9,p:2}].map((b,k)=>{
  const w=240,h=Math.round(b.alto/6),n=vapore(w,h,Math.floor(o.dado()*1e6),b.p),[c,g]=tela(w,h),im=g.createImageData(w,h);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){im.data[i*4]=tinta[0];im.data[i*4+1]=tinta[1];im.data[i*4+2]=tinta[2];im.data[i*4+3]=255*b.a*liscio(.3,.72,n[i])*liscio(0,.42,y/h)*liscio(1,.5,y/h)}
  g.putImageData(im,0,0);const [grande,G]=tela(passo,b.alto);G.imageSmoothingQuality='high';G.drawImage(c,0,0,passo,b.alto);
  return {...b,grande,y:Math.round(b.y),da:Math.floor(o.dado()*passo)};
 });
 return {aria(g,t,q){for(const b of banchi){const x=((Math.round(b.da+b.v*t)%passo)+passo)%passo;g.globalAlpha=q;g.drawImage(b.grande,-x,b.y);if(x>passo-LARGO)g.drawImage(b.grande,passo-x,b.y)}g.globalAlpha=1}};
}

/** Stelle che tremano nel cielo della foto, mai davanti ai tetti; una, a metà video, cade. */
function stelle(o,{quante=1,cadenti=1}={}){
 const r=o.dado,posti=[];for(let y=2;y<RIG-3;y++)for(let x=2;x<COL-2;x++){const i=y*COL+x;let tutto=1;for(let j=-2;j<=3&&tutto;j++)for(let k=-2;k<=2;k++)if(!o.cielo[i+j*COL+k]){tutto=0;break}if(tutto&&o.lum[i]<120)posti.push([x,y])}
 if(posti.length<250)return null;
 const punto=disco(8,[[0,'rgba(255,252,238,1)'],[.28,'rgba(255,248,226,.8)'],[.6,'rgba(220,230,255,.18)'],[1,'rgba(220,230,255,0)']]),croce=stella(22,'255,250,232');
 const v=[],n=Math.round(tra(24,84,posti.length/62)*quante);
 for(let k=0;k<n*6&&v.length<n;k++){const [x,y]=posti[Math.floor(r()*posti.length)],p={x:(x+r())*LATO,y:(y+r())*LATO};if(v.some(q=>(q.x-p.x)**2+(q.y-p.y)**2<30**2))continue;const viva=v.length%8===0;v.push({...p,viva,d:viva?20+r()*12:4+r()*4.5,w:1+r()*2.4,f:r()*GIRO,a:.55+r()*.45})}
 const libero=(x,y)=>{if(x<34||x>LARGO-34||y<30)return false;const i=(y/LATO|0)*COL+(x/LATO|0);for(let j=-4;j<=4;j+=2)for(let k=-4;k<=4;k+=2)if(!o.cielo[i+j*COL+k])return false;return true};
 const scie=[];for(let k=0,quando=1.35;k<160&&scie.length<cadenti;k++){const verso=r()<.5?-1:1,lungo=230+r()*90,x=80+r()*560,y=345+r()*Math.max(20,o.orizzonte-560),dx=verso*.86*lungo,dy=.5*lungo;if([0,.2,.4,.6,.8,1].every(p=>libero(x+dx*p,y+dy*p))){scie.push({x,y,dx,dy,quando});quando+=.85+r()*.5}}
 return {foto(g,t,q){for(const s of v){g.globalAlpha=q*s.a*(s.viva?.5+.5*Math.sin(t*s.w+s.f):.55+.45*Math.sin(t*s.w*1.6+s.f));g.drawImage(s.viva?croce:punto,s.x-s.d/2,s.y-s.d/2,s.d,s.d)}g.globalAlpha=1},
  cielo(g,t,q){for(const s of scie){const p=(t-s.quando)/.8;if(p<=0||p>=1)continue;
   const e=1-(1-p)**1.7,x=s.x+s.dx*e,y=s.y+s.dy*e,coda=Math.min(e,.5)*(1-p*.4),x0=x-s.dx*coda,y0=y-s.dy*coda,l=g.createLinearGradient(x0,y0,x,y);
   l.addColorStop(0,'rgba(255,250,230,0)');l.addColorStop(1,'rgba(255,252,240,.95)');g.globalAlpha=q*Math.sin(p*Math.PI)**.6;g.strokeStyle=l;g.lineWidth=2.6;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.lineTo(x,y);g.stroke();g.drawImage(punto,x-9,y-9,18,18)}g.globalAlpha=1}};
}

/** Lampioni, finestre e candele accesi nella foto: il loro alone respira; i puntini piccoli (un albero di Natale, i lumi lontani) tremolano. */
function luci(o,{candela=false}={}){
 if(!o.luci.length)return null;
 const r=o.dado,alone=disco(64,[[0,'rgba(255,206,130,.62)'],[.18,'rgba(255,186,98,.36)'],[.5,'rgba(255,160,70,.12)'],[1,'rgba(255,150,60,0)']]),v=o.luci.map(l=>{const d=70+l.grande*200;let vicine=0;for(const m of o.luci)vicine+=m.grande>=.14?Math.exp(-Math.hypot(m.x-l.x,m.y-l.y)/70):0;return {...l,d,f:r()*GIRO,w:.8+r()*.7,piccola:l.grande<.14,a:.5/Math.max(1,vicine)}});
 const tremola=(t,f)=>Math.sin(t*9.1+f)*.4+Math.sin(t*14.7+f*2.3)*.3+Math.sin(t*5.3+f*1.7)*.3;
 return {foto(g,t,q){g.globalCompositeOperation='lighter';for(const l of v){
  const a=l.piccola?.35+.65*Math.sin(t*(2+l.w)+l.f)**2:candela?.62+.2*tremola(t,l.f):.6+.3*Math.sin(t*l.w*1.7+l.f),d=l.piccola?44:l.d*(1+(candela?.04*tremola(t+1,l.f):0));
  g.globalAlpha=q*a*(l.piccola?.75:l.a);g.drawImage(alone,l.x-d/2,l.y-d/2,d,d)}
  g.globalAlpha=1;g.globalCompositeOperation='source-over'}};
}

/** Lampi dentro le nuvole, con una saetta sottile e lontana. Due soltanto, morbidi: niente luci che battono. */
function lampi(o){
 if(o.quanto<.12)return null;
 const r=o.dado,forma=sagomaCielo(o,1),eventi=[1.15,3.35].map((quando,k)=>{
  const cx=(.2+r()*.25+k*.32)*COL,cy=o.orizzonte/LATO*(.62+r()*.12),velo=dipingiSagoma(forma,[226,233,255],(x,y)=>.9*Math.exp(-(((x-cx)/30)**2+((y-cy)/24)**2)));
  // la saetta scende dalle nuvole all'orizzonte: una linea spezzata tante volte a metà, con due rami che si perdono
  const spezza=(a,b,quanto,n)=>{if(!n)return [b];const m=[(a[0]+b[0])/2+(r()-.5)*quanto,(a[1]+b[1])/2+(r()-.5)*quanto*.4];return [...spezza(a,m,quanto*.55,n-1),...spezza(m,b,quanto*.55,n-1)]};
  const su=[cx*LATO,Math.max(330,cy*LATO*.7)],giu=[su[0]+(r()-.5)*150,Math.min(o.orizzonte-12,su[1]+190+r()*60)],tronco=[su,...spezza(su,giu,64,5)],linee=[[tronco,2]];
  for(const [dove,verso] of [[.34,k?-1:1],[.62,k?1:-1]]){const a=tronco[Math.floor(tronco.length*dove)],b=[a[0]+verso*(44+r()*46),a[1]+48+r()*42];linee.push([[a,...spezza(a,b,30,4)],1.1])}
  const vie=linee.map(([punti,largo])=>{const via=new Path2D();punti.forEach(([a,b],i)=>i?via.lineTo(a,b):via.moveTo(a,b));return [via,largo]}),buona=tronco.every(([a,b])=>o.cielo[tra(0,RIG-1,b/LATO|0)*COL+tra(0,COL-1,a/LATO|0)]);
  return {quando,velo,vie:buona?vie:null};
 });
 const vivo=s=>s<0?0:s<.07?s/.07:s<.16?1-.7*(s-.07)/.09:s<.23?.3+.5*(s-.16)/.07:.8*Math.exp(-(s-.23)/.16);
 return {foto(g,t,q){for(const e of eventi){const s=t-e.quando,v=vivo(s);if(v<.02)continue;g.globalCompositeOperation='screen';g.globalAlpha=q*v*.8;g.drawImage(e.velo,0,0);g.globalCompositeOperation='source-over';
  if(e.vie&&s<.4){g.lineJoin=g.lineCap='round';for(const [via,largo] of e.vie){g.globalAlpha=q*v*.22;g.strokeStyle='rgb(196,208,255)';g.lineWidth=largo*4;g.stroke(via);g.globalAlpha=q*Math.min(1,v*1.15);g.strokeStyle='#fff';g.lineWidth=largo;g.stroke(via)}}}g.globalAlpha=1}};
}

// Quello che in certe foto della libreria può muoversi da sé, in frazioni della foto. Letto a occhio, foto per foto; una foto nuova che non è qui
// funziona lo stesso, senza questo. fumo: [x, y, grandezza, verso dove piega], «treno» per le locomotive, «camino», «tazza». acqua: [da y, a y, da x, a x].
const VIVE={
 'treni/03':{treno:[.205,.49,.8,.9]},'treni/08':{treno:[.28,.37,.85,.85]},'treni/16':{treno:[.625,.484,1.1,-.7]},'treni/27':{treno:[.665,.47,1.15,-.05]},'treni/29':{treno:[.612,.47,1,.8]},'treni/36':{treno:[.672,.55,.6,-.6]},
 'treni/15':{acqua:[.49,.7,0,.8]},'treni/33':{acqua:[.485,.62,.5,1]},
 'vignette/02':{tazza:[.23,.522,.6,0]},'vignette/20':{tazza:[.265,.61,1,.1]},'vignette/38':{tazza:[.82,.71,1,0]},'vignette/51':{tazza:[.77,.495,1.1,0]},'vignette/126':{tazza:[.345,.547,.55,0]},'vignette/127':{tazza:[.81,.55,.8,0]},
 'vignette/10':{camino:[.42,.606,1,-.7]},'vignette/78':{camino:[.82,.503,.6,.1]},'vignette/85':{camino:[.175,.503,.6,.3,.33,.506,.55,.05,.885,.51,.5,-.1]},'vignette/87':{camino:[.65,.483,.8,.1]},
 'vignette/05':{acqua:[.458,.63,0,1]},'vignette/08':{acqua:[.52,1,0,1]},'vignette/14':{acqua:[.57,1,0,1]},'vignette/26':{acqua:[.68,1,0,1]},'vignette/31':{acqua:[.575,.92,0,1]},'vignette/39':{acqua:[.6,1,0,1]},'vignette/71':{acqua:[.64,1,0,1]},'vignette/80':{acqua:[.51,.84,0,1]},'vignette/81':{acqua:[.47,1,0,1]},'vignette/86':{acqua:[.665,1,.42,1]},
 'sfondi/mattina-03':{tazza:[.46,.66,1.3,0]},'sfondi/mattina-10':{tazza:[.27,.6,1,0]},'sfondi/sera-05':{tazza:[.595,.735,1.2,0]},'sfondi/sera-11':{camino:[.405,.752,.6,0,.125,.728,.5,0,.59,.8,.4,0]},
 'sfondi/mattina-04':{acqua:[.555,1,0,1]},'sfondi/mattina-11':{acqua:[.57,1,0,1]},'sfondi/mattina-15':{acqua:[.67,1,0,1]},'sfondi/sera-02':{acqua:[.715,1,0,1]},'sfondi/sera-08':{acqua:[.67,1,0,1]},'sfondi/sera-10':{acqua:[.685,1,0,1]},
};
const viva=o=>VIVE[/^(?:treni|vignette)\/\d+|^sfondi\/(?:mattina|sera)-\d+/.exec(o.nome||'')?.[0]]||{};

/** La locomotiva, i camini e le tazze fumano: sbuffi morbidi che salgono, si allargano e svaniscono, sopra il fumo fermo della foto. */
function fumo(o){
 const f=viva(o),r=o.dado,k=2/3,c=o.cornice;if(!c||!(f.treno||f.camino||f.tazza))return null;
 // tre sbuffi diversi: un disco morbido mangiato da un po' di rumore
 const tinta=o.sera?[196,196,214]:[252,251,249],sbuffi=[0,1,2].map(()=>{
  const n=64,v=vapore(n,n,Math.floor(r()*1e6),4),[t,g]=tela(n,n),im=g.createImageData(n,n);
  for(let i=0;i<n*n;i++){const d=Math.hypot(i%n-31.5,Math.floor(i/n)-31.5)/32;im.data[i*4]=tinta[0];im.data[i*4+1]=tinta[1];im.data[i*4+2]=tinta[2];im.data[i*4+3]=255*(1-liscio(.1,.96,d))*(.35+.65*liscio(.25,.75,v[i]))}
  g.putImageData(im,0,0);
  // la stessa figura in tre grandezze: uno sbuffo appena nato è di pochi punti, e presa da quella grande tremerebbe
  return [t,32,16].map((c,i)=>{if(!i)return c;const [f,G]=tela(c,c);G.imageSmoothingQuality='high';G.drawImage(t,0,0,c,c);return f});
 });
 const COME={treno:{n:26,sale:290,da:11,a:66,vita:3,alfa:.82},camino:{n:11,sale:105,da:4,a:20,vita:3,alfa:.55},tazza:{n:11,sale:150,da:9,a:27,vita:3.4,alfa:.36}},fonti=[];
 for(const tipo of ['treno','camino','tazza'])for(let i=0;i<(f[tipo]||[]).length;i+=4){
  const [fx,fy,grande,verso]=f[tipo].slice(i,i+4),m=COME[tipo],q=grande*c.w/1080,x=(c.x+fx*c.w)*k,y=(c.y+fy*c.h)*k,v=[];
  for(let j=0;j<m.n;j++)v.push({fase:(j+r()*.7)/m.n,w:r()*GIRO,gira:(r()-.5)*1.4,s:sbuffi[j%3],largo:.8+r()*.45});
  // ogni fumo si dipinge su un foglio suo a metà misura e poi si ingrandisce: è morbido, non si vede, e costa molto meno
  const giro=(m.a*1.25+9)*q,via=Math.abs(verso)*m.sale*q*.85,x0=Math.max(0,Math.floor(x-giro-(verso<0?via:0))),x1=Math.min(LARGO,Math.ceil(x+giro+(verso>0?via:0))),y0=Math.max(0,Math.floor(y-m.sale*q-giro)),y1=Math.min(ALTO,Math.ceil(y+m.da*1.25*q+2));
  if(x1-x0<8||y1-y0<8)continue;
  const [foglio,G]=tela(Math.ceil((x1-x0)/2),Math.ceil((y1-y0)/2));fonti.push({tipo,m,q,x,y,verso,v,x0,y0,foglio,G});
 }
 return {foto(g,t,q){for(const p of fonti){
  const {G,m}=p;G.setTransform(1,0,0,1,0,0);G.clearRect(0,0,p.foglio.width,p.foglio.height);
  for(const b of p.v){
   const u=t/m.vita+b.fase,a=u-Math.floor(u),su=(1-(1-a)**1.5)*m.sale*p.q,d=(m.da+(m.a-m.da)*a**.8)*2*p.q*b.largo,onda=p.tipo==='tazza'?Math.sin(a*7+b.w+t*.8)*9*p.q*a:Math.sin(a*5+b.w)*7*p.q*a,gira=b.w+t*b.gira,C=Math.cos(gira)/2,S=Math.sin(gira)/2;
   G.globalAlpha=m.alfa*liscio(0,.12,a)*(1-a)**1.2*(o.sera?.7:1);G.setTransform(C,S,-S,C,(p.x+p.verso*su*.85*a**.35+onda-p.x0)/2,(p.y-su-p.y0)/2);G.drawImage(b.s[d>64?0:d>32?1:2],-d/2,-d/2,d,d);
  }
  g.globalAlpha=q;g.drawImage(p.foglio,p.x0,p.y0,p.foglio.width*2,p.foglio.height*2);
 }g.globalAlpha=1}};
}

/** L'acqua di mari, laghi e fiumi si increspa: ogni striscia della foto sale e scende di un punto o due, di più vicino a chi guarda. */
function acqua(o){
 const z=viva(o).acqua,c=o.cornice;if(!z||!c)return null;
 const k=2/3,Y0=Math.max(0,Math.round((c.y+z[0]*c.h)*k)),Y1=Math.min(ALTO,Math.round((c.y+z[1]*c.h)*k)),X0=Math.max(0,Math.round((c.x+z[2]*c.w)*k)),X1=Math.min(LARGO,Math.round((c.x+z[3]*c.w)*k)),passo=4,alto=Y1-Y0;if(alto<40)return null;
 // le onde lontane sono fitte e basse, quelle vicine larghe e alte: la fase si accumula scendendo
 const fase=[],forza=[];let f=0;for(let y=0;y<=alto+passo;y+=passo){const p=y/alto;fase.push(f);forza.push((.25+1.9*p)*liscio(0,.06,p)*liscio(1.02,.97,p));f+=passo*GIRO/(10+44*p)}
 const ripiega=(i,t)=>Y0+i*passo+forza[i]*(Math.sin(fase[i]-t*2.6)*.7+Math.sin(fase[i]*.43+t*1.7)*.6);
 return {foto(g,t,q){let s0=ripiega(0,t);for(let i=0;i*passo<alto;i++){const fermo=Y0+(i+1)*passo,s1=fermo+(ripiega(i+1,t)-fermo)*q,a=Y0+i*passo;g.drawImage(o.foto,X0,Math.max(0,s0),X1-X0,Math.min(ALTO,s1)-Math.max(0,s0),X0,a,X1-X0,passo);s0=s1}}};
}

// Quello che cade volteggiando: coriandoli, petali, foglie, mimosa. Ogni figura è disegnata attorno allo zero, larga più o meno 1.
const FIGURE={
 coriandolo:p=>p.rect(-.5,-.3,1,.6),
 petalo:p=>{p.moveTo(0,.62);p.bezierCurveTo(-.62,.3,-.55,-.52,-.07,-.56);p.quadraticCurveTo(0,-.44,.07,-.56);p.bezierCurveTo(.55,-.52,.62,.3,0,.62)},
 foglia:p=>{p.moveTo(0,.8);p.quadraticCurveTo(-.05,.55,-.03,.45);p.bezierCurveTo(-.5,.4,-.5,-.2,0,-.8);p.bezierCurveTo(.5,-.2,.5,.4,.03,.45);p.quadraticCurveTo(.03,.6,0,.8)},
 pallina:p=>p.arc(0,0,.5,0,GIRO),
};
function volteggia(o,{figura='coriandolo',colori,quanti=46,grande=[11,18],cade=[75,130],davanti=.1,contorno=''}){
 const r=o.dado,via=new Path2D();FIGURE[figura](via);
 const v=Array.from({length:quanti},(_,i)=>({x:r()*LARGO,y:r()*(ALTO+80),v:cade[0]+r()*(cade[1]-cade[0]),d:grande[0]+r()*(grande[1]-grande[0]),c:colori[Math.floor(r()*colori.length)],onda:14+r()*34,w:.6+r()*1.1,f:r()*GIRO,gira:(r()-.5)*3.2,piega:1.4+r()*2.6,avanti:i<quanti*davanti}));
 const disegna=(g,t,q,avanti)=>{g.save();for(const p of v){if(p.avanti!==avanti)continue;
  const y=((p.y+p.v*t)%(ALTO+80))-40,x=p.x+Math.sin(t*p.w+p.f)*p.onda,a=p.f+t*p.gira,k=Math.cos(t*p.piega+p.f),piatto=figura==='pallina'?1:Math.sign(k||1)*Math.max(.16,Math.abs(k));
  g.setTransform(Math.cos(a)*p.d,Math.sin(a)*p.d,-Math.sin(a)*p.d*piatto,Math.cos(a)*p.d*piatto,x,y);
  g.globalAlpha=q*(avanti?.8:.95);g.fillStyle=p.c;g.fill(via);
  // la faccia girata dall'altra parte è più in ombra
  if(k<0&&figura!=='pallina'){g.fillStyle='rgba(40,20,10,.2)';g.fill(via)}
  if(contorno){g.strokeStyle=contorno;g.lineWidth=.05;g.stroke(via)}
 }g.restore()};
 return {aria:(g,t,q)=>disegna(g,t,q,false),davanti:(g,t,q)=>disegna(g,t,q,true)};
}

/** Polvere d'oro: puntini e stelline che scendono piano e si accendono a turno. */
function oro(o,{quanti=54}={}){
 const r=o.dado,colore=o.sera?'255,214,128':'214,158,46',punto=disco(8,[[0,`rgba(${o.sera?'255,240,200':'236,184,78'},1)`],[.4,`rgba(${colore},.8)`],[1,`rgba(${colore},0)`]]),croce=stella(20,o.sera?'255,232,170':'206,146,34');
 const v=Array.from({length:quanti},(_,i)=>({x:r()*LARGO,y:r()*(ALTO+40),v:26+r()*38,d:i%4?4+r()*5:16+r()*14,viva:i%4===0,onda:10+r()*20,w:.4+r()*.7,f:r()*GIRO,w2:1.4+r()*2.2}));
 return {aria(g,t,q){for(const p of v){const y=((p.y+p.v*t)%(ALTO+40))-20,x=p.x+Math.sin(t*p.w+p.f)*p.onda;g.globalAlpha=q*(p.viva?Math.max(0,Math.sin(t*p.w2+p.f))**2:.35+.6*Math.sin(t*p.w2+p.f)**2);g.drawImage(p.viva?croce:punto,x-p.d/2,y-p.d/2,p.d,p.d)}g.globalAlpha=1}};
}

/** La cometa dei Re Magi attraversa piano il cielo sotto l'intestazione. */
function cometa(o){
 // quanto è basso il cielo libero tra una sponda e l'altra: la cometa ci passa sopra
 let tetto=ALTO;for(let x=6;x<COL-6;x++){let y=0;while(y<RIG&&o.cielo[y*COL+x])y++;tetto=Math.min(tetto,y*LATO)}
 if(tetto<400)return oro(o,{quanti:40});
 const basso=Math.min(520,tetto-46),salita=Math.min(150,basso-352);
 const testa=stella(46,'255,240,196'),alone=disco(60,[[0,'rgba(255,236,180,.75)'],[.3,'rgba(255,220,140,.25)'],[1,'rgba(255,210,120,0)']]),r=o.dado,polvere=Array.from({length:26},()=>({k:r(),s:(r()-.5)*2,f:r()*GIRO})),punto=disco(6,[[0,'rgba(255,244,210,1)'],[1,'rgba(255,214,130,0)']]);
 return {cielo(g,t,q){
  const p=t/5.4,x=110+500*p,y=basso-salita*p,a=Math.atan2(salita,500),cx=-Math.cos(a),cy=Math.sin(a);
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=q;
  for(const [lungo,largo,alfa] of [[250,30,.3],[190,15,.5]]){const l=g.createLinearGradient(x,y,x+cx*lungo,y+cy*lungo);l.addColorStop(0,`rgba(255,232,170,${alfa})`);l.addColorStop(1,'rgba(255,200,110,0)');g.fillStyle=l;g.beginPath();g.moveTo(x+cy*4,y-cx*4);g.lineTo(x+cx*lungo+cy*largo,y+cy*lungo-cx*largo);g.lineTo(x+cx*lungo-cy*largo,y+cy*lungo+cx*largo);g.lineTo(x-cy*4,y+cx*4);g.fill()}
  for(const s of polvere){const k=(s.k+t*.22)%1,d=3+3*(1-k);g.globalAlpha=q*(1-k)*(.4+.6*Math.sin(t*5+s.f)**2);g.drawImage(punto,x+cx*k*240+cy*s.s*k*24-d/2,y+cy*k*240-cx*s.s*k*24-d/2,d,d)}
  g.globalAlpha=q;g.drawImage(alone,x-60,y-60);const d=78+6*Math.sin(t*3);g.drawImage(testa,x-d/2,y-d/2,d,d);g.restore();
 }};
}

/**
 * I fuochi di San Silvestro scoppiano davvero: razzo, scoppio, faville che cadono. Alla fine si aprono i cinque della cartolina ferma, nello
 * stesso posto e uguali, e restano. Il primo fotogramma ne ha già uno aperto: è l'anteprima che si vede in chat.
 */
function fuochi(o){
 const r=o.dado,k=LARGO/1080,colori=['255,205,105','255,118,92','255,238,196','255,160,196','150,214,255'];
 const nuovo=(x,y,raggio,c)=>{const n=26+Math.floor(raggio/8),raggi=[],faville=[];for(let i=0;i<n;i++)raggi.push([i/n*GIRO+r()*.1,raggio*(.7+r()*.34),1.9+r()*1.4,2+r()*2]);for(let i=0;i<n*.7;i++)faville.push([r()*GIRO,raggio*r()*.95,(.3+r()*.5).toFixed(2),1+r()*1.7]);return {x,y,r:raggio,c:colori[c],raggi,faville}};
 const lanci=[[-.44,SCOPPI[0]],[-.2,SCOPPI[2]],[-.07,SCOPPI[1]],[.75,nuovo(320,560,104,3)],[1.3,nuovo(560,700,96,4)],[1.8,nuovo(760,545,116,0)],[2.35,nuovo(190,690,120,1)],[2.9,nuovo(520,585,108,2)]].map(([quando,s])=>({quando,s}));
 const finali=[[3.55,0],[3.85,1],[4.12,2],[4.4,3],[4.6,4]].map(([quando,i])=>({quando,s:SCOPPI[i],resta:true}));
 const riflesso=Object.fromEntries(colori.map(c=>[c,disco(280,[[0,`rgba(${c},.30)`],[.4,`rgba(${c},.12)`],[1,`rgba(${c},0)`]])])),testa=disco(9,[[0,'rgba(255,250,232,1)'],[.4,'rgba(255,214,140,.6)'],[1,'rgba(255,190,100,0)']]);
 const apre=s=>1-Math.exp(-5.2*s),[fissi,gf]=tela(LARGO,620);let quanti=0;gf.scale(k,k);gf.lineCap='round';gf.globalCompositeOperation='lighter';
 return {fino:true,
  // la luce degli scoppi sui tetti
  aria(g,t){g.globalCompositeOperation='lighter';for(const {quando,s} of [...lanci,...finali]){const p=t-quando;if(p<0||p>1.1)continue;g.globalAlpha=Math.exp(-p/.34);g.drawImage(riflesso[s.c],Math.round(s.x*k)-280,Math.round(s.y*k)-190)}g.globalCompositeOperation='source-over';g.globalAlpha=1},
  cielo(g,t){
   g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
   for(const {quando,s} of [...lanci,...finali]){
    const p=(t-quando+.42)/.42;if(p<=0||p>=1)continue;                       // il razzo che sale
    const e=1-(1-p)**2,y1=(s.y+(1-e)*330)*k,y0=y1+(1-p)*62+6,x=(s.x+(1-e)*(s.x<540?26:-26))*k,l=g.createLinearGradient(0,y0,0,y1);l.addColorStop(0,'rgba(255,190,110,0)');l.addColorStop(1,'rgba(255,226,170,.8)');
    g.strokeStyle=l;g.lineWidth=1.8;g.globalAlpha=1-p*.4;g.beginPath();g.moveTo(x+(s.x<540?3:-3),y0);g.lineTo(x,y1);g.stroke();g.drawImage(testa,x-9,y1-9);
   }
   for(const {quando,s} of [...lanci,...finali]){const p=(t-quando)/.22;if(p<0||p>=1)continue;const d=(50+110*p)*Math.sqrt(s.r/150);g.globalAlpha=(1-p)*.9;g.drawImage(testa,s.x*k-d/2,s.y*k-d/2,d,d)}
   const aperti=finali.filter(f=>t-f.quando>=.9).length;if(aperti<quanti){gf.clearRect(0,0,1080,930);quanti=0}for(;quanti<aperti;quanti++)scoppia(gf,finali[quanti].s);
   g.globalAlpha=1;if(quanti)g.drawImage(fissi,0,0);
   g.scale(k,k);
   for(const {quando,s,resta} of [...lanci,...finali]){
    const p=t-quando;if(p<=0)continue;
    if(resta){if(p<.9)scoppia(g,s,apre(p)/apre(.9));continue}
    if(p>1.45)continue;
    const via=tra(0,1,(p-.4)/1.05);g.save();g.translate(0,26*p*p);scoppia(g,s,apre(p)*(1+.05*p),(1-via)**1.25,.24+.6*via,1-.45*via);
    if(via>.1)for(let i=0;i<s.raggi.length;i+=2){const [a,l]=s.raggi[i],v=Math.sin(t*31+i*2.7);if(v<.35)continue;g.globalAlpha=(1-via)*v*.9;const x=s.x+Math.cos(a)*l*(1.04+.1*via),y=s.y+Math.sin(a)*l*(1.04+.1*via)+l*.22;g.drawImage(testa,x-5,y-5,10,10)}
    g.restore();g.globalAlpha=1;
   }
   g.restore();
  }};
}

// ---- Che cosa si vede oggi. Prima le feste, poi il tempo che c'è scritto sulla cartolina, poi quello della foto.
const DENTRO=/-interno-|candela|caffe-davanzale|finestra-luce|portici/,APERTO=/chiostro|arena|scienza-stelle/;
// dove una goccia rimbalza e si vede: pietra, asfalto, tetti, acqua. Sull'erba e sul grano no
const DURO=/stazione|vicolo|piazz|fontana|terrazza|giardino|pontile|porto|ponte|mare|lago|laguna|fiume|tetti|appia|viale/;
/** Di che foto si tratta, dal nome del file: dentro una stanza, dietro un vetro, con per terra qualcosa di duro, e che tempo ci si vede. */
export function luogo(foto=''){return {dentro:DENTRO.test(foto)&&!APERTO.test(foto),finestra:/-finestra\./.test(foto),duro:DURO.test(foto)&&!/colazione/.test(foto),tempo:/-(sereno|velato|nuvoloso|pioggia|temporale|nebbia|neve)-/.exec(foto)?.[1]||null}}
const PIOGGIA={51:.5,53:.6,55:.75,56:.6,57:.75,61:.7,63:1,65:1.35,66:1,67:1.35,80:.8,81:1.05,82:1.4,95:1.35,96:1.45,99:1.5},NEVE={71:.65,73:1,75:1.4,77:.6,85:.8,86:1.2};
const COLORI={festa:['#e0a92e','#f3d27a','#c0392b','#2f7f79','#e98a4b','#f5ead0'],oro:['#d9a441','#f1cf7a','#fff1c9','#b8862f','#c0392b'],rosa:['#c5304a','#d9506a','#e98098','#a81f39'],pesco:['#fbdde3','#f7c6d0','#ffeef0','#f3b1c0'],mimosa:['#f6cf2f','#fadf62','#e8b91c'],
 autunno:['#b5651d','#c98a2b','#9c4a1a','#d8a13a','#8a5a24'],tricolore:['#2e8b57','#f7f4ea','#c0392b']};
/** La festa del giorno, se c'è: il nome di quello che si vede (vedi FESTE). */
const FESTE={'01-01':'capodanno','01-06':'magi','02-14':'rose','03-08':'mimosa','06-02':'tricolore','08-10':'cadenti','12-24':'natale','12-25':'natale','12-26':'natale','12-31':'capodanno',pasqua:'pesco',pasquetta:'pesco',mamma:'rose',carnevale:'coriandoli'};
export function festaDi(d,occasione=''){
 if(d.fuochi)return 'fuochi';
 if(/compleanno/i.test(occasione))return 'coriandoli';
 if(/onomastico/i.test(occasione))return 'natale';
 const f=giorniSpeciali(d.data).map(k=>FESTE[k]).find(Boolean)||'';
 return f==='capodanno'&&d.data.endsWith('12-31')&&d.momento!=='sera'||f==='cadenti'&&d.momento!=='sera'?'':f;
}
// Ogni voce elenca come si costruiscono gli effetti, dal più lontano al più vicino: si costruiscono uno alla volta (vedi effettiPer).
/** La luce di sempre: di giorno i raggi, di sera le luci accese (e fuori, col sereno, le stelle). */
const luce=o=>o.sera?[!o.dentro&&/sereno|velato/.test(o.tempo)&&(()=>stelle(o,{quante:.7,cadenti:0})),()=>luci(o,{candela:o.dentro})]:[(/sereno|velato/.test(o.tempo)||o.dentro)&&(()=>raggi(o,{forza:o.dentro?.44:.4}))];
/** D'autunno, fuori e di giorno, cade qualche foglia. */
const foglie=o=>o.stagione==='autunno'&&!o.sera&&(()=>volteggia(o,{figura:'foglia',colori:COLORI.autunno,quanti:11,grande:[17,27],cade:[70,120]}));
const cade=(o,come)=>()=>volteggia(o,come);
const AMBIENTE={
 fuochi:o=>[()=>luci(o),()=>fuochi(o)],
 capodanno:o=>[...luce(o),cade(o,{colori:COLORI.oro,quanti:52}),()=>oro(o,{quanti:26})],
 coriandoli:o=>[...luce(o),cade(o,{colori:COLORI.festa,quanti:58})],
 tricolore:o=>[...luce(o),cade(o,{colori:COLORI.tricolore,quanti:50,contorno:'rgba(120,110,90,.35)'})],
 rose:o=>[...luce(o),cade(o,{figura:'petalo',colori:COLORI.rosa,quanti:26,grande:[17,29],cade:[62,105]})],
 pesco:o=>[...luce(o),cade(o,{figura:'petalo',colori:COLORI.pesco,quanti:32,grande:[13,22],cade:[58,98],contorno:'rgba(196,120,138,.45)'})],
 mimosa:o=>[...luce(o),cade(o,{figura:'pallina',colori:COLORI.mimosa,quanti:44,grande:[8,15],cade:[55,100]})],
 natale:o=>[...luce(o),()=>oro(o)],
 magi:o=>o.sera&&!o.dentro?[()=>stelle(o,{cadenti:0}),()=>luci(o),()=>cometa(o)]:[...luce(o),()=>oro(o)],
 cadenti:o=>o.dentro?luce(o):[()=>stelle(o,{quante:1.2,cadenti:3}),()=>luci(o)],
};
const TEMPO={
 dentro:o=>o.sera?[()=>luci(o,{candela:true}),()=>pulviscolo(o,{quanti:16,colore:'255,214,150',forza:.5})]:[()=>raggi(o,{forza:.5}),()=>pulviscolo(o,{quanti:40,forza:1.25})],
 sereno:o=>o.sera?[()=>stelle(o),()=>luci(o)]:[()=>raggi(o),()=>luccichii(o),()=>pulviscolo(o,{quanti:26}),foglie(o)],
 velato:o=>o.sera?[()=>nuvole(o),()=>stelle(o,{quante:.55}),()=>luci(o)]:[()=>nuvole(o),()=>ombra(o,{forza:.16}),()=>raggi(o,{forza:.38}),()=>pulviscolo(o,{quanti:18}),foglie(o)],
 nuvoloso:o=>[()=>nuvole(o,{passo:38}),o.sera?()=>luci(o):()=>ombra(o,{forza:.24}),foglie(o)],
 pioggia:o=>[()=>nuvole(o,{passo:34}),()=>luci(o),()=>pioggia(o,{forza:PIOGGIA[o.codice]||1})],
 temporale:o=>[()=>nuvole(o,{passo:44}),()=>luci(o),()=>lampi(o),()=>pioggia(o,{forza:PIOGGIA[o.codice]||1.35,vento:.23})],
 neve:o=>[()=>luci(o),()=>neve(o,{forza:NEVE[o.codice]||1})],
 nebbia:o=>[()=>luci(o),()=>nebbia(o)],
};

/**
 * Gli effetti di questa cartolina. scena: {d, foto (720×1280), nome, codice, riquadri, fine, occasione, seme, cornice (dov'è messa la foto)}.
 * respiro: una funzione da aspettare tra un effetto e l'altro, così la pagina non si blocca nemmeno su un telefono lento.
 */
export async function effettiPer({d,foto,nome,codice,riquadri,fine,occasione,seme,cornice=null},respiro=()=>{}){
 const sera=d.momento==='sera',l=luogo(nome),scritto=codice==null?null:categoriaMeteo(codice),tempo=scritto||(l.tempo==='interno'?null:l.tempo)||'sereno';
 const o={...await guarda(foto,{sera,dentro:l.dentro},respiro),...l,sera,tempo,respiro,codice:scritto?Number(codice):null,foto,nome,cornice,riquadri,fine,stagione:d.stagione,dado:dado(seme)},festa=festaDi(d,occasione),lista=[];
 await respiro();
 for(const fai of [()=>acqua(o),()=>fumo(o),...(festa?AMBIENTE[festa](o):TEMPO[l.dentro?'dentro':tempo](o))]){const e=fai&&await fai();if(e)lista.push(e);await respiro()}
 return {festa,tempo:l.dentro?'dentro':tempo,lista};
}
