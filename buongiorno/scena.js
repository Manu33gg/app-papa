// La regia del video della cartolina: prima la foto con il saluto e il tempo che fa, poi i riquadri uno alla volta, poi la cartolina
// completa e ferma, uguale all'immagine, perché chi la riceve deve poterla leggere. Si carica solo quando si tocca «Fai un video».
import {drawPapa} from './papa.js';
import {drawCard,meteoIcona} from './art.js';
import {tela,liscio,tra,semeDa,dado,effettiPer,LARGO,ALTO} from './effetti.js';

export const FPS=30,DURATA=8;
/** Da questo secondo in poi tutto è fermo: gli ultimi due secondi e mezzo sono la cartolina com'è. */
export const FERMA=5.5;
const ENTRA=.9,PRIMO=.55,ULTIMO=3.45,RIDOTTO=2/3,MARGINE=48;

/** Da tre punti a due (1080 → 720) facendo la media pesata: le scritte restano nitide più che con l'ingrandimento del browser. */
export async function riduci(c,opaca=false,respiro=()=>{}){
 const w=c.width,h=c.height,W=Math.round(w*RIDOTTO),H=Math.round(h*RIDOTTO),s=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,[f,g]=tela(W,H,opaca),im=g.createImageData(W,H),d=im.data;
 for(let Y=0,q=0;Y<H;Y++){
  if(Y%400===399)await respiro();
  const pari=Y%2===0,y=(Y>>1)*3,a=(y+(pari?0:2))*w,b=(y+1)*w;              // riga piena (peso 1) e riga a metà (peso ½)
  for(let X=0;X<W;X++,q+=4){
   const x=(X>>1)*3,i=x+(X%2?2:0),j=x+1,p1=(a+i)*4,p2=(a+j)*4,p3=(b+i)*4,p4=(b+j)*4;
   if(opaca){for(let k=0;k<3;k++)d[q+k]=(s[p1+k]*4+(s[p2+k]+s[p3+k])*2+s[p4+k])/9+.5;d[q+3]=255}
   else{const a1=s[p1+3]*4,a2=s[p2+3]*2,a3=s[p3+3]*2,a4=s[p4+3],t=a1+a2+a3+a4;if(t){for(let k=0;k<3;k++)d[q+k]=(s[p1+k]*a1+s[p2+k]*a2+s[p3+k]*a3+s[p4+k]*a4)/t+.5;d[q+3]=t/9+.5}}
  }
 }
 g.putImageData(im,0,0);return f;
}

/** Ogni parte della cartolina su un foglio suo, già alla misura del video. I riquadri hanno un foglio grande quanto loro (più il margine per l'ombra). */
async function fogliDi(dati,respiro){
 const fogli=new Map(),[provino]=tela(8,8),[niente,vuoto]=tela(1,1);           // il provino serve solo a misurare le parole
 const strato=(parte,m)=>{
  if(parte==='fuochi')return vuoto;                                         // nel video i fuochi li disegna effetti.js, mentre scoppiano
  if(m?.cornice){fogli.cornice=m.cornice;m=null}
  const x=m?3*Math.floor((m.x-MARGINE)/3):0,y=m?3*Math.floor((m.y-MARGINE)/3):0,w=m?3*Math.ceil((m.w+2*MARGINE)/3)+3:1080,h=m?3*Math.ceil((m.h+2*MARGINE)/3)+3:1920;
  const [c,g]=tela(w,h);g.translate(-x,-y);g.textAlign='center';g.textBaseline='middle';fogli.set(parte,{c,x:x*RIDOTTO,y:y*RIDOTTO,m});return g;
 };
 drawPapa(provino,{...dati,mark:null,strato},meteoIcona);
 await respiro();
 for(const [parte,f] of fogli){f.c=await riduci(f.c,parte==='foto',respiro);await respiro()}
 niente.width=0;return fogli;
}

/**
 * Prepara la scena da una cartolina (gli stessi dati di drawCard). Restituisce {largo, alto, fotogrammi, fermi, disegna(g, n), libera()}:
 * dal fotogramma «fermi» in poi l'immagine non cambia più. respiro: da aspettare tra un pezzo e l'altro, per non bloccare la pagina.
 */
export async function creaScena(dati,{occasione='',respiro=()=>{}}={}){
 const {d,c,model}=dati,papa=model==='papa',seme=semeDa([d.data,d.momento,c?.immagine,c?.id,d.nato?.nome].join('|')),r=dado(seme^0x5bd1e995);
 const [intera]=tela(1080,papa?1920:1350,true);drawCard(intera,{...dati,mark:null});await respiro();
 const ferma=await riduci(intera,true,respiro);intera.width=0;await respiro();
 const fogli=papa?await fogliDi(dati,respiro):new Map(),foto=papa?fogli.get('foto').c:ferma,alto=ferma.height;
 const tempo=d.momento==='sera'?d.meteo?.domani:d.meteo?.oggi;

 // chi entra e quando: dall'alto in basso, uno alla volta; saluto e data ci sono dal primo fotogramma, che è l'anteprima in chat
 const chi=[...fogli].filter(([id])=>!['foto','veli','saluto','data'].includes(id)).map(([id,f])=>({id,...f})).sort((a,b)=>a.m.y-b.m.y||a.m.x-b.m.x);
 const passo=chi.length>1?Math.min(.78,(ULTIMO-PRIMO)/(chi.length-1)):0;let prima=0;
 // chi ci mette di più (la Befana in volo) tiene in attesa anche i «fatto» di chi viene dopo: si accumulano in ordine
 chi.forEach((f,i)=>{f.volo=f.id==='fregio'&&d.fregio?.festa==='befana';f.dura=f.volo?1.6:ENTRA;f.da=PRIMO+i*passo;f.fatto=prima=Math.max(prima,f.da+f.dura)});
 const riquadri=chi.map(f=>({id:f.id,x:f.m.x*RIDOTTO,y:(f.m.y+(f.id==='nato'?38:0))*RIDOTTO,w:f.m.w*RIDOTTO,h:f.m.h*RIDOTTO,da:f.da+ENTRA*.6,piatto:!f.m.r&&['santo','frase','nato'].includes(f.id),targa:f.id==='nato'?105:0,sale:36*RIDOTTO}));
 const {lista,festa,tempo:cheTempo}=await effettiPer({d,foto,nome:c?.immagine||'',codice:tempo?.codice??null,riquadri,fine:FERMA-.15,occasione,seme,cornice:fogli.cornice},respiro);

 // sopra i veli si accumulano i riquadri già arrivati: così ogni fotogramma disegna solo quelli in movimento
 const [sopra,gs]=tela(LARGO,alto);let messi=-1;
 const accumula=t=>{const n=chi.filter(f=>t>=f.fatto).length;if(n===messi)return;if(n<messi||messi<0){gs.clearRect(0,0,LARGO,alto);messi=0;for(const id of ['saluto','data']){const f=fogli.get(id);if(f)gs.drawImage(f.c,f.x,f.y)}}for(;messi<n;messi++)gs.drawImage(chi[messi].c,chi[messi].x,chi[messi].y)};

 // la foto parte un po' più vicina e si allontana piano, rallentando fino a fermarsi dove sta nella cartolina
 const vicina=papa?.075:.035,ax=LARGO*(r()<.5?.3:.7),ay=alto*(papa?.55:.5),posa=(g,t)=>{const p=1-tra(0,1,t/(FERMA-.15)),s=1+vicina*p*p;g.setTransform(s,0,0,s,ax*(1-s),ay*(1-s))};
 const parte=(nome,g,t,q)=>{for(const e of lista)e[nome]?.(g,t,q)};

 function entra(g,f,t){
  const p=tra(0,1,(t-f.da)/f.dura),e=1-(1-p)**4;
  if(f.id==='firma'){                                                      // la firma si scrive, da sinistra a destra
   const w=f.c.width,fin=liscio(0,1,p)*(w+40);
   for(let k=0;k<6;k++){const a=k?fin-40+(k-1)*8:0,b=k?a+8:fin-40;if(b<=0||a>=w)continue;const x0=Math.max(0,Math.round(a)),x1=Math.min(w,Math.round(b));if(x1<=x0)continue;g.globalAlpha=k?1-k/6:1;g.drawImage(f.c,x0,0,x1-x0,f.c.height,f.x+x0,f.y,x1-x0,f.c.height)}
  }else if(f.volo){                                                        // la Befana arriva volando da sinistra; la luna e le stelle davanti a lei si accendono quando è quasi al suo posto
   const w=f.c.width,h=f.c.height,taglio=Math.round(w*.68),v=1-(1-p)**3;
   g.save();g.translate(f.x+taglio/2-(1-v)*(f.x+taglio),f.y+h/2+Math.sin(p*Math.PI*2)*16*(1-p)+(1-v)*34);g.rotate(-(1-v)*.1+Math.sin(p*Math.PI*2)*.02*(1-p));g.drawImage(f.c,0,0,taglio,h,-taglio/2,-h/2,taglio,h);g.restore();
   g.globalAlpha=liscio(.6,1,p);g.drawImage(f.c,taglio,0,w-taglio,h,f.x+taglio,f.y,w-taglio,h);
  }else if(f.id==='fregio'){                                               // il disegno della festa si apre dal centro verso i lati, come un ricamo
   const w=f.c.width,h=f.c.height,m=w/2,r=liscio(0,1,p)*(m+72);
   for(let k=0;k<9;k++)for(const lato of k?[-1,1]:[0]){
    const a=k?r-72+(k-1)*9:0,b=k?a+9:r-72;if(b<=0||a>=m)continue;
    const x0=Math.max(0,Math.round(lato<0?m-b:lato?m+a:m-b)),x1=Math.min(w,Math.round(lato<0?m-a:m+b));if(x1<=x0)continue;
    g.globalAlpha=1-k/9;g.drawImage(f.c,x0,0,x1-x0,h,f.x+x0,f.y,x1-x0,h);
   }
  }else{
   g.globalAlpha=liscio(0,.6,p);const giu=(1-e)*30;
   if(f.m.r){const cx=(f.m.x+f.m.w/2)*RIDOTTO,cy=(f.m.y+f.m.h/2)*RIDOTTO;g.save();g.translate(cx,cy+giu);g.rotate((1-e)*(f.m.r>0?-.055:.055));g.drawImage(f.c,f.x-cx,f.y-cy);g.restore()}
   else g.drawImage(f.c,f.x,f.y+giu);
  }
  g.globalAlpha=1;
 }

 return {largo:LARGO,alto,fotogrammi:FPS*DURATA,fermi:Math.round(FPS*FERMA),festa,tempo:cheTempo,ferma,
  disegna(g,n){
   const t=n/FPS;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
   if(t>=FERMA){g.drawImage(ferma,0,0);return}
   const q=(1-liscio(4.3,FERMA-.15,t))*(papa?1:.6);
   posa(g,t);g.drawImage(foto,0,0);parte('foto',g,t,q);g.setTransform(1,0,0,1,0,0);
   parte('aria',g,t,q);
   if(papa)g.drawImage(fogli.get('veli').c,0,0);
   parte('cielo',g,t,q);
   accumula(t);g.drawImage(sopra,0,0);
   for(const f of chi)if(t>f.da&&t<f.fatto)entra(g,f,t);
   parte('davanti',g,t,q);
   const vera=liscio(FERMA-.45,FERMA-.05,t);if(vera>0){g.globalAlpha=vera;g.drawImage(ferma,0,0);g.globalAlpha=1}
  },
  libera(){for(const f of fogli.values())f.c.width=0;ferma.width=sopra.width=0;fogli.clear();lista.length=0}};
}
