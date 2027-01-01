// I disegni di «La Voce dell'Arena»: la testata e cinque vignette a penna, a due colori come il giornale: inchiostro nero e oro.
// Per cambiarli basta cambiare questo file: la pagina, la stampa e l'immagine da mandare prendono tutto da qui. La consegna sta in strumenti/brief/BRIEF_GIORNALE.md.
//   disegni[nome](g, {larghezza, altezza, …})   g è il contesto 2D di un canvas trasparente, in unità di MISURE; niente caso, niente ora: lo stesso disegno ogni volta.
export const MISURE={testata:[710,84],colpo:[320,240],cantonata:[320,240],scimmia:[320,240],tempo:[320,240],parola:[320,240]};
const NERO='#14120f',ORO='#eab02c',CARTA='#ffffff',TAU=Math.PI*2;

// ---- la penna
/** Una curva liscia che passa per tutti i punti. */
function curva(p,chiusa=false,n=12){
 const out=[],N=p.length,q=i=>chiusa?p[(i+N)%N]:p[Math.max(0,Math.min(N-1,i))];
 for(let i=0;i<(chiusa?N:N-1);i++)for(let k=0;k<n;k++){const t=k/n,[a,b,c,d]=[q(i-1),q(i),q(i+1),q(i+2)],f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);out.push([f(0),f(1)])}
 if(!chiusa)out.push(p[N-1]);return out;
}
/** Un tratto di pennino: si allarga verso il centro e si assottiglia alle punte (da, a: quanto resta all'inizio e alla fine). */
function penna(g,punti,largo=6,{da=.4,a=.4,colore=NERO}={}){
 const c=curva(punti),n=c.length-1,su=[],giu=[],w=i=>{const t=i/n,k=Math.sin(t*Math.PI),e=t<.5?da:a;return largo/2*(e+(1-e)*k)};
 c.forEach(([x,y],i)=>{const [x0,y0]=c[Math.max(0,i-1)],[x1,y1]=c[Math.min(n,i+1)],L=Math.hypot(x1-x0,y1-y0)||1,m=w(i);su.push([x-(y1-y0)/L*m,y+(x1-x0)/L*m]);giu.push([x+(y1-y0)/L*m,y-(x1-x0)/L*m])});
 g.fillStyle=colore;g.beginPath();[...su,...giu.reverse()].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
 for(const i of [0,n]){g.beginPath();g.arc(c[i][0],c[i][1],w(i),0,TAU);g.fill()}
}
const forma=(punti,liscia=false)=>{const t=new Path2D;(liscia?curva(punti,true):punti).forEach(([x,y],i)=>i?t.lineTo(x,y):t.moveTo(x,y));t.closePath();return t};
const tondo=(x,y,rx,ry=rx,giro=0)=>{const t=new Path2D;t.ellipse(x,y,rx,ry,giro,0,TAU);return t};
/** Riempie una forma e la ripassa a inchiostro. */
function segna(g,f,{pieno=CARTA,largo=6,bordo=NERO}={}){if(pieno){g.fillStyle=pieno;g.fill(f)}if(largo){g.strokeStyle=bordo;g.lineWidth=largo;g.lineJoin=g.lineCap='round';g.stroke(f)}}
/** Le ombre delle incisioni: righe parallele dentro una forma. */
function ombra(g,f,{passo=8,largo=2.6,gradi=-45,colore=NERO}={}){
 g.save();g.clip(f);g.translate(160,120);g.rotate(gradi*Math.PI/180);g.fillStyle=colore;for(let y=-210;y<210;y+=passo)g.fillRect(-260,y,520,largo);g.restore();
}
/** Una moneta d'oro vista di sbieco. */
function moneta(g,x,y,r,giro=0,schiaccia=.72,bordo=4.6){const f=tondo(x,y,r,r*schiaccia,giro);segna(g,f,{pieno:ORO,largo:bordo});if(r>11){g.lineWidth=bordo*.45;g.stroke(tondo(x,y,r*.6,r*.6*schiaccia,giro))}}

// ---- la testata: il nome e, in mezzo, l'arena da cui esce la luce
function testata(g,{larghezza:w,altezza:h}){
 const sx='La Voce',dx='dell’Arena',E=116,S=14;g.font='700 100px Lora, Georgia, serif';g.textAlign='left';g.textBaseline='alphabetic';
 const a=g.measureText(sx).width,b=g.measureText(dx).width,corpo=Math.min(70,(w-6-E-S*2)/(a+b)*100),x=(w-(a+b)*corpo/100-E-S*2)/2,cx=x+a*corpo/100+S+E/2;
 g.fillStyle=NERO;g.font=`700 ${corpo}px Lora, Georgia, serif`;g.fillText(sx,x,h-13);g.fillText(dx,cx+E/2+S,h-13);
 const R=56,r=14.5,muro=31,su=h-6-r-muro,giro=(k,z=0)=>tondo(cx,su+z,R*k,r*k),bordo=(t,k,z=0)=>[cx+R*k*Math.sin(t),su+z+r*k*Math.cos(t)];
 for(let i=-5;i<=5;i++){const t=i*15*Math.PI/180,l=i%2?25:32,k=(d,z)=>[cx+Math.sin(t+z)*d*1.4,su-Math.cos(t+z)*d];g.fillStyle=ORO;g.fill(forma([k(13,-.08),k(l,-.05),k(l,.05),k(13,.08)]))}
 const fianco=new Path2D;fianco.ellipse(cx,su,R,r,0,Math.PI,0,true);fianco.ellipse(cx,su+muro,R,r,0,0,Math.PI);fianco.closePath();g.fillStyle=NERO;g.fill(fianco);
 // le gradinate e, in fondo, la sabbia d'oro
 segna(g,giro(1),{largo:2.8});for(const [k,z] of [[.86,.9],[.72,1.8]])segna(g,giro(k,z),{pieno:null,largo:1.3});
 for(let i=0;i<12;i++){const t=(i+.5)/12*TAU;g.lineWidth=1.1;g.beginPath();g.moveTo(...bordo(t,.58,2.8));g.lineTo(...bordo(t,.95,.3));g.stroke()}
 segna(g,giro(.56,2.8),{pieno:ORO,largo:2.2});
 // due file di archi, più stretti verso i lati
 g.strokeStyle=CARTA;g.lineWidth=1.4;g.beginPath();g.ellipse(cx,su+13.5,R-.6,r,0,.08,Math.PI-.08);g.stroke();
 g.fillStyle=CARTA;for(let i=-7;i<=7;i++){const t=i*11.2*Math.PI/180,[ax,ay]=bordo(t,1),c=Math.cos(t);for(const [su1,giu1,m] of [[7.4,11.4,2.3],[19.6,muro-2.4,3.1]]){const l=m*c+.25;g.beginPath();g.moveTo(ax-l,ay+giu1);g.lineTo(ax-l,ay+su1);g.ellipse(ax,ay+su1,l,m,0,Math.PI,0);g.lineTo(ax+l,ay+giu1);g.closePath();g.fill()}}
}

// ---- «Il colpo»: la freccia nel centro del bersaglio, e saltano fuori le monete
function colpo(g){
 for(const p of [[[136,176],[118,233]],[[214,176],[240,233]]])penna(g,p,15,{da:.8,a:.7});
 const cx=172,cy=106,gira=-.1,anello=(k,c,l=0)=>segna(g,tondo(cx,cy,78*k,94*k,gira),{pieno:c,largo:l});
 g.fillStyle=NERO;g.fill(tondo(cx+13,cy+4,79,95,gira));
 anello(1,CARTA,6.5);anello(.8,NERO);anello(.59,CARTA);anello(.39,NERO);anello(.24,ORO);
 // la freccia: prima un alone di carta, così si stacca dagli anelli neri
 const da=[27,196],a=[168,110],L=Math.hypot(a[0]-da[0],a[1]-da[1]),u=[(a[0]-da[0])/L,(a[1]-da[1])/L],P=(t,o=0)=>[da[0]+u[0]*t-u[1]*o,da[1]+u[1]*t+u[0]*o];
 g.lineCap='round';g.strokeStyle=CARTA;g.lineWidth=19;g.beginPath();g.moveTo(...P(20));g.lineTo(...P(L));g.stroke();
 g.strokeStyle=NERO;g.lineWidth=8;g.beginPath();g.moveTo(...P(0));g.lineTo(...P(L));g.stroke();
 for(const s of [-1,1]){segna(g,forma([P(6,s*3),P(-10,s*20),P(34,s*20),P(54,s*3)]),{pieno:ORO,largo:5});for(const t of [10,24])penna(g,[P(t+6,s*5),P(t-5,s*16)],2.6)}
 for(const [t,da1,a1] of [[-.95,272,42],[-.32,286,104],[.3,280,166]])penna(g,[[da1-18*Math.cos(t)-10,a1-18*Math.sin(t)],[da1-18*Math.cos(t)-1,a1-18*Math.sin(t)+(a1<100?-4:a1>150?4:0)]],5,{da:.3,a:1});
 moneta(g,286,36,19,-.5);moneta(g,300,104,16,.35);moneta(g,288,172,18,-.2);
}

// ---- «La cantonata»: un robot corre senza guardare e prende in pieno lo spigolo di una casa (è il modo di dire, preso alla lettera). E vede le stelle
const stella=(x,y,r,gira=0)=>forma([...Array(10)].map((_,i)=>{const t=i*TAU/10-Math.PI/2+gira,l=i%2?r*.46:r;return [x+Math.cos(t)*l,y+Math.sin(t)*l]}));
const lastra=(x,y,w,h,r,giro)=>{const t=new Path2D,m=new DOMMatrix().translateSelf(x,y).rotateSelf(giro),q=new Path2D;q.roundRect(-w/2,-h/2,w,h,r);t.addPath(q,m);return t};
function cantonata(g){
 const O=150,X=222,destra=(y,k=1)=>[X+(320-X)*k,O+(y-O)*(1-.2*k)],sinistra=(y,k=1)=>[X-46*k,O+(y-O)*(1-.12*k)];
 // la casa: due muri che si incontrano sullo spigolo di pietra
 const muroD=forma([[X,-6],destra(-6),destra(224),[X,224]]),muroS=forma([[X,-6],sinistra(-6),sinistra(224),[X,224]]);
 segna(g,muroD,{largo:0});segna(g,muroS,{largo:0});ombra(g,muroS,{passo:7,largo:3.2,gradi:62});
 const scuro=forma([destra(58,.56),destra(58,1.1),destra(140,1.1),destra(140,.56)]);segna(g,scuro,{pieno:NERO,largo:5});
 const anta=forma([destra(56,.42),destra(56,.6),destra(142,.6),destra(142,.42)]);segna(g,anta,{largo:4});ombra(g,anta,{passo:9,largo:3,gradi:-8});penna(g,[destra(149,.4),destra(149,1.1)],7,{da:.9,a:.9});
 for(const [y,k] of [[22,.62],[190,.7],[206,.94]])penna(g,[destra(y,k-.1),destra(y,k+.1)],3);
 for(let k=0;k<9;k++){const y1=224-26*k,y0=y1-26,d=k%2?.22:.38,s=k%2?.62:.36;for(const f of [forma([[X,y0],destra(y0,d),destra(y1,d),[X,y1]]),forma([[X,y0],sinistra(y0,s),sinistra(y1,s),[X,y1]])])segna(g,f,{largo:3.6})}
 g.strokeStyle=NERO;g.lineWidth=6.5;g.lineCap='round';g.beginPath();g.moveTo(X,-6);g.lineTo(X,224);g.stroke();
 penna(g,[[6,230],[120,229],[316,208]],6,{da:.3,a:.9});
 // il botto, dietro la testa
 segna(g,forma([...Array(20)].map((_,i)=>{const t=i/20*TAU,l=i%2?24:[44,36,46,34,42,46,36,44,34,42][i/2];return [212+Math.cos(t)*l*.9,94+Math.sin(t)*l]})),{largo:5.5});
 // le gambe e le braccia
 const arto=(...p)=>{g.strokeStyle=NERO;g.lineWidth=12;g.lineCap=g.lineJoin='round';g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
 arto([92,192],[62,206],[34,190]);segna(g,lastra(27,184,34,17,8,58),{largo:5});
 arto([114,196],[134,208],[124,222]);segna(g,lastra(133,223,40,15,7,0),{largo:5});
 arto([78,152],[48,146],[32,120]);segna(g,tondo(30,114,10),{largo:5});
 arto([130,156],[166,172],[204,150]);
 segna(g,lastra(102,168,62,58,13,17),{largo:6.5});segna(g,tondo(108,162,10),{pieno:ORO,largo:4.6});for(const y of [181,189])penna(g,[[86,y-5],[106,y+1]],3.6,{da:.9,a:.9});
 segna(g,tondo(206,148,10),{largo:5});
 arto([128,140],[134,128]);
 // la testa contro lo spigolo, con gli occhi a croce
 segna(g,lastra(112,98,15,26,6,-9),{pieno:ORO,largo:5});segna(g,lastra(160,95,86,66,18,-9),{largo:6.5});
 for(const [x,y] of [[146,92],[182,86]])for(const s of [-1,1])penna(g,[[x-8,y-8*s],[x+8,y+8*s]],6.5,{da:.9,a:.9});
 penna(g,[[146,117],[153,111],[160,116],[167,109],[174,113],[181,106],[187,109]],5.4,{da:.8,a:.8});
 penna(g,[[152,63],[143,55],[156,49],[143,42],[151,35]],5,{da:1,a:1});segna(g,tondo(150,27,9),{pieno:ORO,largo:5});
 for(const [x,y,r,q] of [[108,45,15,-.2],[80,82,11,.25],[196,30,15,.2]])segna(g,stella(x,y,r,q),{pieno:ORO,largo:4.6});
 for(const p of [[[8,62],[48,60]],[[4,88],[26,87]],[[14,38],[70,36]]])penna(g,p,5,{da:.2,a:.8});
}

// ---- «L'angolo della Scimmia»: lancia la monetina e guarda che cosa esce
function scimmia(g){
 segna(g,forma([[46,246],[58,206],[92,180],[126,176],[164,182],[200,204],[214,246]],true),{pieno:NERO,largo:0});
 // il braccio e la mano: il pollice ha appena lanciato
 g.strokeStyle=NERO;g.lineCap=g.lineJoin='round';g.lineWidth=27;g.beginPath();g.moveTo(186,216);g.quadraticCurveTo(264,242,266,170);g.stroke();
 segna(g,lastra(251,120,19,46,9.5,-14),{largo:6});
 segna(g,forma([[241,152],[246,134],[266,128],[289,133],[292,154],[281,171],[252,171]],true),{largo:6});for(const y of [140,150,160])penna(g,[[267,y],[288,y-1]],3.4);
 g.save();g.translate(-12,0);
 // la testa
 for(const x of [60,214]){segna(g,tondo(x,122,31),{pieno:NERO,largo:0});segna(g,tondo(x+(x<100?3:-3),123,17),{largo:0})}
 segna(g,forma([[137,42],[186,56],[210,100],[205,152],[172,190],[137,197],[102,190],[69,152],[64,100],[88,56]],true),{pieno:NERO,largo:0});
 for(const p of [[[126,48],[118,32],[104,26]],[[138,46],[138,28],[128,14]],[[150,48],[158,32],[172,28]]])penna(g,p,9,{da:1,a:.15});
 const muso=new Path2D;muso.addPath(tondo(111,108,33,36));muso.addPath(tondo(163,108,33,36));muso.addPath(tondo(137,153,50,33));g.fillStyle=CARTA;g.fill(muso);
 // gli occhi seguono la moneta
 for(const x of [116,166]){g.fillStyle=NERO;g.fill(tondo(x,105,10.5,13));g.fillStyle=CARTA;g.fill(tondo(x+4.4,98.5,4.4))}
 penna(g,[[100,84],[113,77],[127,83]],6);penna(g,[[154,80],[169,73],[183,80]],6);
 penna(g,[[128,134],[131,138],[133,135]],5.5);penna(g,[[141,135],[144,138],[147,134]],5.5);
 penna(g,[[101,152],[116,167],[140,172],[163,165],[177,149]],7,{da:.5,a:.5});penna(g,[[173,144],[181,147],[183,153]],4.6);
 g.restore();
 // la moneta in aria
 moneta(g,262,44,30,-.25,.94,6);penna(g,[[248,33],[254,27],[262,25]],4.6,{colore:CARTA});
 for(const p of [[[247,92],[248,82]],[[264,90],[264,80]],[[281,92],[280,82]],[[220,36],[211,31]],[[220,54],[211,57]],[[304,36],[313,31]],[[304,54],[313,57]]])penna(g,p,5.4);
}

// ---- «Il tempo in borsa»: lo stesso palazzo sotto cinque cieli. cielo: 'sole pieno', 'sereno', 'nuvole', 'pioggia', 'temporale'
const GOBBE=[[-46,10,17],[-20,-8,26],[14,-4,24],[42,9,18]];
function nuvola(g,x,y,s,{pieno=CARTA,largo=5.5,riga=true}={}){
 const giro=(d,c)=>{g.fillStyle=c;for(const [a,b,r] of GOBBE){g.beginPath();g.arc(x+a*s,y+b*s,r*s+d,0,TAU);g.fill()}g.beginPath();g.roundRect(x-63*s-d,y+4*s-d,123*s+d*2,24*s+d*2,(11*s+d));g.fill();g.fillRect(x-42*s,y-6*s,80*s,22*s)};
 giro(largo/2,NERO);giro(-largo/2,pieno);
 if(riga)for(const [a,b,c] of [[-40,40,17],[-22,30,9]])penna(g,[[x+a*s,y+c*s],[x+c*s*.2,y+(c+2)*s],[x+b*s,y+c*s]],3.2*Math.max(s,.8),{colore:pieno===NERO?CARTA:NERO});
}
function sole(g,x,y,r,raggi,lungo){
 for(let i=0;i<raggi;i++){const t=i/raggi*TAU-Math.PI/2,l=r+(i%2?lungo*.62:lungo),k=(d,z)=>[x+Math.cos(t+z)*d,y+Math.sin(t+z)*d];segna(g,forma([k(r+9,-.1),k(l,0),k(r+9,.1)]),{pieno:i%2?NERO:ORO,largo:i%2?1.5:3})}
 segna(g,tondo(x,y,r),{pieno:ORO,largo:5.5});penna(g,[[x-r*.55,y-r*.1],[x-r*.4,y-r*.45],[x-r*.05,y-r*.6]],4,{colore:CARTA});
}
const goccia=(g,x,y,l,s=.42)=>penna(g,[[x,y],[x-l*s,y+l]],3.6,{da:.3,a:.9});
function tempo(g,{cielo='sereno'}={}){
 const brutto=cielo==='pioggia'||cielo==='temporale';
 if(cielo==='sole pieno'){sole(g,232,54,27,16,29);for(const [x,y,s] of [[56,46,1],[92,28,.8],[104,62,.66]])penna(g,[[x-15*s,y-5*s],[x-6*s,y-8*s],[x,y+1],[x+6*s,y-8*s],[x+15*s,y-5*s]],4.4)}
 if(cielo==='sereno'){sole(g,232,52,24,16,25);nuvola(g,82,48,.72);nuvola(g,272,84,.5,{riga:false})}
 if(cielo==='nuvole'){segna(g,tondo(184,38,25),{pieno:ORO,largo:5.5});nuvola(g,238,52,1.02);nuvola(g,84,56,1.1)}
 if(cielo==='pioggia'){for(const [x,y] of [[34,82],[58,104],[82,84],[108,78],[214,84],[238,72],[262,92],[290,80],[306,108],[20,120],[280,122]])goccia(g,x,y,22);nuvola(g,238,46,.98);nuvola(g,92,44,1.2)}
 if(cielo==='temporale'){for(const [x,y] of [[30,84],[52,108],[78,90],[104,74],[204,72],[232,96],[298,82],[310,112],[18,124]])goccia(g,x,y,26,.7);nuvola(g,230,38,1.08,{pieno:NERO});nuvola(g,90,42,1.24,{pieno:NERO});
  segna(g,forma([[262,62],[238,104],[257,103],[240,150],[288,92],[267,93],[284,62]]),{pieno:ORO,largo:5});segna(g,forma([[70,76],[56,102],[68,102],[56,132],[88,94],[75,94],[86,76]]),{pieno:ORO,largo:4})}
 // le case ai lati
 for(const [x,y,w,fin] of [[8,158,60,[[20,172],[42,172],[20,194],[42,194]]],[252,150,60,[[268,166],[290,166],[268,190],[290,190]]]]){const f=forma([[x,y],[x+w,y],[x+w,224],[x,224]]);segna(g,f,{largo:4.6});ombra(g,f,{passo:brutto?6:9,largo:2.4,gradi:brutto?-45:0});for(const [a,b] of fin)segna(g,forma([[a,b],[a+11,b],[a+11,b+13],[a,b+13]]),{pieno:brutto?ORO:CARTA,largo:3.4})}
 // il palazzo della borsa
 segna(g,tondo(160,82,6.5),{pieno:ORO,largo:4.4});
 segna(g,forma([[60,130],[160,88],[260,130]]),{largo:6.5});segna(g,tondo(160,115,8),{pieno:ORO,largo:4});
 segna(g,forma([[70,146],[250,146],[250,204],[70,204]]),{pieno:NERO,largo:0});segna(g,forma([[149,162],[171,162],[171,206],[149,206]]),{pieno:ORO,largo:0});
 for(let i=0;i<6;i++){const x=76+i*30.8;segna(g,forma([[x,148],[x+14,148],[x+14,204],[x,204]]),{largo:3.6});penna(g,[[x+9.6,154],[x+9.6,199]],2.4)}
 segna(g,forma([[58,130],[262,130],[262,147],[58,147]]),{largo:5.5});
 segna(g,forma([[58,204],[262,204],[262,213],[58,213]]),{largo:4.6});segna(g,forma([[44,213],[276,213],[276,224],[44,224]]),{largo:4.6});
 penna(g,[[4,226],[160,227],[316,226]],7,{da:.3,a:.3});
 if(cielo==='pioggia'){g.strokeStyle=NERO;g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(66,172);g.lineTo(66,214);g.arc(60,214,6,0,Math.PI);g.stroke();
  const o=new Path2D;o.moveTo(26,186);o.bezierCurveTo(28,136,104,136,106,186);o.quadraticCurveTo(96,176,86,186);o.quadraticCurveTo(76,176,66,186);o.quadraticCurveTo(56,176,46,186);o.quadraticCurveTo(36,176,26,186);o.closePath();segna(g,o,{pieno:ORO,largo:5});
  penna(g,[[66,148],[49,162],[46,184]],3.4,{da:.8,a:.8});penna(g,[[66,148],[83,162],[86,184]],3.4,{da:.8,a:.8});penna(g,[[66,148],[66,140]],5,{da:1,a:1})}
}

// ---- «La parola del mese»: il vocabolario aperto e la lente sulla parola
function parola(g){
 const pagina=s=>{const x=v=>160+s*v;return [...curva([[x(0),92],[x(40),70],[x(92),66],[x(140),78]]),...curva([[x(140),190],[x(92),179],[x(40),183],[x(0),205]])]};
 for(const s of [-1,1]){const x=v=>160+s*v;segna(g,forma([[x(0),104],[x(150),86],[x(150),204],[x(12),220],[x(0),220]]),{pieno:NERO,largo:7})}
 for(const s of [-1,1]){const f=forma(pagina(s));segna(g,f,{largo:6})}
 ombra(g,forma([[160,92],[184,78],[184,186],[160,205]]),{passo:7,largo:2.6,gradi:-34});
 const riga=(s,k,da,a,l=5.4)=>{const x=v=>160+s*v,y=v=>97+k*17.5-(v<40?(1-Math.pow(1-v/40,2))*18+3:21+Math.sin((v-40)/100*Math.PI)*4-(v-40)*.11);penna(g,[[x(da),y(da)],[x((da+a)/2),y((da+a)/2)],[x(a),y(a)]],l,{da:.9,a:.8})};
 riga(-1,0,74,126,9);for(let k=1;k<6;k++)riga(-1,k,k===5?64:26,126);for(let k=4;k<6;k++)riga(1,k,30,k===5?80:124);
 segna(g,forma([[150,206],[170,206],[171,236],[160.5,228],[150,236]]),{pieno:ORO,largo:4.6});
 // la lente
 g.lineCap='round';g.strokeStyle=NERO;g.lineWidth=23;g.beginPath();g.moveTo(264,152);g.lineTo(300,196);g.stroke();g.strokeStyle=ORO;g.lineWidth=9;g.beginPath();g.moveTo(272,162);g.lineTo(299,195);g.stroke();
 const vetro=tondo(226,106,50);segna(g,vetro,{largo:17});g.strokeStyle=ORO;g.lineWidth=7;g.stroke(vetro);
 g.save();g.clip(tondo(226,106,41));g.fillStyle=ORO;g.fillRect(180,94,92,26);g.restore();
 penna(g,[[193,114],[199,99],[204,114],[210,104],[215,114],[222,104],[227,114],[234,99],[238,114],[245,104],[250,113],[258,109]],6,{da:.8,a:.6});penna(g,[[204,84],[226,84],[246,84]],5,{da:.8,a:.8});penna(g,[[204,132],[222,132],[238,132]],5,{da:.8,a:.8});
}
export const disegni={testata,colpo,cantonata,scimmia,tempo,parola};
