// Il disegno piatto della corsa, su canvas normale: serve quando il telefono o la TV non hanno il 3D e per l'anteprima nella pagina «Oggi».
// Stessa interfaccia della scena in 3D (disegna, ridimensiona, posizioni, distruggi), così la pagina non deve sapere quale delle due sta usando.
// È uno spaccato del mare di notte: sopra il pelo dell'acqua c'è il cielo, sotto c'è il fondo. Le concorrenti sono dischi luminosi con lo stesso colore
// e lo stesso simbolo della scena di GPT; la scia è la strada fatta. L'altezza sull'acqua è lo scarto vero, uguale per tutte.
const SIMBOLI=['claude','gpt','gemini','grok','squadra','scimmia'];
const TAU=Math.PI*2,limita=(x,a,b)=>Math.max(a,Math.min(b,x)),liscia=x=>{x=limita(x,0,1);return x*x*(3-2*x)};
/** Numeri «a caso» sempre uguali: stelle e palazzi non cambiano da un disegno all'altro. */
function dado(seme){let a=seme>>>0;return ()=>{a=a+0x6D2B79F5>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const tinta=(c,a,verso=0)=>{const [r,g,b]=rgb(c).map(v=>Math.round(verso>0?v+(255-v)*verso:v*(1+verso)));return 'rgba('+r+','+g+','+b+','+a+')'};
/** Curva morbida che passa per i valori veri senza mai superarli (Fritsch-Carlson). Restituisce f(t), con t in giorni. */
export function morbida(v){
 const n=v.length;if(n<2)return ()=>v[0]||0;
 const d=v.slice(1).map((x,i)=>x-v[i]),m=v.map((_,i)=>i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
 return t=>{const x=limita(t,0,n-1),i=Math.min(n-2,Math.floor(x)),u=x-i,u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*v[i]+(u3-2*u2+u)*m[i]+(3*u2-2*u3)*v[i+1]+(u3-u2)*m[i+1]};
}

export function creaScena({canvas,dati,opzioni={}}){
 const g=canvas.getContext('2d'),{calma=false,contrasto=false,tv=false,piede=0}=opzioni,N=dati.giorni.length,quanti=dati.corridori.length;
 let ultimoValido=0;const acqua=dati.acqua.map(v=>v==null?ultimoValido:ultimoValido=v);
 // lo scarto dall'acqua, giorno per giorno: è l'altezza di ogni concorrente
 const corse=dati.corridori.map((c,k)=>{
  let u=c.valori.find(v=>v!=null)??0;const scarti=c.valori.map((v,i)=>(u=v==null?u:v)-acqua[i]);
  return {...c,k,scarti,f:morbida(scarti),dietro:c.tratto!=='pieno',corsia:k-(quanti-1)/2};
 });
 const tutti=corse.flatMap(c=>c.scarti),minimo=N===1?1:.4,alto=Math.max(minimo*.6,...tutti),basso=Math.max(minimo,...tutti.map(v=>-v));
 const eventi=(dati.eventi||[]).map(e=>({...e,c:corse.find(c=>c.id===e.id)})).filter(e=>e.c);
 let W=1,H=1,D=1,y0=1,X0=1,scala=1,r=10,tOra=0,sfondo=null;const aloni=new Map();

 /** Quanti giorni stanno nello schermo: tutti se sono pochi; nelle corse lunghe una finestra che in fondo si apre su tutta la strada. */
 const finestra=t=>{const tutta=Math.max(1,N-1),vicina=Math.min(tutta,tv||W>H*1.2?30:22);if(tutta<=vicina)return tutta;const coda=Math.max(2.5,tutta*.05);return vicina+(tutta-vicina)*liscia((t-(tutta-coda))/coda)};
 const passo=t=>(X0-W*.05)/finestra(t);
 const altezza=v=>y0-v*scala;

 function alone(colore,raggio){
  const k=colore+Math.round(raggio);if(aloni.has(k))return aloni.get(k);
  const c=document.createElement('canvas'),R=Math.ceil(raggio*D);c.width=c.height=R*2;const q=c.getContext('2d'),s=q.createRadialGradient(R,R,0,R,R,R);
  s.addColorStop(0,tinta(colore,.9,.45));s.addColorStop(.18,tinta(colore,.55,.1));s.addColorStop(.5,tinta(colore,.16));s.addColorStop(1,tinta(colore,0));q.fillStyle=s;q.fillRect(0,0,R*2,R*2);aloni.set(k,c);return c;
 }
 /** Tutto quello che non si muove: cielo, luna, città e fari dello stadio. Si disegna una volta sola per misura. */
 function preparaSfondo(){
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const q=c.getContext('2d');q.setTransform(D,0,0,D,0,0);
  const oriz=y0-H*.035,caso=dado(1812),m=Math.min(W,H);
  const cielo=q.createLinearGradient(0,0,0,oriz);if(contrasto){cielo.addColorStop(0,'#000');cielo.addColorStop(1,'#0a1428')}else{cielo.addColorStop(0,'#050912');cielo.addColorStop(.45,'#0a1429');cielo.addColorStop(.82,'#152747');cielo.addColorStop(1,'#2a3a5c')}
  q.fillStyle=cielo;q.fillRect(0,0,W,oriz+1);
  if(!contrasto){ // il chiarore della città e dello stadio
   for(const [x,y,R,col] of [[.2,1,.55,'rgba(245,185,66,.20)'],[.62,1,.7,'rgba(245,170,80,.17)'],[.95,1,.4,'rgba(120,170,255,.16)']]){const s=q.createRadialGradient(W*x,oriz*y,0,W*x,oriz*y,Math.max(W,H)*R*.6);s.addColorStop(0,col);s.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=s;q.fillRect(0,0,W,oriz)}
  }
  for(let i=0;i<Math.round(W*H/3600);i++){const x=caso()*W,y=caso()*caso()*oriz*.95,a=.18+caso()*.6;q.fillStyle='rgba(226,236,255,'+a.toFixed(2)+')';q.beginPath();q.arc(x,y,(caso()<.12?1.25:.7)*(tv?1.7:1),0,TAU);q.fill()}
  // la luna
  const lx=W*(W>H*1.2?.86:.84),ly=oriz*(W>H*1.2?.2:.3),lr=m*(W>H*1.2?.045:.05);
  const luce=q.createRadialGradient(lx,ly,lr*.6,lx,ly,lr*7);luce.addColorStop(0,'rgba(255,240,205,.34)');luce.addColorStop(.3,'rgba(255,232,190,.10)');luce.addColorStop(1,'rgba(255,232,190,0)');q.fillStyle=luce;q.fillRect(0,0,W,oriz);
  const disco=q.createRadialGradient(lx-lr*.35,ly-lr*.35,lr*.1,lx,ly,lr);disco.addColorStop(0,'#fffaf0');disco.addColorStop(1,'#eed9a8');q.fillStyle=disco;q.beginPath();q.arc(lx,ly,lr,0,TAU);q.fill();
  q.fillStyle='rgba(190,160,105,.22)';for(const [x,y,a] of [[-.3,.1,.24],[.25,-.3,.16],[.3,.32,.2],[-.1,-.5,.12]]){q.beginPath();q.arc(lx+lr*x,ly+lr*y,lr*a,0,TAU);q.fill()}
  // la città, a due profondità, con le finestre accese
  for(const [alt,col,fin] of [[.15,'#101d37',.16],[.09,'#080f1f',.30]]){
   let x=-10;while(x<W+10){const w=m*(.028+caso()*.05),hh=oriz*alt*(.35+caso()*.9);q.fillStyle=col;q.fillRect(x,oriz-hh,w+1,hh+1);
    if(caso()<.16)q.fillRect(x+w*.45,oriz-hh-m*.025,Math.max(1,w*.06),m*.025);
    const p=m*(W>H*1.2?.0078:.0095);for(let yy=oriz-hh+p;yy<oriz-p;yy+=p*1.55)for(let xx=x+p*.6;xx<x+w-p*.7;xx+=p*1.35)if(caso()<fin){q.fillStyle=caso()<.75?'rgba(255,205,120,.62)':'rgba(190,215,255,.5)';q.fillRect(xx,yy,p*.55,p*.7)}
    x+=w+caso()*m*.006}
  }
  // i fari dello stadio
  for(const [fx,verso] of [[.07,1],[.955,-1]]){
   const x=W*fx,hh=oriz*.27,w=m*.052;q.fillStyle='#0b1426';q.fillRect(x-m*.0045,oriz-hh,m*.009,hh);
   const s=q.createRadialGradient(x,oriz-hh,0,x,oriz-hh,m*.26);s.addColorStop(0,'rgba(232,242,255,.42)');s.addColorStop(.25,'rgba(200,222,255,.12)');s.addColorStop(1,'rgba(200,222,255,0)');q.fillStyle=s;q.fillRect(x-m*.3,oriz-hh-m*.3,m*.6,m*.6);
   q.save();q.translate(x,oriz-hh);q.rotate(verso*.12);q.fillStyle='#16233f';q.fillRect(-w/2,-w*.42,w,w*.72);q.fillStyle='#f4f8ff';for(let a=0;a<4;a++)for(let b=0;b<3;b++){q.beginPath();q.arc(-w*.36+a*w*.24,-w*.28+b*w*.22,w*.075,0,TAU);q.fill()}q.restore();
  }
  // il mare lontano, fra l'orizzonte e il pelo dell'acqua davanti a noi
  const mare=q.createLinearGradient(0,oriz,0,y0);mare.addColorStop(0,contrasto?'#12305a':'#22395f');mare.addColorStop(1,'#0e2444');q.fillStyle=mare;q.fillRect(0,oriz,W,y0-oriz+1);
  for(let i=0;i<46;i++){const y=oriz+(y0-oriz)*caso(),w=lr*(.5+caso()*2.2);q.fillStyle='rgba(255,236,196,'+(.10+caso()*.28).toFixed(2)+')';q.fillRect(lx+(caso()-.5)*lr*3.4-w/2,y,w,Math.max(1,H*.0016))}
  // sotto: l'acqua profonda, che in basso finisce nel buio della pagina
  const fondo=q.createLinearGradient(0,y0,0,H);fondo.addColorStop(0,contrasto?'#0b3a6e':'#0f3a66');fondo.addColorStop(.3,'#0a2546');fondo.addColorStop(.72,'#071329');fondo.addColorStop(1,'#060a12');q.fillStyle=fondo;q.fillRect(0,y0,W,H-y0);
  if(!contrasto)for(let i=0;i<14;i++){const base=Math.floor(i/2),x=W*(.02+base*.155+(i%2)*.018),w=W*(.075-(i%2)*.036),s=q.createLinearGradient(0,y0,0,y0+(H-y0)*(.62+.03*base));s.addColorStop(0,'rgba(150,205,255,.045)');s.addColorStop(1,'rgba(150,205,255,0)');q.fillStyle=s;q.beginPath();q.moveTo(x,y0);q.lineTo(x+w,y0);q.lineTo(x+w*2.1-W*.05,H);q.lineTo(x-W*.09,H);q.closePath();q.fill()}
  return c;
 }
 function ridimensiona(larghezza,altezzaCanvas,densita){
  W=Math.max(1,larghezza);H=Math.max(1,altezzaCanvas);D=densita||1;canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);aloni.clear();
  const largo=W>H*1.2;r=(tv?1.55:1)*limita(Math.min(W,H)*(largo?.024:.031),8,22);
  // il pelo dell'acqua sta dove serve: più in alto se quasi tutte sono sotto, più in basso se sono sopra
  const su=H*(largo?.17:.19)+r*2.2,giu=(piede?H-piede:H*.849)-r*1.42,quota=limita(alto/(alto+basso),.36,.72);y0=su+(giu-su)*quota;
  scala=Math.min((y0-su)/alto,(giu-y0)/basso);X0=W*(largo?.70:.43);sfondo=preparaSfondo();
 }
 const dove=(c,t)=>({x:X0+c.corsia*r*(N===1?2.7:2.05),y:altezza(c.f(t))});

 /** La scia fino al giorno t: tre passate dello stesso tratto, dalla più larga e tenue alla più sottile e chiara. */
 function scia(c,t){
  const p=passo(t),da=Math.max(0,t-X0/p-1),fini=p>26?8:p>12?4:p>5?2:1,dx=c.corsia*r*2.05;g.beginPath();
  for(let i=Math.floor(da*fini);i<=Math.ceil(t*fini);i++){const u=Math.min(t,i/fini),x=X0+(u-t)*p+dx,y=altezza(c.f(u));i===Math.floor(da*fini)?g.moveTo(x,y):g.lineTo(x,y)}
  const w=r*(contrasto?.34:.25)*(c.dietro?.8:1),tratto=c.tratto==='tratteggiato'?[w*4,w*3.2]:c.tratto==='punteggiato'?[.01,w*2.7]:[];
  g.lineJoin='round';g.lineCap='round';
  if(!contrasto){g.setLineDash([]);g.globalCompositeOperation='lighter';for(const [largo,a] of [[8.5,.030],[6.4,.036],[4.6,.045],[3.1,.075],[1.9,.12]]){g.strokeStyle=tinta(c.colore,a*(c.dietro?.55:1));g.lineWidth=w*largo;g.stroke()}g.globalCompositeOperation='source-over'}
  g.setLineDash(tratto);g.strokeStyle=tinta(c.colore,c.dietro?.85:1,.28);g.lineWidth=w*(c.tratto==='punteggiato'?1.35:1);g.stroke();g.setLineDash([]);
 }
 /** Il segno di ogni concorrente, oltre al colore: gli stessi simboli della scena in 3D di GPT, così chi passa dall'una all'altra li ritrova. */
 function stella(punte,R,dentro,da=-Math.PI/2){for(let i=0;i<punte*2;i++){const a=da+Math.PI*i/punte,d=R*(i%2?dentro:1);i?g.lineTo(Math.cos(a)*d,Math.sin(a)*d):g.moveTo(Math.cos(a)*d,Math.sin(a)*d)}g.closePath()}
 function segno(c,R){
  g.beginPath();const k=SIMBOLI.indexOf(c.id)<0?6+c.k%2:SIMBOLI.indexOf(c.id);
  if(k===0){g.moveTo(0,-R);g.lineTo(R,0);g.lineTo(0,R);g.lineTo(-R,0);g.closePath()}
  else if(k===1){g.arc(0,0,R*.78,0,TAU);g.moveTo(R*.40,0);g.arc(0,0,R*.40,0,TAU,true)}
  else if(k===2)stella(4,R*1.12,.38);
  else if(k===3){g.moveTo(0,-R*.92);g.lineTo(R*.92,R*.68);g.lineTo(-R*.92,R*.68);g.closePath()}
  else if(k===4){const a=R*.24;g.rect(-a,-R*.86,a*2,R*1.72);g.rect(-R*.86,-a,R*.86-a,a*2);g.rect(a,-a,R*.86-a,a*2)}
  else if(k===5)stella(5,R*1.04,.46);
  else if(k===6)g.rect(-R*.7,-R*.7,R*1.4,R*1.4);else g.arc(0,0,R*.62,0,TAU);
  g.fill('evenodd');
 }
 /** Una concorrente: un disco del suo colore con il simbolo, la freccia che dice sopra o sotto, e la corona a chi è prima. */
 function pedina(c,x,y,s,prima){
  const R=r*(c.dietro?.9:1);g.save();g.translate(x,y);
  if(!contrasto){g.globalCompositeOperation='lighter';const A=R*(prima?4.4:3.6);g.globalAlpha=(c.dietro?.55:.85)*(calma?1:.92+.08*Math.sin(s*2.1+c.k));g.drawImage(alone(prima?'#F5B942':c.colore,A),-A,-A,A*2,A*2);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
  if(prima){
   g.fillStyle='#f5b942';g.strokeStyle='#32230e';g.lineWidth=R*.13;g.lineJoin='round';g.beginPath();[[-.5,-1.05],[-.66,-1.62],[-.24,-1.38],[0,-1.86],[.24,-1.38],[.66,-1.62],[.5,-1.05]].forEach(([a,b],i)=>i?g.lineTo(a*R,b*R):g.moveTo(a*R,b*R));g.closePath();g.stroke();g.fill();
   g.strokeStyle='#ffdc85';g.lineWidth=R*.16;g.beginPath();g.arc(0,0,R*1.14,0,TAU);g.stroke();
  }
  const l=g.createRadialGradient(-R*.35,-R*.4,R*.1,0,0,R);l.addColorStop(0,tinta(c.colore,1,.55));l.addColorStop(.6,tinta(c.colore,1,.12));l.addColorStop(1,tinta(c.colore,1,-.18));g.fillStyle=l;g.beginPath();g.arc(0,0,R,0,TAU);g.fill();
  if(contrasto){g.strokeStyle='#fff';g.lineWidth=R*.1;g.stroke()}
  g.fillStyle='#0a1420';g.beginPath();g.arc(0,0,R*.62,0,TAU);g.fill();g.fillStyle='#fffdf1';segno(c,R*.46);
  const v=c.f(tOra),su=v>1e-9?1:v<-1e-9?-1:0;g.translate(0,R*1.16);g.beginPath();if(su){g.moveTo(0,-R*.27*su);g.lineTo(R*.32,R*.19*su);g.lineTo(-R*.32,R*.19*su);g.closePath()}else g.rect(-R*.28,-R*.08,R*.56,R*.16);
  g.lineJoin='round';g.strokeStyle='#04101b';g.lineWidth=R*.16;g.stroke();g.fillStyle=su>0?'#45ffb3':su<0?'#ff7777':'#f5f8fd';g.fill();g.restore();
 }
 function disegna(t,s){
  t=tOra=limita(t,0,N-1);if(calma)s=0;g.setTransform(1,0,0,1,0,0);if(sfondo)g.drawImage(sfondo,0,0);g.setTransform(D,0,0,D,0,0);
  const p=passo(t),onda=x=>calma?0:(Math.sin(x*.021/(r/10)+s*1.1)+Math.sin(x*.047/(r/10)-s*.8)*.55)*r*.11;
  if(!calma&&!contrasto){ // qualche stella che tremola
   for(let i=0;i<9;i++){const x=(i*.137+.05)%1*W,y=(i*.071+.03)%1*y0*.5,a=.35+.35*Math.sin(s*(1.1+i*.13)+i*2.1);g.fillStyle='rgba(235,242,255,'+a.toFixed(2)+')';g.beginPath();g.arc(x,y,1.3*(tv?1.7:1),0,TAU);g.fill()}}
  // la partenza e le boe dei giorni: una ogni giorno, o una ogni tanti se la corsa è lunga
  const ogni=[1,2,5,10,20,50].find(k=>k*p>=r*2.1)||100,ordine=corse.map(c=>({c,q:dove(c,t)})),prima=laPrima(ordine);
  const px=X0-t*p;if(px>-r*4&&px<W+r*4){const a=g.createLinearGradient(0,y0-H*.3,0,y0+H*.16);a.addColorStop(0,'rgba(245,185,66,0)');a.addColorStop(.6,'rgba(245,185,66,.5)');a.addColorStop(1,'rgba(245,185,66,0)');g.fillStyle=a;const largaCorsia=(quanti-1)*r*(N===1?2.7:2.05)/2+r*2;g.fillRect(px-largaCorsia,y0-H*.3,Math.max(1.5,r*.12),H*.46)}
  for(let i=Math.max(0,Math.ceil((t-X0/p)/ogni)*ogni);i<N;i+=ogni){const x=X0+(i-t)*p;if(x>W+r)break;const fatta=i<=t+.001,y=y0+onda(x);g.fillStyle=fatta?'rgba(255,220,133,.95)':'rgba(188,200,220,.45)';g.beginPath();g.arc(x,y-r*.16,r*(i%5?.15:.22),0,TAU);g.fill();if(fatta&&!contrasto){g.fillStyle='rgba(255,220,133,.16)';g.beginPath();g.arc(x,y-r*.16,r*.55,0,TAU);g.fill()}}
  const inOrdine=[...corse].sort((a,b)=>b.dietro-a.dietro||a.k-b.k);for(const c of inOrdine)scia(c,t);
  // i guizzi: un cerchio che si allarga dove è successo qualcosa
  for(const e of eventi){const d=t-e.giorno;if(d<-.05||d>.9||!e.giorno)continue;const u=liscia((d+.05)/.95),q=dove(e.c,e.giorno),x=q.x-d*p,y=e.tipo==='sopra'||e.tipo==='sotto'?y0:q.y;
   g.strokeStyle=e.tipo==='primo'?'rgba(255,220,133,'+(.9*(1-u)).toFixed(3)+')':tinta(e.c.colore,.8*(1-u),.35);g.lineWidth=Math.max(1,r*.22*(1-u));g.beginPath();if(y===y0)g.ellipse(x,y,r*(1+u*4.2),r*(.3+u*1.1),0,0,TAU);else g.arc(x,y,r*(1.2+u*3.2),0,TAU);g.stroke()}
  // riflessi sul pelo dell'acqua di chi sta sopra
  if(!contrasto){g.globalCompositeOperation='lighter';for(const {c,q} of ordine)if(q.y<y0){const l=limita(1-(y0-q.y)/(H*.42),.1,1),s1=g.createLinearGradient(0,y0,0,y0+r*5);s1.addColorStop(0,tinta(c.colore,.30*l,.2));s1.addColorStop(1,tinta(c.colore,0));g.fillStyle=s1;g.fillRect(q.x-r*.7,y0,r*1.4,r*5)}g.globalCompositeOperation='source-over'}
  for(const {c,q} of [...ordine].sort((a,b)=>b.c.dietro-a.c.dietro||a.c.k-b.c.k))pedina(c,q.x,q.y,s,c===prima);
  // il velo dell'acqua davanti a chi sta sotto, e il pelo che luccica
  g.beginPath();g.moveTo(0,H);g.lineTo(0,y0+onda(0));for(let x=0;x<=W+8;x+=8)g.lineTo(x,y0+onda(x));g.lineTo(W,H);g.closePath();
  const velo=g.createLinearGradient(0,y0,0,H);velo.addColorStop(0,contrasto?'rgba(20,90,160,.25)':'rgba(24,92,150,.34)');velo.addColorStop(1,'rgba(6,14,30,.30)');g.fillStyle=velo;g.fill();
  g.beginPath();for(let x=0;x<=W+8;x+=8)x?g.lineTo(x,y0+onda(x)):g.moveTo(x,y0+onda(x));g.strokeStyle=contrasto?'#bfe2ff':'rgba(168,216,255,.85)';g.lineWidth=r*(contrasto?.26:.15);g.stroke();
  if(!contrasto){g.strokeStyle='rgba(120,190,255,.16)';g.lineWidth=r*.9;g.stroke()}
  if(!calma)for(let i=0;i<16;i++){const c=corse[i%quanti],q=dove(c,t);if(q.y<y0+r)continue;const u=(s*.32+i*.21)%1,y=q.y-r-u*(q.y-r-y0);g.strokeStyle='rgba(190,225,255,'+(.42*(1-u)).toFixed(2)+')';g.lineWidth=1;g.beginPath();g.arc(q.x+Math.sin(i*3+s*2)*r*.5,y,r*(.1+.1*(i%3)),0,TAU);g.stroke()}
 }
 /** Chi porta la corona: la più alta, se non è a pari merito. La Scimmia, dove l'indice non conta, è fuori gara e non la prende. */
 const laPrima=o=>{const [a,b]=o.filter(x=>!x.c.fuori).sort((a,b)=>a.q.y-b.q.y);return a&&(!b||b.q.y-a.q.y>.01)?a.c:null};
 return {disegna,ridimensiona,posizioni(t){const o=corse.map(c=>({c,q:dove(c,limita(t,0,N-1))})),prima=laPrima(o);return o.map(({c,q})=>({id:c.id,x:q.x,y:q.y,raggio:r,alto:q.y-r*(c===prima?1.95:1.1),visibile:q.x>=0&&q.x<=W&&q.y>=0&&q.y<=H}))},
  acqua:()=>({y:y0}),distruggi(){aloni.clear();sfondo=null;canvas.width=canvas.height=1}};
}
