// «Al bar»: i cinque personaggi e la scena. Disegno di Claude.
// Claude è un riccio pignolo, con gli occhiali e la matita infilata fra gli aculei; GPT è la rana dalla bocca larga, bretelle e farfallino; Gemini è un elefante che si
// ricorda tutto e beve l'espresso con la proboscide; Grok è un fenicottero con il chiodo e gli occhiali da sole; al bancone la Scimmia, con la coda che regge una tazzina.
// Gli umori si devono distinguere anche piccoli, sul telefono: contenta ha gli occhi ad archetto e ride, storta ha gli angoli della bocca in giù pure quando parla, chi dorme
// sbadiglia tondo. L'hanno chiesto le due giurie che hanno scelto questo disegno: non toglierlo.
// Ogni forma ha due toni: il suo colore e l'ombra dalla parte opposta alla luce, che viene da in alto davanti. L'umore cambia occhi, sopracciglia, bocca e postura, e in più
// quello che ognuno ha di suo: gli aculei del riccio, la gola della rana, orecchie e proboscide dell'elefante, il collo del fenicottero.
// Niente testi, niente immagini, niente filtri, niente numeri a caso: stessa scena, stesso disegno.
const {PI,sin,cos,min,max}=Math;
const P=d=>new Path2D(d),ov=(x,y,a,b=a,r=0)=>{const p=new Path2D();p.ellipse(x,y,a,b,r,0,PI*2);return p};
const NERO='#2b1712',BIANCO='#fffaf0';

// ---------------------------------------------------------------- colori
const memoria=new Map(),numeri=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/** Due colori mescolati: con t=0 resta il primo, con t=1 il secondo. */
function mix(a,b,t){const k=a+b+t;let c=memoria.get(k);if(!c){const x=numeri(a),y=numeri(b);c='#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');memoria.set(k,c)}return c}
const scuro=(c,t)=>mix(c,'#30102c',t),chiaro=(c,t)=>mix(c,'#fff0cf',t);

// ---------------------------------------------------------------- mattoncini
/** Una forma piena a due toni. dx, dy: da che parte viene la luce; `luce`: un filo chiaro sul bordo illuminato. */
function forma(g,p,c,ombra=.26,dx=11,dy=-8,luce=0){
 g.fillStyle=c;g.fill(p);if(!ombra&&!luce)return;
 g.save();g.clip(p);
 const fuori=(x,y,col)=>{const q=new Path2D();q.rect(-900,-900,1800,1800);q.addPath(p,{a:1,b:0,c:0,d:1,e:x,f:y});g.fillStyle=col;g.fill(q,'evenodd')};
 if(ombra)fuori(dx,dy,scuro(c,ombra));if(luce)fuori(-dx*.45,-dy*.45,chiaro(c,luce));
 g.restore();
}
function linea(g,d,c,sp){g.strokeStyle=c;g.lineWidth=sp;g.lineCap=g.lineJoin='round';g.stroke(typeof d==='string'?P(d):d)}
/** Un tubo a due toni: braccia, colli, code. */
function tubo(g,d,c,sp,ombra=.26,dx=.17,dy=-.14){const p=typeof d==='string'?P(d):d;linea(g,p,ombra?scuro(c,ombra):c,sp);if(!ombra)return;g.save();g.translate(sp*dx,sp*dy);linea(g,p,c,sp*.66);g.restore()}

// ---------------------------------------------------------------- facce: occhi, sopracciglia, bocca, mani
/** Un occhio. u: l'umore; i: 1 se il naso è alla sua destra, −1 se è alla sua sinistra; pelle: il colore della palpebra; lx, ly: dove guarda. */
function occhio(g,x,y,r,u,i,pelle,lx=.45,ly=.1){
 g.save();g.translate(x,y);
 // contenta: un archetto che ride; addormentata: lo stesso archetto a rovescio, sulla palpebra chiusa
 if(u==='contento'){linea(g,`M${-r*.98} ${r*.46}Q0 ${-r*1.3} ${r*.98} ${r*.46}`,NERO,r*.36);g.restore();return}
 if(u==='assonnato'){g.fillStyle=pelle;g.fill(ov(0,0,r));linea(g,`M${-r*.95} ${r*.05}Q0 ${r*.95} ${r*.95} ${r*.05}`,NERO,r*.26);g.restore();return}
 const R=u==='sorpreso'?r*1.18:r,p=ov(0,0,R*.94,R),pr=R*(u==='sorpreso'?.36:.52);
 g.fillStyle=BIANCO;g.fill(p);g.save();g.clip(p);
 const px=lx*(R-pr),py=(u==='imbronciato'?-.1:ly)*(R-pr)+(u==='orgoglioso'?R*.16:0);
 g.fillStyle=NERO;g.fill(ov(px,py,pr));g.fillStyle='#fff';g.fill(ov(px+pr*.34,py-pr*.38,pr*.3));
 const giu={orgoglioso:-.02,serio:-.42,imbronciato:-.16,sorpreso:-1.3}[u];
 g.save();g.rotate(u==='imbronciato'?.45*i:u==='orgoglioso'?-.08*i:0);g.fillStyle=pelle;g.fillRect(-R*2,-R*3,R*4,R*(3+giu));g.fillStyle=NERO;g.fillRect(-R*2,R*giu-R*.09,R*4,R*.18);g.restore();
 g.restore();g.restore();
}
function ciglio(g,x,y,w,u,i,c,sp){
 const [su,inc]={contento:[-6,-.12],orgoglioso:[-7,-.2],serio:[3,.04],imbronciato:[8,.42],sorpreso:[-13,-.12],assonnato:[3,-.3]}[u],arco=u==='serio'?0:u==='contento'?.5:.3;
 g.save();g.translate(x,y+su);g.rotate(inc*i);linea(g,`M${-w} ${w*.18}Q0 ${-w*arco} ${w} ${w*.18}`,c,sp);g.restore();
}
/** La bocca di chi non ha un becco. Contenta ride a bocca aperta; storta ha gli angoli in giù anche mentre parla; se dorme sbadiglia, tonda. */
function bocca(g,x,y,w,u,parla,c=NERO){
 g.save();g.translate(x,y);g.scale(w,w);
 const piena=(p,lx,ly,la,lb)=>{g.fillStyle='#5a1a22';g.fill(p);g.save();g.clip(p);g.fillStyle='#ee7f79';g.fill(ov(lx,ly,la,lb));g.restore();linea(g,p,c,.14)},h=parla?1.15:.72;
 if(u==='contento'){piena(P(`M-1.08 -.3Q0 .2 1.08 -.36C1.02 ${h*.6} .5 ${h} 0 ${h}C-.5 ${h} -1.02 ${h*.62} -1.08 -.3Z`),.05,h*1.02,.62,h*.42);linea(g,'M-1.24 -.2Q-1.12 -.4 -.96 -.42M1.22 -.3Q1.12 -.46 .98 -.48',c,.15)}
 else if(u==='orgoglioso'){if(parla)piena(P('M-.78 .06Q.2 .26 .98 -.4C1.04 .3 .66 .8 .12 .8C-.34 .8 -.7 .5 -.78 .06Z'),.2,.86,.5,.34);else linea(g,'M-.8 .1Q.2 .44 .96 -.32M.84 -.42Q.98 -.36 1.06 -.24',c,.2)}
 else if(u==='serio'){if(parla)piena(P('M-.62 .2C-.62 -.08 -.3 -.1 0 -.1C.34 -.1 .64 -.08 .64 .2C.64 .5 .34 .58 0 .58C-.34 .58 -.62 .5 -.62 .2Z'),0,.66,.4,.24);else linea(g,'M-.78 .08L.78 .04',c,.2)}
 else if(u==='imbronciato'){if(parla)piena(P('M-.92 .62Q0 -.98 .94 .54C.84 .84 .5 .62 0 .6C-.5 .62 -.84 .9 -.92 .62Z'),0,.72,.42,.24);else linea(g,'M-.86 .46Q0 -.52 .86 .38M-.98 .34L-.78 .54M.98 .26L.78 .46',c,.2)}
 else if(u==='sorpreso')piena(parla?ov(0,.34,.58,.74):ov(0,.2,.42,.52),0,parla?1:.7,.4,.3);
 else piena(parla?ov(.06,.4,.46,.72):ov(.1,.15,.3,.2),.06,parla?1.06:.5,.34,.34);
 g.restore();
}
/** Una mano da cartone: aperta con le dita tonde, oppure chiusa (`pugno`). */
function mano(g,x,y,rot,c,s=1,pugno=false){
 g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
 if(!pugno)for(const [a,l] of [[-.75,17],[-.25,21],[.25,21],[.72,17]])linea(g,`M${sin(a)*6} ${-cos(a)*6}L${sin(a)*l} ${-cos(a)*l}`,scuro(c,.12),9.5);
 linea(g,pugno?'M-9 -3L-13 -9':'M-8 0L-18 -5',scuro(c,.12),9);forma(g,ov(0,0,13,12.5),c,.2,4,-3);
 if(pugno)for(const k of [-4,2,8])linea(g,`M${k} -10L${k} -3`,scuro(c,.3),1.6);
 g.restore();
}
const guancia=(g,x,y,a,b,c='rgba(232,88,74,.34)')=>{g.fillStyle=c;g.fill(ov(x,y,a,b))};
/** Come sta la testa in ogni umore: quanto scende e quanto si piega (in su è superba, in giù è triste o dorme). */
const POSA={contento:[0,-.05],orgoglioso:[-9,-.17],serio:[0,0],imbronciato:[11,.11],sorpreso:[-9,-.06],assonnato:[15,.2]};
function testa(g,u,x,y,fn,k=1){const [giu,rot]=POSA[u];g.save();g.translate(x,y+giu);g.rotate(rot*k);g.translate(-x,-y);fn();g.restore()}
function tazzina(g,x,y,s=1,rot=0,piattino=false,liquido=true){
 g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);
 if(piattino){forma(g,ov(0,13,25,6),'#f7ecd9',.2,5,-3)}
 linea(g,'M13 -4C24 -8 25 7 11 6','#e2d2b8',4.6);forma(g,P('M-15 -9L15 -9C15 4 11 13 0 13C-11 13 -15 4 -15 -9Z'),'#fff6e6',.18,6,-2);
 g.fillStyle='#e8d9c0';g.fill(ov(0,-9,15,4.2));if(liquido){g.fillStyle='#5b2e17';g.fill(ov(0,-8.4,12.4,3));g.fillStyle='#b9793f';g.fill(ov(2,-8.6,8,1.6))}
 g.restore();
}

// ---------------------------------------------------------------- Claude, il riccio
const RICCIO={pelle:'#f8dfbd',aculei:'#D97757'};
function aculei(g,n,r,l,col,piega,salto){
 // un ventaglio di punte dalla fronte alla schiena; la piega le butta all'indietro, il salto sfalsa la fila di dietro
 const da=-3.95,a=-.62,p=new Path2D(),pt=(t,d,s=0)=>[-14+cos(t)*d*1.02-(t<-3?(-3-t)*10:0),-6+sin(t)*d+(t<-3?(-3-t)*26:0)+s];
 let [x,y]=pt(da,r*.8);p.moveTo(30,60);p.lineTo(-40,130);p.lineTo(x+16,118);p.lineTo(x,y);
 for(let i=0;i<n;i++){const t0=da+(a-da)*(i+salto)/n,t1=da+(a-da)*(i+1+salto)/n,m=(t0+t1)/2-piega,lung=l*(.86+.28*((i*7)%5)/4),[ax,ay]=pt(t0,r),[bx,by]=pt(m,r+lung),[cx,cy]=pt(t1,r);
  p.lineTo(ax,ay);p.quadraticCurveTo((ax+bx)/2-3,(ay+by)/2-3,bx,by);p.quadraticCurveTo((bx+cx)/2-4,(by+cy)/2+1,cx,cy)}
 p.closePath();forma(g,p,col,.22,12,-10);
}
function matita(g,x,y,r,s=1){g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);forma(g,P('M-5 34L-5 -30L5 -30L5 34L0 46Z'),'#f3b73a',.2,3,0);g.fillStyle='#f3dfb8';g.fill(P('M-5 34L5 34L0 46Z'));g.fillStyle=NERO;g.fill(P('M-1.7 42L1.7 42L0 46Z'));g.fillStyle='#e98a86';g.fill(P('M-5 -30L-5 -36Q0 -41 5 -36L5 -30Z'));g.fillStyle='#d9cfbf';g.fillRect(-5,-31,10,4);g.restore()}
function claude(g,u,parla){
 const su=u==='sorpreso',giu=u==='assonnato'||u==='imbronciato',l=su?35:giu?22:31,piega=su?.02:giu?.3:.14,maglia='#4c7a6a';
 testa(g,u,0,60,()=>{
  aculei(g,15,90,l,scuro('#D97757',.34),piega,-.5);
  if(!parla)matita(g,-54,-88,-.5);          // infilata fra gli aculei; quando parla ce l'ha in mano
  aculei(g,13,80,l*.96,'#D97757',piega,0);
  for(let i=0;i<17;i++){const t=-3.55+i*.17,d=48+(i*37%24),x=-16+cos(t)*d,y=-8+sin(t)*d;linea(g,`M${x} ${y}L${x+cos(t-piega)*13} ${y+sin(t-piega)*13}`,i%3?scuro('#D97757',.2):chiaro('#D97757',.35),4.6)}
 },.7);
 // un maglione a collo alto, con le coste
 forma(g,P('M-84 240L-84 160C-92 112 -56 74 4 74C62 74 90 106 94 160L94 240Z'),maglia,.3);
 const collo=P('M-56 72C-60 52 -32 42 8 42C48 42 74 52 72 72C70 92 46 102 8 102C-30 102 -54 90 -56 72Z');forma(g,collo,chiaro(maglia,.14),.26);
 g.save();g.clip(collo);for(let i=-3;i<=4;i++)linea(g,`M${i*17+2} 50Q${i*18.5+2} 78 ${i*18+3} 106`,scuro(maglia,.12),3.4);g.restore();
 testa(g,u,0,60,()=>{
  forma(g,ov(-30,-50,17,18,-.4),'#e9a27e',.25,5,-4);g.fillStyle='#c4665a';g.fill(ov(-28,-49,9,10,-.4));
  // il muso
  const muso=P('M-40 -26C-28 -66 42 -78 70 -48C82 -34 86 -14 104 -4C122 4 122 24 104 30C86 38 72 58 32 64C-14 68 -52 44 -50 8C-49 -8 -46 -14 -40 -26Z');forma(g,muso,RICCIO.pelle,.17,10,-8);
  guancia(g,u==='contento'?8:14,u==='contento'?20:28,u==='contento'?20:17,u==='contento'?13:11,u==='contento'?'rgba(232,88,74,.46)':undefined);
  const e=RICCIO.pelle;occhio(g,20,-12,17,u,1,e,.4,.1);occhio(g,64,-15,14.5,u,-1,e,.35,.1);
  // gli occhiali: se dorme scivolano
  const s=u==='assonnato'?13:u==='imbronciato'?6:0;g.save();g.translate(s*.6,s);g.rotate(s*.006);
  for(const [x,y,a,b] of [[20,-12,24,24],[65,-15,20,22]]){g.fillStyle='rgba(255,255,255,.14)';g.fill(ov(x,y,a,b));linea(g,ov(x,y,a,b),'#5a2c1c',4.6);linea(g,`M${x-a*.45} ${y-b*.55}Q${x-a*.62} ${y-b*.3} ${x-a*.66} ${y}`,'rgba(255,255,255,.75)',3)}
  linea(g,'M44 -15Q46 -20 46 -17M-4 -14L-34 -24','#5a2c1c',4.6);g.restore();
  g.save();g.clip(muso);ciglio(g,16,-43,13,u,1,'#8a3f28',6);ciglio(g,59,-45,9,u,-1,'#8a3f28',6);g.restore();
  forma(g,ov(110,8,12,10.5,.2),'#3a1d18',0);g.fillStyle='rgba(255,255,255,.8)';g.fill(ov(113,4,3.4,2.4));
  bocca(g,u==='contento'?62:68,u==='contento'?34:35,u==='contento'?22:19,u,parla);
 });
 // le zampe: la matita alzata di chi precisa, o la tazza tenuta con due mani
 if(parla){const [x,y,r]={imbronciato:[116,96,.5],assonnato:[104,116,1.1]}[u]||[104,68,.3];tubo(g,`M58 152C84 150 ${x-2} ${y+48} ${x+1} ${y+22}`,maglia,25);matita(g,x-2,y-8,r+.04,.95);mano(g,x,y,r,RICCIO.pelle,1.05,true)}
 else{tubo(g,'M66 146C70 136 60 128 46 126',maglia,24);tazzina(g,14,122,1.25,0,false);mano(g,38,122,-1.3,RICCIO.pelle,.95,true)}
 tubo(g,'M-52 148C-46 138 -36 132 -24 130',maglia,24);mano(g,parla?-14:-10,127,1.25,RICCIO.pelle,.95,true);
}

// ---------------------------------------------------------------- GPT, la rana dalla bocca larga
const RANA='M-124 0C-126 -42 -78 -60 0 -62C82 -62 130 -44 128 -4C126 40 76 66 2 66C-72 66 -122 42 -124 0Z';
function gpt(g,u,parla,dietro){
 const c='#10A37F',pancia='#a9e3c6',gonfia=u==='orgoglioso',riga=scuro(c,.62);
 forma(g,P('M-97 240L-96 152C-104 96 -62 58 2 58C66 58 104 96 100 152L101 240Z'),'#f2e3c6',.2);
 for(const x of [-70,-42,42,72])linea(g,`M${x*1.06} 240L${x*1.06} 152Q${x} 108 ${x*.72} 66`,'#e3cfa8',3);
 linea(g,'M-54 240L-54 152C-56 118 -48 90 -36 66M58 240L58 152C62 118 54 90 42 66','#b4473a',12);
 testa(g,u,0,64,()=>{
  // gli occhi stanno in cima, su due gobbe
  const su=u==='sorpreso'?-10:u==='assonnato'?9:0,ride=u==='contento';
  forma(g,ov(-46,-62+su,37),c,.24,8,-8);forma(g,ov(52,-66+su,35),c,.24,8,-8);
  // sbadigliando, e quando resta a bocca aperta, il mento scende
  const mento=parla&&{sorpreso:22,assonnato:22}[u];if(mento)forma(g,ov(4,30+mento,62,44),pancia,.16,9,-9);
  forma(g,P(RANA),c,.24,12,-10);
  for(const [x,y,a,b] of [[-74,-40,9,6],[-94,-32,5,4],[-60,-28,5,4],[90,-42,6,4]]){g.fillStyle=scuro(c,.2);g.fill(ov(x,y,a,b))}
  occhio(g,-42,-64+su,25,u,1,mix(c,'#ffffff',.12),.4,.05);occhio(g,54,-68+su,23.5,u,-1,mix(c,'#ffffff',.12),.25,.05);
  linea(g,'M8 -34l1 1M26 -35l1 1',scuro(c,.45),5.5);
  if(u!=='imbronciato'){const [a,b,k]=ride?[17,11,.8]:[13,8,.5];guancia(g,-94,-20,a,b,`rgba(255,160,138,${k})`);guancia(g,101,-24,a-2,b,`rgba(255,160,138,${k})`)}
  // la bocca va da un'orecchia all'altra, se le avesse: contenta è uno spicchio, storta è un ponte con gli angoli in giù
  const [y0,k]={contento:[-15,44],orgoglioso:[2,12],serio:[4,0],imbronciato:[32,-52],sorpreso:[2,4],assonnato:[12,-12]}[u],labbro=`M-104 ${y0}Q2 ${y0+k} 108 ${y0-4}`;
  g.save();g.clip(P(RANA));forma(g,P(labbro+`Q116 ${y0+34} 78 90L-80 90Q-116 ${y0+34} -104 ${y0}Z`),pancia,.15,9,-9);g.restore();
  if(gonfia){forma(g,ov(6,50,60,38),pancia,.18,10,-8);g.fillStyle='rgba(255,255,255,.5)';g.fill(ov(30,34,12,6,-.4))}
  const piena=(p,x,y,a,b)=>{g.fillStyle='#5a1a22';g.fill(p);g.save();g.clip(p);g.fillStyle='#ee7f79';g.fill(ov(x,y,a,b));g.fillStyle='#f7a49b';g.fill(ov(x+a*.13,y-b*.3,a*.48,b*.38));g.restore();linea(g,p,riga,4.5)};
  // uno spicchio che scende di h sotto il labbro
  const spicchio=h=>P(`M-98 ${y0}Q2 ${y0+k} 102 ${y0-4}C96 ${y0+h*.72} 48 ${y0+h} 2 ${y0+h}C-44 ${y0+h} -90 ${y0+h*.72} -98 ${y0}Z`);
  if(ride){piena(spicchio(parla?82:60),12,parla?66:47,56,parla?24:18);linea(g,'M-112 -20Q-108 -10 -99 -10M116 -26Q112 -14 104 -13',riga,5.5)}
  else if(u==='orgoglioso'&&parla){forma(g,P('M-104 6C-96 62 100 62 108 2Z'),pancia,.16);piena(spicchio(48),12,50,58,20)}
  else if(u==='serio'&&parla){linea(g,labbro,riga,5.5);piena(P('M-62 14C-62 2 -40 3 2 2C46 1 68 0 68 12C68 34 40 40 2 40C-36 40 -62 36 -62 14Z'),4,46,40,16)}
  else if(u==='imbronciato'&&parla)piena(P('M-90 44Q2 -52 98 38C90 58 54 38 2 36C-50 38 -80 60 -90 44Z'),4,45,46,17);
  else if(u==='sorpreso'){linea(g,`M-100 ${y0}Q-60 5 -30 8M38 8Q74 5 104 ${y0-4}`,riga,5);piena(parla?ov(4,28,40,37):ov(4,16,26,20),6,parla?56:32,28,15)}
  else if(u==='assonnato'){linea(g,parla?'M-102 14Q-62 0 -28 6M36 5Q72 -4 106 10':labbro,riga,5);if(parla)piena(ov(4,32,31,37),5,60,24,15)}
  else linea(g,labbro+(u==='imbronciato'?'M-110 30l7 -12M114 25l-7 -12':gonfia?'M100 -14Q110 -8 114 4':''),riga,u==='serio'?6:5.5);
 });
 // il farfallino
 g.save();g.translate(4,gonfia?92:parla&&u==='assonnato'?106:80);forma(g,P('M0 0C-14 -16 -32 -18 -34 -12C-36 0 -36 6 -33 14C-28 18 -12 12 0 2C12 12 28 18 33 14C36 6 36 0 34 -12C32 -18 14 -16 0 0Z'),'#e0563b',.24,5,-4);forma(g,ov(0,0,8,8.5),'#c23f2c',.2,3,-3);g.restore();
 // le braccia lunghe: quando parla volano (ma non se sbadiglia), quando è superba tira le bretelle
 const m=mix(c,'#ffffff',.06),dita=(x,y,r)=>{g.save();g.translate(x,y);g.rotate(r);for(const a of [-.95,-.32,.32,.95]){linea(g,`M0 0L${sin(a)*21} ${-cos(a)*21}`,m,6.5);g.fillStyle=m;g.fill(ov(sin(a)*24,-cos(a)*24,6))}forma(g,ov(0,0,10,9),m,.2,3,-3);g.restore()};
 if(parla&&u!=='assonnato'){const giu=u==='imbronciato'?22:0;tubo(g,`M82 144C108 138 126 ${116+giu*.6} 120 ${84+giu}`,m,17);dita(119,70+giu,.18);tubo(g,'M-78 144C-102 140 -114 124 -114 108',m,17);dita(-115,94,-.36)}
 else if(dietro){}
 else if(gonfia){tubo(g,'M88 146C104 128 86 112 62 112',m,17);mano(g,56,110,-1.4,m,.9,true);tubo(g,'M-84 146C-100 128 -80 112 -58 112',m,17);mano(g,-52,110,1.4,m,.9,true)}
 else{tubo(g,'M88 148C98 134 78 128 52 130',m,17);dita(38,131,-1.2);tubo(g,'M-84 150C-92 138 -72 132 -48 134',m,17);dita(-34,134,1.2)}
}

// ---------------------------------------------------------------- Gemini, l'elefante
/** Un tubo che si assottiglia lungo una curva di Bézier: la proboscide. */
function proboscide(g,a,b,c,d,r0,r1,col){
 const n=16,pt=t=>[0,1].map(k=>(1-t)**3*a[k]+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*d[k]),su=[],giu=[],pieghe=[];
 for(let i=0;i<=n;i++){const t=i/n,[x,y]=pt(t),[x2,y2]=pt(min(1,t+.01)),[x1,y1]=pt(max(0,t-.01)),l=Math.hypot(x2-x1,y2-y1)||1,nx=-(y2-y1)/l,ny=(x2-x1)/l,r=r0+(r1-r0)*t**.8;su.push([x+nx*r,y+ny*r]);giu.unshift([x-nx*r,y-ny*r]);if(i>3&&i<n&&i%2===0)pieghe.push([x+nx*r*.92,y+ny*r*.92,x-nx*r*.1,y-ny*r*.1])}
 const p=new Path2D();[...su,...giu].forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();forma(g,ov(d[0],d[1],r1),col,.22,5,-4);forma(g,p,col,.22,7,-6);
 for(const [x,y,x2,y2] of pieghe)linea(g,`M${x} ${y}L${x2} ${y2}`,scuro(col,.28),2.6);
}
function gemini(g,u,parla,dietro){
 const c='#4C8DF6',dentro='#a9c7fb',ga={contento:-.12,orgoglioso:-.14,serio:.06,imbronciato:.3,sorpreso:-.26,assonnato:.16}[u],riga=scuro(c,.62);
 // la maglia a righe da marinaio
 forma(g,P('M-46 -10L54 -10L62 74L-54 74Z'),scuro(c,.12),.2);const maglia=P('M-107 240L-106 160C-112 92 -62 48 6 48C74 48 112 92 110 160L111 240Z');forma(g,maglia,'#f6ead2',.18);
 g.save();g.clip(maglia);for(const y of [74,98,122,146,170,194])linea(g,`M-130 ${y+10}Q0 ${y-14} 130 ${y+10}`,'#27407e',9);g.fillStyle='rgba(48,16,44,.16)';g.fill(P('M-120 40L-60 60Q-86 110 -80 240L-120 240Z'));g.restore();
 // il fazzoletto sta sotto la testa: la proboscide ci passa sempre sopra
 g.save();g.translate(8,58);forma(g,P('M-46 -8C-20 10 26 10 50 -10C54 0 50 12 40 16C16 26 -16 26 -38 16C-48 10 -50 0 -46 -8Z'),'#d9503c',.24,6,-5);forma(g,P('M2 14C-14 22 -20 38 -16 48C-6 44 2 34 6 22C12 34 20 42 32 44C32 32 22 20 10 14Z'),'#d9503c',.24,4,-3);forma(g,ov(6,16,8,7),'#b93c2c',0);g.restore();
 testa(g,u,4,50,()=>{
  const orecchio=(x,y,s,r,d,e)=>{g.save();g.translate(x,y);g.rotate(r*s);forma(g,P(d),c,.24,9*s,-7);g.fillStyle=mix(c,dentro,.62);g.fill(P(e));g.restore()};
  orecchio(66,-54,-1,ga*.8,'M0 -20C18 -48 58 -44 66 -10C72 22 58 52 34 52C14 50 4 30 0 16Z','M12 -12C26 -30 48 -26 53 -4C57 18 48 37 33 37C21 35 14 19 11 6Z');
  orecchio(-46,-50,1,ga*.8,'M0 -24C-22 -58 -76 -54 -86 -10C-92 32 -70 64 -40 62C-16 60 -4 38 0 18Z','M-13 -14C-30 -40 -62 -34 -70 -4C-74 24 -60 45 -40 45C-24 43 -15 24 -11 8Z');
  // il mento scende quando apre la bocca
  const giu={contento:14,orgoglioso:4,serio:4,imbronciato:4,sorpreso:18,assonnato:20}[u]*(parla?1:u==='contento'?.45:0);if(giu)forma(g,ov(-10,18+giu,44,28),c,.22,10,-8);
  forma(g,P('M-62 -34C-66 -88 -22 -116 24 -112C70 -106 92 -70 84 -34C82 2 62 38 14 40C-40 42 -60 6 -62 -34Z'),c,.22,12,-10);
  linea(g,'M4 -108Q-4 -122 -14 -124M14 -112Q14 -126 8 -133M24 -110Q30 -121 28 -126',scuro(c,.5),4.6);
  const e=mix(c,'#ffffff',.14);occhio(g,-14,-50,17,u,1,e,.45,.1);occhio(g,48,-54,15.5,u,-1,e,.2,.1);
  ciglio(g,-16,-82,14,u,1,scuro(c,.6),7);ciglio(g,50,-85,12,u,-1,scuro(c,.6),7);
  guancia(g,-42,-20,u==='contento'?15:13,u==='contento'?11:8,`rgba(255,150,170,${u==='contento'?.72:.42})`);
  // la bocca sta tutta dal lato libero, la proboscide parte più in là
  bocca(g,-15,11,u==='contento'?30:27,u,parla,riga);
  // la proboscide dice l'umore: su se è contenta o superba, giù se è storta o dorme
  const [q,r,s,giro]={contento:[[38,36],[80,74],[108,20],-.15],orgoglioso:[[36,30],[96,62],[110,-26],-.35],serio:[[36,44],[68,84],[106,56],0],imbronciato:[[40,34],[42,72],[74,106],.5],sorpreso:[[50,28],[106,30],[116,-52],-.5],assonnato:[[40,34],[34,78],[46,116],.5]}[u];
  proboscide(g,[40,-26],q,r,s,23,11.5,c);
  if(u!=='imbronciato'&&u!=='assonnato'){tazzina(g,s[0]+13,s[1]-15,.82,giro);if(u==='sorpreso'){g.fillStyle='#7a4021';for(const [x,y,a] of [[0,-24,4],[12,-32,5],[24,-22,3.4],[-10,-34,3]])g.fill(ov(s[0]+13+x,s[1]-12+y,a*.8,a))}}
 },.75);      // la testa si piega meno delle altre: ha le orecchie larghe
 // le zampe tonde: ne alza una quando parla, ma non se sbadiglia
 const pelle=mix(c,'#ffffff',.05),zampa=(x,y,r)=>{g.save();g.translate(x,y);g.rotate(r);forma(g,ov(0,0,18,20),pelle,.22,5,-4);for(const [k,h] of [[-10,-14],[0,-17],[10,-14]])g.fillStyle='#eaf1ff',g.fill(ov(k,h,4.2,3.4));g.restore()};
 if(parla&&u!=='assonnato'){tubo(g,'M88 148C114 138 124 116 118 96','#f6ead2',30,.16);linea(g,'M106 127L134 118','#27407e',7);zampa(116,76,.1)}else if(!dietro){tubo(g,'M88 150C92 138 78 132 58 132','#f6ead2',28,.16);zampa(36,132,-1.35)}
 if(!dietro){tubo(g,'M-84 152C-86 140 -70 134 -48 134','#f6ead2',28,.16);zampa(-26,134,1.35)}
}

// ---------------------------------------------------------------- Grok, il fenicottero
function grok(g,u,parla){
 const c='#F472B6',giacca='#6d5788',bordo='#927aad',rosa=scuro(c,.55);
 // l'umore è tutto nel collo: dritto se è superba, corto se è storta, piegato in due se dorme
 const [hx,hy,rot,c1,c2]={contento:[16,-66,-.14,[-78,36],[46,24]],orgoglioso:[6,-72,-.25,[-56,34],[14,-4]],serio:[12,-68,.02,[-74,36],[38,20]],imbronciato:[4,-26,.2,[-84,62],[8,48]],sorpreso:[6,-74,-.1,[-34,34],[6,-14]],assonnato:[34,-4,.6,[-94,10],[4,-64]]}[u];
 // il chiodo: prima il dietro, poi il collo che ci entra, poi il davanti chiuso dalla cerniera e il bavero alzato
 forma(g,P('M-50 74C-46 60 22 60 30 74L22 120L-44 120Z'),scuro(giacca,.5),0);
 tubo(g,P(`M-13 138C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${hx-8} ${hy+10}`),c,37,.26);
 forma(g,P('M-95 240L-94 160C-102 112 -80 80 -50 74C-46 92 -34 108 -11 118L-11 240Z'),giacca,.3);forma(g,P('M87 240L86 160C82 108 58 80 30 74C26 92 12 108 -11 118L-11 240Z'),giacca,.3);
 forma(g,P('M-50 74C-62 70 -70 74 -76 84L-58 108L-46 104L-44 118L-11 122C-34 108 -46 92 -50 74Z'),bordo,.26,4,-3);forma(g,P('M30 74C44 70 54 76 60 86L42 110L30 105L26 119L-11 122C12 108 26 92 30 74Z'),bordo,.26,4,-3);
 linea(g,'M-11 122L-11 240','#e3c065',4.5);for(const [x,y] of [[-64,84],[-55,97],[48,86],[39,99]]){g.fillStyle='#f3e3b4';g.fill(ov(x,y,3))}
 g.save();g.translate(hx,hy);g.rotate(rot);g.scale(1.2,1.2);
 // il ciuffo ribelle, che si rizza quando si stupisce
 const ritto=u==='sorpreso'?1.35:u==='assonnato'||u==='imbronciato'?.8:1;
 for(const [a,l] of [[-2.95,20],[-2.6,27],[-2.25,24]]){const x=cos(a)*33,y=sin(a)*29,m=l*ritto,b=a+(u==='sorpreso'?.25:-.12);forma(g,P(`M${x+7} ${y+8}Q${x+cos(b)*m*.7-5} ${y+sin(b)*m*.6-5} ${x+cos(b)*m} ${y+sin(b)*m}Q${x+cos(b)*m*.5+3} ${y+sin(b)*m*.3+9} ${x+1} ${y+13}Z`),scuro(c,.1),.2,3,-3)}
 // il becco, che si apre quando parla; contenta lo tiene socchiuso e all'insù
 const apre=parla?{contento:.56,orgoglioso:.34,serio:.24,imbronciato:.36,sorpreso:.58,assonnato:.66}[u]:{contento:.27,sorpreso:.36}[u]||0,su=u==='contento'?-.1:u==='imbronciato'?.12:0;
 g.save();g.translate(20,6);g.rotate(su);g.translate(-20,-6);
 if(apre){g.fillStyle='#5a1a22';g.fill(P(`M20 10L70 24L${30+46*cos(apre+.5)} ${14+46*sin(apre+.5)}L18 26Z`));g.fillStyle='#ee7f79';g.fill(ov(44,24+apre*7,14,5,apre*.6+.25))}
 g.save();g.translate(28,14);g.rotate(apre);forma(g,P('M-10 0C14 5 36 14 48 32C41 39 26 30 14 24C4 20 -8 17 -12 12Z'),'#e8a98a',.2,3,-2);g.fillStyle=NERO;g.fill(P('M35 18C42 23 47 28 48 32C42 37 32 32 25 28C29 25 32 22 35 18Z'));g.restore();
 forma(g,P('M22 -10C48 -16 76 -1 86 26C90 40 84 48 76 44C71 34 60 26 46 22C36 19 26 18 20 18Z'),'#f9d3b4',.18,4,-4);g.fillStyle=NERO;g.fill(P('M67 7C77 13 84 21 86 28C90 40 84 48 76 44C72 36 67 31 59 26C63 20 66 14 67 7Z'));
 linea(g,'M42 -4l5 3',scuro('#f9d3b4',.5),3.4);g.restore();
 forma(g,ov(0,0,40,36),c,.22,10,-8);
 // l'angolo del becco sale nella guancia se ride, scende se è storta
 linea(g,{contento:'M27 17Q17 20 13 9',orgoglioso:'M28 16Q20 17 16 11',serio:'M28 16L17 16',imbronciato:'M27 16Q18 16 13 25',sorpreso:'M27 16L20 17',assonnato:'M27 16L18 19'}[u],rosa,4);
 guancia(g,u==='contento'?0:3,u==='contento'?15:21,u==='contento'?12:10,u==='contento'?8:6,`rgba(206,44,104,${u==='contento'?.55:.36})`);
 const e=mix(c,'#ffffff',.22);if(u==='contento'){occhio(g,27,-8,9,u,-1,e);occhio(g,-3,-5,13,u,1,e)}else{occhio(g,28,-10,12,u,-1,e,.3,.1);occhio(g,0,-6,16,u,1,e,.45,.1)}
 // gli occhiali da sole, appoggiati in cima alla testa; se dorme sono al loro posto, così nessuno se ne accorge
 const lente=(x,y,a,b)=>{g.fillStyle='#231a2b';g.fill(P(`M${x-a} ${y-b*.7}Q${x} ${y-b*1.25} ${x+a} ${y-b*.7}Q${x+a*.95} ${y+b*.9} ${x} ${y+b}Q${x-a*.95} ${y+b*.9} ${x-a} ${y-b*.7}Z`));linea(g,`M${x-a*.55} ${y-b*.15}L${x-a*.05} ${y-b*.55}`,'rgba(255,255,255,.7)',3)};
 g.save();
 if(u==='assonnato'){g.translate(5,23);g.rotate(.04);linea(g,'M-20 -33L-42 -28',NERO,4.6);lente(-5,-32,18,13);lente(29,-35,14,12);linea(g,'M10 -37Q14 -40 18 -38',NERO,4.6)}
 else{linea(g,'M-24 -33Q-36 -26 -39 -12',NERO,4.4);lente(-9,-33,16,10);lente(19,-32,11.5,9);linea(g,'M5 -37Q8 -39 10 -37',NERO,4.6)}
 g.restore();
 if(u!=='assonnato'&&u!=='contento')ciglio(g,-2,-23,12,u==='sorpreso'?'serio':u,1,rosa,4.6);
 g.restore();
 // le ali fanno da mani: una tiene l'aperitivo, l'altra gesticola
 const ala=(x,y,r,s=1)=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);for(const [a,l] of [[-.62,32],[-.18,41],[.26,38]])forma(g,P(`M-9 5C${sin(a)*l*.5-12} ${-cos(a)*l*.5} ${sin(a)*l-8} ${-cos(a)*l*.8} ${sin(a)*l} ${-cos(a)*l}C${sin(a)*l+8} ${-cos(a)*l*.75} ${sin(a)*l*.5+10} ${-cos(a)*l*.4} 9 5Z`),c,.2,4,-2);linea(g,'M10 2Q19 -4 20 -13',c,9);g.restore()};
 g.save();g.translate(-46,122);g.fillStyle='rgba(225,240,245,.5)';g.fill(P('M-15 -30L15 -30L12 26L-12 26Z'));g.fillStyle='#f08a2b';g.fill(P('M-13.5 -12L13.5 -12L11.5 24L-11.5 24Z'));g.fillStyle='#ffc46b';g.fill(ov(-3,2,5,5,.4));g.fill(ov(5,11,4.5,4.5,.8));linea(g,'M4 -6L-6 -44L-15 -47','#f6ead2',3.6);forma(g,ov(15,-30,10,10),'#ffb52e',0);linea(g,'M15 -37L15 -23M9 -34L21 -26M21 -34L9 -26','#fff0cf',1.8);linea(g,'M-15 -30L-12 26L12 26L15 -30','rgba(255,255,255,.75)',2.4);g.restore();
 tubo(g,'M-86 156C-96 142 -86 134 -68 132',giacca,27,.32);ala(-57,135,1.25,.86);
 if(parla&&u!=='assonnato'){tubo(g,'M64 150C94 140 110 118 110 94',giacca,29,.32);linea(g,'M97 96L123 92',bordo,8);ala(111,84,.2)}else{tubo(g,'M70 154C82 140 68 132 50 132',giacca,27,.32);ala(40,134,-1.35,.95)}
}

// ---------------------------------------------------------------- la Scimmia, dietro al bancone
function scimmia(g,u,parla){
 const c='#8b5a35',viso='#f0c998',muso='#f9dfb8',mani='#c98f63',grembiule='#9c3530',camicia='#f9f0dd';
 // la coda, che regge una tazzina
 tubo(g,'M-56 156C-112 156 -144 122 -128 76C-120 54 -96 56 -97 74C-98 86 -112 87 -116 77',c,15);tazzina(g,-114,52,.86,-.1);
 forma(g,P('M-87 240L-86 160C-94 96 -56 50 4 50C64 50 100 96 92 160L93 240Z'),camicia,.18);
 forma(g,P('M-48 240L-46 152C-50 112 -44 84 -36 74L44 74C52 84 58 114 54 152L56 240Z'),grembiule,.24);linea(g,'M-36 78C-34 66 -32 60 -28 54M44 78C42 66 40 60 36 54',grembiule,9);
 testa(g,u,2,64,()=>{
  g.save();g.translate(0,14);          // la testa sta giù fra le spalle: le scimmie quasi non hanno collo
  for(const [x,y,r] of [[-77,-34,35],[85,-39,31]]){forma(g,ov(x,y,r),c,.24,6,-5);g.fillStyle='#d79a74';g.fill(ov(x+(x<0?4:-3),y+2,r*.6))}
  forma(g,P('M-62 -40C-64 -88 -28 -108 6 -108C44 -108 73 -86 71 -40C84 -26 90 -6 82 16C70 44 40 54 7 54C-27 54 -56 42 -70 18C-79 -4 -74 -26 -62 -40Z'),c,.24,11,-9);
  linea(g,'M-68 12l-11 7M-60 27l-9 9M80 10l11 5M73 25l9 8',c,8);          // le basette
  forma(g,P('M-46 -38C-48 -66 -14 -76 6 -58C25 -78 60 -72 58 -40C56 -14 36 -6 7 -6C-24 -6 -44 -14 -46 -38Z'),viso,.14,8,-7);
  const e=mix(viso,c,.3);occhio(g,-18,-38,15,u,1,e,.4,.1);occhio(g,32,-40,14,u,-1,e,.25,.1);
  ciglio(g,-20,-63,12,u,1,scuro(c,.5),6);ciglio(g,34,-65,11,u,-1,scuro(c,.5),6);
  // il muso sporge: più largo della faccia, con la sua ombra sotto
  const giu={contento:5,sorpreso:9,assonnato:9}[u]*(parla?1:.4)||0;g.fillStyle=scuro(c,.3);g.fill(ov(9,16+giu,61,33));forma(g,ov(9,10+giu*.6,60,33+giu*.6),muso,.17,9,-8);
  g.fillStyle=scuro(c,.5);g.fill(ov(2,-12,4.4,3,.4));g.fill(ov(17,-13,4.2,3,-.4));
  if(u==='contento'){guancia(g,-36,2,12,8,'rgba(232,88,74,.42)');guancia(g,54,0,10,8,'rgba(232,88,74,.42)')}
  bocca(g,10,10,u==='contento'?32:27,u,parla);
  // la bustina da barista, di sbieco fra le orecchie, e il ciuffo
  linea(g,'M-20 -104Q-30 -116 -42 -112M-14 -108Q-20 -122 -31 -124',c,7);
  g.save();g.translate(12,-96);g.rotate(.1);forma(g,P('M-44 8C-38 -32 36 -36 47 4C26 -5 -20 -4 -44 8Z'),'#fffaf0',.16,7,-5);linea(g,'M-44 7C-18 -5 26 -5 47 3','#c23f2c',6);g.restore();
  g.restore();
 });
 g.save();g.translate(5,86);forma(g,P('M0 0C-10 -11 -22 -13 -24 -8C-26 0 -26 4 -23 10C-19 13 -8 9 0 2C8 9 19 13 23 10C26 4 26 0 24 -8C22 -13 10 -11 0 0Z'),'#26222e',.2,4,-3);g.restore();
 // il canovaccio sulla spalla
 forma(g,P('M-78 86C-64 72 -48 70 -40 76L-46 126C-58 132 -70 130 -78 124Z'),'#dfe9e2',.18,5,-3);linea(g,'M-74 114L-46 118M-75 104L-45 108','#3f8f86',4);
 // il bicchiere che sta asciugando da stamattina, con lo straccio dentro
 g.save();g.translate(10,126);g.rotate(-.1);forma(g,P('M-12 -20C-18 -34 -4 -40 2 -32C10 -40 20 -32 13 -20Z'),'#dfe9e2',.18,3,-2);g.fillStyle='rgba(206,232,238,.62)';g.fill(P('M-17 -22L17 -22L13 24L-13 24Z'));linea(g,'M-17 -22L-13 24L13 24L17 -22Z','rgba(255,255,255,.9)',2.4);linea(g,'M-9 -15L-7 14','#ffffff',3.4);g.restore();
 // le maniche sono arrotolate: gli avambracci sono pelosi
 if(parla&&u!=='assonnato'){tubo(g,'M112 116C116 106 116 98 115 90',c,21,.2);tubo(g,'M80 150C100 144 108 132 111 121',camicia,28,.16);mano(g,114,73,.15,mani,1.15)}else{tubo(g,'M74 133C66 128 58 126 50 126',c,20,.2);tubo(g,'M82 156C88 148 86 140 80 136',camicia,27,.16);mano(g,36,125,-1.25,mani,1.05,true)}
 tubo(g,'M-60 134C-50 130 -42 130 -32 130',c,20,.2);tubo(g,'M-74 156C-76 146 -72 139 -66 136',camicia,27,.16);mano(g,-16,129,1.25,mani,1.05,true);
}

// ---------------------------------------------------------------- memoria
// Quello che non cambia da un quadro all'altro si disegna una volta sola, su un foglio a parte grande quanto i punti veri dello schermo: poi basta ricopiarlo.
const fogli=new Map();
function foglio(w,h){if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=w;c.height=h;return c}return typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):null}
/** Disegna con fn(g, aParte) il riquadro x, y, w, h. Se un foglio a parte non si può fare (disegno ruotato, enorme, o fuori dal browser) disegna direttamente. */
function ricorda(g,chiave,x,y,w,h,fn){
 const m=g.getTransform?.(),X=m&&Math.floor(m.a*x+m.e),Y=m&&Math.floor(m.d*y+m.f),L=m&&Math.ceil(m.a*w)+2,A=m&&Math.ceil(m.d*h)+2;
 if(!m||m.b||m.c||!(m.a>0&&m.d>0)||L*A>5e6)return fn(g,false);
 const k=[chiave,m.a.toFixed(4),m.d.toFixed(4),(m.e-X).toFixed(2),(m.f-Y).toFixed(2)].join();let c=fogli.get(k);
 if(!c){c=foglio(L,A);const q=c?.getContext('2d');if(!q)return fn(g,false);q.setTransform(m.a,0,0,m.d,m.e-X,m.f-Y);fn(q,true);if(fogli.size>=26)fogli.delete(fogli.keys().next().value)}else fogli.delete(k);
 fogli.set(k,c);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,X,Y);g.restore();
}

const CHI={claude,gpt,gemini,grok,scimmia};
/** Mezzo busto in uno spazio di 300×300 punti con l'origine al centro. verso: 1 guarda a destra, −1 a sinistra. (dietro: sta dietro al tavolo, le mani non si vedono; fondo: fin
 * dove scende il vestito.) */
export function personaggio(g,id,{umore='serio',parla=false,verso=1,dietro=false,fondo=150}={}){
 const u=POSA[umore]?umore:'serio',v=verso<0?-1:1,fn=CHI[id]||scimmia;
 ricorda(g,[id,u,!!parla,v,dietro,fondo].join(),-150,-150,300,150+fondo,q=>{q.save();q.beginPath();q.rect(-150,-150,300,150+fondo);q.clip();q.scale(v,1);fn(q,u,!!parla,dietro);q.restore()});
}

// ---------------------------------------------------------------- il bar
// La scena si disegna in uno spazio alto sempre 430 punti e largo quanto serve: 760 sul telefono, 750 nell'immagine, 1230 sul computer. Con `a` (0 stretto, 1 largo) i
// personaggi e i mobili si spostano, non si deformano.
const mezzo=(x,y,a)=>x+(y-x)*a;
function pianta(larghezza,altezza){
 const s=altezza/430,W=larghezza/s,a=max(0,min(1,(W-760)/460)),d=(W-mezzo(760,1220,a))/2,x=(p,q)=>d+mezzo(p,q,a);
 return {s,W,a,banco:252,tavolo:[x(380,500),378,mezzo(214,300,a),32],finestra:[x(14,44),24,mezzo(158,236,a),196],scaffale:[x(236,640),16,mezzo(288,330,a),236],macchina:[x(612,1010),252],
  posti:{scimmia:[x(380,805),172,.54],claude:[x(110,152),315,.66],gpt:[x(270,372),281,.6],gemini:[x(498,632),281,.6],grok:[x(654,858),315,.66]}};
}
/** Un generatore con seme: lo scaffale è sempre lo stesso. */
const caso=seme=>()=>{seme=seme+0x6d2b79f5|0;let t=Math.imul(seme^seme>>>15,1|seme);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const sfuma=(g,x0,y0,x1,y1,...c)=>{const f=g.createLinearGradient(x0,y0,x1,y1);c.forEach((k,i)=>f.addColorStop(i/(c.length-1),k));return f};
const alone=(g,x,y,r,c,forza)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c+forza+')');f.addColorStop(.45,c+forza*.42+')');f.addColorStop(1,c+'0)');g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2)};
const tondo=(x,y,w,h,r)=>{const p=new Path2D();p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();return p};

// ---------------------------------------------------------------- quello che cambia con la data: la luna, il quadretto, le feste
const GIORNO=864e5,pieno=d=>/^\d{4}-\d\d-\d\d$/.test(d||'');
/** A che punto è la luna quella sera: 0 nuova, .25 primo quarto, .5 piena. È quella vera. */
function fase(data){if(!pieno(data))return .13;const t=(Date.parse(data+'T18:00:00Z')-Date.UTC(2000,0,6,18,14))/GIORNO/29.530588853;return t-Math.floor(t)}
function pasqua(anno){
 const a=anno%19,b=anno/100|0,c=anno%100,h=(19*a+b-(b/4|0)-((b-((b+8)/25|0)+1)/3|0)+15)%30,l=(32+2*(b%4)+2*(c/4|0)-h-c%4)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;
 return Date.UTC(anno,(n/31|0)-1,n%31+1);
}
/** Che cosa c'è in giro in quel periodo dell'anno: {luci, calza, carnevale, banco: che cosa sta sul bancone, quadro: quale dei sette}. Senza data il bar è quello di sempre. */
function periodo(data){
 if(!pieno(data))return {banco:'banane',quadro:0};
 const q=Date.parse(data+'T00:00:00Z'),g=+data.slice(5,7)*100+ +data.slice(8),da=(q-pasqua(+data.slice(0,4)))/GIORNO,natale=g>=1208||g<=106;
 return {luci:natale,calza:g<=106,carnevale:da>=-52&&da<=-47,quadro:Math.floor(q/GIORNO)%7,
  banco:natale?'panettone':g>=305&&g<=308?'mimosa':da>=-7&&da<=1?'uovo':g>=701&&g<=831?'cocomero':g>=1024&&g<=1103?'zucca':'banane'};
}
function luna(g,x,y,r,f){
 if(f<.03||f>.97)return;                      // luna nuova: solo le stelle
 alone(g,x,y,r*2.1,'rgba(255,243,207,',.12+.2*(1-Math.abs(f-.5)*2));const k=cos(f*2*PI)*r,p=new Path2D();p.arc(0,0,r,-PI/2,PI/2);p.ellipse(0,0,Math.abs(k),r,0,PI/2,-PI/2,k>0);      // illuminata a destra finché cresce, poi a sinistra
 g.save();g.translate(x,y);g.rotate(-.35);g.scale(f<.5?1:-1,1);g.fillStyle='#2c4379';g.fill(ov(0,0,r));g.fillStyle='#fff3cf';g.fill(p);if(k<0){g.fillStyle='rgba(190,160,100,.22)';for(const [a,b,s] of [[.35,-.3,.2],[.5,.25,.14],[.1,.35,.12]])g.fill(ov(r*a,r*b,r*s))}g.restore();
}
/** Le lucine di Natale: due festoni sul bordo dello scaffale. */
function lucine(g,x,y,w,sera){
 const n=16,q=i=>[x-6+(w+12)*i/n,y+2+sin((i%4)/4*PI)*13];let d='M'+q(0);for(let i=1;i<=n*2;i++){const [a,b]=[x-6+(w+12)*i/n/2,y+2+sin((i/2%4)/4*PI)*13];d+=`L${a} ${b}`}linea(g,d,'#3b5a46',2);
 for(let i=1;i<n;i++){const [a,b]=q(i),col=['#ffcf5a','#f2705a','#7fd0a8','#8fb8ff'][i%4];if(sera){g.fillStyle=col+'38';g.fill(ov(a,b+5,9))}g.fillStyle=col;g.fill(ov(a,b+5,3.3,4.4))}
}
function calza(g,x,y){
 linea(g,`M${x-2} ${y-9}L${x+3} ${y}`,'#e9d9b8',2);forma(g,P(`M${x-11} ${y+4}L${x+11} ${y+4}L${x+10} ${y+30}Q${x+10} ${y+37} ${x+3} ${y+42}L${x-10} ${y+49}Q${x-22} ${y+50} ${x-23} ${y+41}Q${x-23} ${y+35} ${x-14} ${y+31}Q${x-10} ${y+29} ${x-10} ${y+24}Z`),'#c8402f',.28,4,-3);
 g.fillStyle='#f6ead2';for(const k of [15,24])g.fillRect(x-10,y+k,20,3.4);forma(g,tondo(x-13,y-2,26,9,4),'#fff6e6',.18,3,-2);forma(g,ov(x-3,y-6,5,6,-.3),'#f4c93f',.24,2,-2);forma(g,ov(x+6,y-5,4.4,5),'#2a211d',0);      // un mandarino e un pezzo di carbone
}
/** Stelle filanti e coriandoli, da giovedì a martedì grasso. */
function carnevale(g,W,k){
 const c=caso(47),col=['#f2b63d','#e0563b','#3fa089','#5b8de0','#f28bb8'];
 for(let i=0;i<k;i++){const x=W*(.18+.72*(i+.5)/k),n=5+(c()*3|0);let d=`M${x} -4`;for(let j=0;j<n;j++){const y=8+j*13,v=j%2?-1:1;d+=`C${x+v*15} ${y} ${x+v*15} ${y+13} ${x} ${y+13}`}linea(g,d,col[i%5],3.4)}
 for(let i=0;i<70;i++){g.fillStyle=col[c()*5|0];g.fill(ov(c()*W,10+c()*225,1.6+c()*1.5))}
}
/** Sul bancone, al posto delle banane: x è il centro, y il piano. */
function sulBanco(g,cosa,x,y){
 g.save();g.translate(x,y);
 if(cosa!=='banane'){g.fillStyle='rgba(40,16,10,.28)';g.fill(ov(3,1,25,4))}
 if(cosa==='panettone'){forma(g,P('M-24 -20C-38 -58 38 -58 24 -20Z'),'#c9803a',.26,7,-5,.3);linea(g,'M-13 -41Q0 -36 13 -42M1 -48Q-1 -38 1 -31','#eab56a',3);g.fillStyle='#7a3f1c';for(const [a,b] of [[-15,-31],[9,-30],[16,-34],[-8,-26],[4,-25],[18,-25]])g.fill(ov(a,b,1.9));forma(g,P('M-25 -21L25 -21L23 0L-23 0Z'),'#7d4a2a',.28,5,-3);linea(g,'M-24.500 -18.500L24.500 -18.500M-23.500 -3L23.500 -3','#e3b65a',2.4)}
 else if(cosa==='mimosa'){linea(g,'M0 -14Q-8 -30 -16 -40M0 -14Q2 -34 3 -48M0 -14Q10 -28 19 -37','#5e8a4a',2.6);const c=caso(8);for(const [a,b] of [[-16,-40],[3,-48],[19,-37],[-7,-32],[10,-34],[-1,-40]])for(let i=0;i<7;i++){g.fillStyle=i%3?'#f7d54a':'#e9b92f';g.fill(ov(a+(c()-.5)*13,b+(c()-.5)*12,2.8))}g.fillStyle='rgba(214,236,240,.75)';g.fill(P('M-9 -18L9 -18L7 0L-7 0Z'));linea(g,'M-5 -14L-4 -4','#ffffff',2)}
 else if(cosa==='uovo'){forma(g,P('M0 -52C14 -50 21 -30 20 -19C19 -6 10 0 0 0C-10 0 -19 -6 -20 -19C-21 -30 -14 -50 0 -52Z'),'#c23f6b',.26,6,-5,.35);g.save();g.clip(P('M0 -52C14 -50 21 -30 20 -19C19 -6 10 0 0 0C-10 0 -19 -6 -20 -19C-21 -30 -14 -50 0 -52Z'));for(let i=-2;i<4;i++)linea(g,`M-24 ${i*13-18}L24 ${i*13-30}`,'rgba(255,220,150,.75)',2.6);linea(g,'M-24 -20Q0 -13 24 -20','#f4c93f',6);g.restore();forma(g,P('M0 -17C-13 -29 -18 -19 -13 -14C-18 -8 -8 -8 0 -15C8 -8 18 -8 13 -14C18 -19 13 -29 0 -17Z'),'#f4c93f',.22,3,-2)}
 else if(cosa==='cocomero'){forma(g,ov(0,-3,27,5),'#f6ead4',.2,4,-2);forma(g,P('M-23 -30L23 -30C22 -10 11 -3 0 -3C-11 -3 -22 -10 -23 -30Z'),'#3f8f58',.24,5,-3);g.fillStyle='#e9f3d4';g.fill(P('M-20 -30L20 -30C19 -13 10 -6.500 0 -6.500C-10 -6.500 -19 -13 -20 -30Z'));g.fillStyle='#ee5a50';g.fill(P('M-18 -30L18 -30C17 -15 9 -9 0 -9C-9 -9 -17 -15 -18 -30Z'));g.fillStyle=NERO;for(const [a,b] of [[-10,-25],[0,-22],[10,-25],[-5,-16],[6,-16]])g.fill(ov(a,b,1.2,2))}
 else if(cosa==='zucca'){for(const [a,w] of [[-13,11],[13,11],[-6,12],[6,12],[0,10]])forma(g,ov(a,-17,w,17),'#e98a2e',.2,4,-3);linea(g,'M0 -33Q0 -40 6 -43','#5e7a3a',5)}
 else banane(g,0,-13,1);
 g.restore();
}
function muro(g,W,sera){
 g.fillStyle=sera?sfuma(g,0,0,0,430,'#2a1811','#5b3422','#4a2a1c','#22130e'):sfuma(g,0,0,0,430,'#c08a57','#deb27b','#c99a68','#8a5a38');g.fillRect(0,0,W,430);
 g.fillStyle=sera?'rgba(255,190,120,.045)':'rgba(255,245,220,.13)';const r=new Path2D();for(let x=(W/2)%34-34;x<W;x+=34)r.rect(x,0,15,260);g.fill(r);
}
function finestra(g,x,y,w,h,sera,punto){
 const legno=sera?'#6d4027':'#8f5a34',k=w/158;
 forma(g,tondo(x-9,y-9,w+18,h+14,7),legno,.3,6,-5);
 g.save();g.beginPath();g.rect(x,y,w,h-6);g.clip();
 g.fillStyle=sera?sfuma(g,0,y,0,y+h,'#13234f','#2b4f97','#6c83c4','#9aa0cf'):sfuma(g,0,y,0,y+h,'#8fd0f7','#d6f0ff','#fff4d8');g.fillRect(x,y,w,h);
 if(sera){const c=caso(7);g.fillStyle='rgba(255,250,225,.85)';for(let i=0;i<16;i++)g.fill(ov(x+c()*w,y+c()*h*.42,.8+c()*.9));luna(g,x+w*.76,y+34,16,punto)}
 else{g.fillStyle='#fff6cf';g.fill(ov(x+w*.74,y+34,17));g.fillStyle='rgba(255,255,255,.85)';for(const [a,b,r] of [[.2,.24,10],[.29,.2,13],[.38,.25,10]])g.fill(ov(x+w*a,y+h*b,r*1.4,r*.75))}
 // i tetti, una cupola, le antenne
 const fondo=sera?'#26447f':'#d59a72',avanti=sera?'#15275a':'#b56a48',luce=sera?'#ffd27a':'#7f4a37',Y=y+h-22;
 g.fillStyle=fondo;g.fill(P(`M${x} ${Y+30}L${x} ${Y-74}L${x+w*.1} ${Y-74}L${x+w*.1} ${Y-88}L${x+w*.13} ${Y-88}C${x+w*.14} ${Y-130} ${x+w*.38} ${Y-130} ${x+w*.39} ${Y-88}L${x+w*.42} ${Y-88}L${x+w*.42} ${Y-70}L${x+w*.6} ${Y-70}L${x+w*.74} ${Y-92}L${x+w*.88} ${Y-70}L${x+w} ${Y-70}L${x+w} ${Y+30}Z`));g.fill(P(`M${x+w*.235} ${Y-118}L${x+w*.235} ${Y-131}L${x+w*.285} ${Y-131}L${x+w*.285} ${Y-118}Z`));g.fillRect(x+w*.253,Y-140,2.4,12);
 g.fillStyle=avanti;g.fill(P(`M${x} ${Y}L${x} ${Y-52}L${x+w*.12} ${Y-64}L${x+w*.27} ${Y-52}L${x+w*.27} ${Y-36}L${x+w*.52} ${Y-36}L${x+w*.52} ${Y-60}L${x+w*.66} ${Y-70}L${x+w*.82} ${Y-60}L${x+w*.82} ${Y-44}L${x+w} ${Y-44}L${x+w} ${Y+30}L${x} ${Y+30}Z`));
 linea(g,`M${x+w*.6} ${Y-66}L${x+w*.6} ${Y-88}M${x+w*.555} ${Y-86}L${x+w*.645} ${Y-86}M${x+w*.57} ${Y-80}L${x+w*.63} ${Y-80}`,avanti,1.8);
 g.fillStyle=luce;for(const [a,b] of [[.06,46],[.17,46],[.17,32],[.58,50],[.7,50],[.7,34],[.88,32],[.35,24],[.71,74],[.2,68],[.29,68]])g.fillRect(x+w*a,Y-b,6*k,8);
 g.restore();
 // il telaio, la tendina da caffè e un piccione curioso
 g.fillStyle=legno;g.fillRect(x+w/2-3.5,y,7,h-6);g.fillRect(x,y+h*.4,w,6);
 const Yt=y+h*.71;linea(g,`M${x-4} ${Yt}L${x+w+4} ${Yt}`,'#d9a441',3.4);
 const tenda=new Path2D(),n=Math.round(w/16);tenda.moveTo(x,Yt);for(let i=0;i<=n;i++)tenda.lineTo(x+w*i/n,Yt+(i%2?3:-1));tenda.lineTo(x+w,y+h-6);tenda.lineTo(x,y+h-6);tenda.closePath();
 g.save();g.globalAlpha=sera?.93:.9;g.fillStyle=sera?'#e9cfa4':'#fff3dc';g.fill(tenda);g.fillStyle=sera?'rgba(120,60,30,.24)':'rgba(170,120,70,.2)';for(let i=0;i<n;i+=1)g.fillRect(x+w*(i+.08)/n,Yt+3,w/n*.34,h*.26);g.restore();
 forma(g,tondo(x-16,y+h-8,w+32,11,3),chiaro(legno,.12),.3,3,-4);
}
const VETRI=['#4e7a4a','#8a3b24','#c98a2d','#6d4a86','#2f6f78','#b8562f','#e2c48c','#79302f'];
function bottiglia(g,x,y,h,w,tipo,c){          // y è il ripiano
 const k=h*(tipo===2?.5:.62),coll=w*(tipo===1?.17:.22),p=P(`M${x-w/2} ${y}L${x-w/2} ${y-k}C${x-w/2} ${y-k-h*.16} ${x-coll} ${y-k-h*.12} ${x-coll} ${y-k-h*.24}L${x-coll} ${y-h}L${x+coll} ${y-h}L${x+coll} ${y-k-h*.24}C${x+coll} ${y-k-h*.12} ${x+w/2} ${y-k-h*.16} ${x+w/2} ${y-k}L${x+w/2} ${y}Z`);
 forma(g,p,c,.3,3.5,-2);g.fillStyle='rgba(255,244,214,.88)';g.fillRect(x-w/2,y-k*.78,w,k*.42);g.fillStyle=scuro(c,.35);g.fillRect(x-coll-1,y-h-2,coll*2+2,5);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x+w*.24,y-k*.95,1.8,k*.85);
}
function scaffale(g,x,y,w,h,sera){
 const legno=sera?'#7d4a29':'#9b6236';
 forma(g,tondo(x-10,y-8,w+20,h+8,6),legno,.3,7,-5);
 g.fillStyle=sera?sfuma(g,0,y,0,y+h,'#5a2f17','#c07a30','#8a4e22'):sfuma(g,0,y,0,y+h,'#b98350','#e8bf83','#cf9c62');g.fillRect(x,y,w,h);
 if(sera){alone(g,x+w/2,y+h*.42,w*.62,'rgba(255,214,120,',.62)}
 const c=caso(2027);
 for(const [k,ripiano] of [y+62,y+134].entries()){
  for(let q=x+13;q<x+w-9;){const v=c(),l=12+c()*6,alta=36+c()*17;
   if(v<.2){for(let j=0;j<3;j++){g.fillStyle=j%2?'#eadbbd':'#fff8ea';g.fill(P(`M${q-5} ${ripiano-9-j*9}L${q+5} ${ripiano-9-j*9}Q${q+9} ${ripiano-7-j*9} ${q+9.5} ${ripiano-j*9}L${q-9.5} ${ripiano-j*9}Q${q-9} ${ripiano-7-j*9} ${q-5} ${ripiano-9-j*9}Z`))}q+=22}     // pile di tazzine capovolte
   else if(v<.32){g.fillStyle='rgba(255,255,255,.5)';g.fill(P(`M${q-6} ${ripiano-20}L${q+6} ${ripiano-20}L${q+4} ${ripiano}L${q-4} ${ripiano}Z`));q+=16}
   else{bottiglia(g,q+l/2-6,ripiano,alta,l,c()*3|0,VETRI[c()*VETRI.length|0]);q+=l+4+c()*4}}
  g.fillStyle=scuro(legno,.3);g.fillRect(x,ripiano+5,w,4);g.fillStyle=chiaro(legno,.1);g.fillRect(x,ripiano,w,6);
 }
}
function lampada(g,x,y,sera){
 linea(g,`M${x} -4L${x} ${y-30}`,sera?'#140c09':'#5d3a24',2.6);
 if(sera){alone(g,x,y+8,190,'rgba(255,196,96,',.34);g.fillStyle='rgba(255,205,110,.07)';g.fill(P(`M${x-30} ${y}L${x-150} 430L${x+150} 430L${x+30} ${y}Z`))}
 g.fillStyle='#d9a441';g.fill(tondo(x-6,y-36,12,12,3));
 forma(g,P(`M${x-8} ${y-27}C${x-28} ${y-22} ${x-36} ${y-8} ${x-38} ${y+4}L${x+38} ${y+4}C${x+36} ${y-8} ${x+28} ${y-22} ${x+8} ${y-27}Z`),sera?'#2f7a63':'#3f8f78',.3,9,-4,.25);
 g.fillStyle=sera?'#fff0b8':'#efe6d2';g.fill(ov(x,y+4,36,5.5));if(sera){g.fillStyle='#fffbe6';g.fill(ov(x,y+6,13,7))}g.fillStyle='#d9a441';g.fillRect(x-38,y+1,76,2.6);
}
function banane(g,x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);for(const [r,k] of [[-.95,1],[-.5,1.05],[-.05,1.05],[.4,1]]){g.save();g.translate(0,-22);g.rotate(r);g.scale(k,k);forma(g,P('M-4 1C-7 14 -4 28 8 36C11 37 13 34 11 32C5 25 3 13 4 1Z'),'#f4c93f',.24,3,-2);g.fillStyle='#7a5a26';g.fill(ov(10,34.5,2.2,2));g.restore()}g.fillStyle='#8a6a2c';g.fill(tondo(-5,-29,10,9,3));g.restore()}
/** Il quadretto sopra la macchina: il ritratto del capo (una banana) e altri sei, uno al giorno. */
function quadro(g,x,y,sera,quale=0){
 linea(g,`M${x-16} ${y-26}L${x} ${y-42}L${x+16} ${y-26}`,sera?'#1a0f0b':'#6b452b',1.6);forma(g,tondo(x-33,y-27,66,54,4),'#d3a043',.3,5,-4,.3);
 g.fillStyle=mix(['#3d6b5a','#7fb6d9','#8a4038','#4f7fa8','#f0a35e','#2f6f8f','#e7cf9d'][quale],'#140c18',sera?.36:0);g.fillRect(x-26,y-20,52,40);g.save();g.beginPath();g.rect(x-26,y-20,52,40);g.clip();g.translate(x,y);
 if(quale===1){forma(g,P('M1 -16L1 5L16 5Z'),'#fff6e6',.18,3,-2);forma(g,P('M-2 -12L-2 5L-13 5Z'),'#f2e3c6',.18,3,-2);forma(g,P('M-18 7L19 7L12 14L-12 14Z'),'#c8402f',.28,4,-2);g.fillStyle='#2f6f9a';g.fill(P('M-26 13Q-20 9 -13 13T0 13T13 13T26 13L26 20L-26 20Z'))}
 else if(quale===2){tazzina(g,-2,6,.95,0,true);linea(g,'M-6 -8q-4 -4 0 -7M2 -9q-4 -4 0 -7','rgba(255,250,240,.6)',2.2)}
 else if(quale===3){forma(g,P('M-15 3C-15 -10 9 -13 15 -5C20 -4 20 1 16 3C11 14 -13 15 -15 3Z'),'#f7d54a',.24,4,-3,.3);forma(g,P('M-10 -7C-12 -18 0 -19 6 -14C2 -8 -4 -6 -10 -7Z'),'#5e9a4a',.24,3,-2)}
 else if(quale===4){g.fillStyle='#ffe9a8';g.fill(ov(9,-4,8));g.fillStyle='#8a4a5e';g.fill(P('M-26 20L-26 6L-10 -10L4 9L10 3L26 14L26 20Z'));g.fillStyle='#fff3e0';g.fill(P('M-10 -10L-15 -5L-11 -3.500L-8 -5.500L-5.500 -4Z'))}
 else if(quale===5){forma(g,P('M-14 0C-6 -12 10 -11 17 0C10 11 -6 12 -14 0Z'),'#f2a33d',.24,4,-3,.25);forma(g,P('M-11 0L-23 -8L-20 0L-23 8Z'),'#e07f2c',.2,2,-2);g.fillStyle=NERO;g.fill(ov(10,-2,1.8));linea(g,'M4 -6Q1 0 4 6',scuro('#f2a33d',.3),1.8);g.fillStyle='rgba(255,255,255,.5)';for(const [a,b,r] of [[21,-9,2.2],[24,-15,1.5]])g.fill(ov(a,b,r))}
 else if(quale===6){forma(g,tondo(-6,-15,12,26,6),'#4f9a5e',.26,4,-2);forma(g,tondo(-15,-7,7,12,3.5),'#4f9a5e',.26,3,-2);forma(g,tondo(8,-10,7,12,3.5),'#4f9a5e',.26,3,-2);linea(g,'M-11 3L-4 5M11 0L4 3','#4f9a5e',5);forma(g,P('M-11 9L11 9L8 20L-8 20Z'),'#c9623a',.26,3,-2);g.fillStyle='#f28bb8';g.fill(ov(0,-15,3.4))}
 else{g.fillStyle='rgba(255,255,255,.07)';g.fill(ov(0,0,20,17));g.translate(0,1);g.rotate(-.95);g.translate(-2,-18);forma(g,P('M-5 0C-9 14 -4 28 9 36C12 37 14 34 12 32C6 25 3 13 5 0Z'),'#f4c93f',.24,3,-2);g.fillStyle='#7a5a26';g.fillRect(-4,-5,7,6)}
 g.restore();
}
/** La lavagna: niente scritte, solo un grafico a gessetto che finisce in una tazzina. Sale nelle giornate buone, scende in quelle storte. */
function lavagna(g,x,y,sera,storta){
 forma(g,tondo(x-66,y-44,132,88,5),sera?'#7d4a29':'#a5683a',.3,6,-5);g.fillStyle=sera?'#22312e':'#34514a';g.fillRect(x-58,y-36,116,72);g.fillStyle='rgba(255,255,255,.05)';g.fill(ov(x-10,y-4,48,24,-.2));
 const gesso='rgba(246,238,220,.82)';linea(g,`M${x-48} ${y+26}L${x-48} ${y-26}M${x-48} ${y+26}L${x+48} ${y+26}`,'rgba(246,238,220,.5)',2);linea(g,storta?`M${x-44} ${y-22}L${x-34} ${y-14}L${x-26} ${y-19}L${x-14} ${y}L${x-4} ${y-7}L${x+6} ${y-9}Q${x+20} ${y-14} ${x+26} ${y-2}`:`M${x-44} ${y+14}L${x-30} ${y+2}L${x-20} ${y+10}L${x-6} ${y-14}L${x+4} ${y-4}L${x+16} ${y-24}Q${x+24} ${y-20} ${x+26} ${y-2}`,gesso,2.6);
 linea(g,`M${x+15} ${y+2}L${x+41} ${y+2}Q${x+41} ${y+18} ${x+28} ${y+19}Q${x+15} ${y+18} ${x+15} ${y+2}M${x+41} ${y+5}q8 0 7 6t-9 4`,gesso,2.4);g.fillStyle='#f6eedc';g.fillRect(x+20,y+37,14,4);
}
function attaccapanni(g,x,y,sera){
 const legno=sera?'#6b3b20':'#9a6034';linea(g,`M${x} 440L${x} ${y}`,scuro(legno,.3),9);linea(g,`M${x+1.5} 440L${x+1.5} ${y}`,legno,5.5);g.fillStyle='#d9a441';g.fill(ov(x,y-4,6.5));
 for(const v of [-1,1])linea(g,`M${x} ${y+16}Q${x+v*20} ${y+18} ${x+v*25} ${y}`,legno,6);linea(g,`M${x-21} ${y+92}A21 7 0 0 0 ${x+23} ${y+92}A21 7 0 0 0 ${x-21} ${y+92}`,'#d9a441',2.6);
 // la coppola, la sciarpa e l'ombrello di chi è già andato a casa
 const s=P(`M${x+20} ${y+6}Q${x+34} ${y+2} ${x+38} ${y+14}L${x+42} ${y+84}L${x+27} ${y+86}L${x+25} ${y+30}L${x+18} ${y+66}L${x+6} ${y+63}Z`);forma(g,s,'#b4473a',.28,6,-4);g.save();g.clip(s);for(const k of [40,56,72])linea(g,`M${x} ${y+k-4}L${x+46} ${y+k}`,'#f0e1c3',4.6);g.restore();
 forma(g,P(`M${x-46} ${y+8}C${x-46} ${y-12} ${x-20} ${y-18} ${x-6} ${y-4}C${x-2} ${y+2} ${x-4} ${y+8} ${x-10} ${y+9}L${x-46} ${y+13}Q${x-58} ${y+16} ${x-56} ${y+10}Z`),'#6d8470',.28,5,-4);
 forma(g,P(`M${x-19} ${y+70}L${x-9} ${y+70}L${x-5} ${y+150}L${x-13} ${y+178}L${x-22} ${y+150}Z`),'#2f6f78',.3,4,-2);linea(g,`M${x-14} ${y+72}L${x-13.5} ${y+168}`,scuro('#2f6f78',.4),1.8);linea(g,`M${x-14} ${y+70}L${x-14} ${y+50}Q${x-14} ${y+40} ${x-22} ${y+41}Q${x-28} ${y+43} ${x-27} ${y+50}`,'#c98a4b',4.4);
}
/** La macchina del caffè: cromo, smalto rosso, due gruppi e le tazzine in caldo sul tetto. x è il centro, y il piano del bancone. */
function macchina(g,x,y,sera){
 const cromo=sera?'#c3ccd2':'#dfe6ea',rosso='#b93a2e';
 if(sera)alone(g,x+30,y-60,80,'rgba(255,226,170,',.2);
 for(let r=0;r<2;r++)for(let i=0;i<6-r;i++){const q=x-52+r*10+i*20;forma(g,P(`M${q-8} ${y-108-r*11}L${q+8} ${y-108-r*11}C${q+8} ${y-100-r*11} ${q+5} ${y-97-r*11} ${q} ${y-97-r*11}C${q-5} ${y-97-r*11} ${q-8} ${y-100-r*11} ${q-8} ${y-108-r*11}Z`),'#fff6e4',.2,3,-1)}
 linea(g,`M${x-68} ${y-97}L${x-68} ${y-110}L${x+68} ${y-110}L${x+68} ${y-97}`,'#d9a441',2.6);
 forma(g,P(`M${x-74} ${y-90}Q${x-72} ${y-98} ${x-62} ${y-98}L${x+62} ${y-98}Q${x+72} ${y-98} ${x+74} ${y-90}L${x+78} ${y-52}L${x-78} ${y-52}Z`),cromo,.26,9,-6,.3);
 forma(g,tondo(x-60,y-88,120,27,8),rosso,.28,7,-5);g.fillStyle='#f7ecd6';g.fill(ov(x,y-75,11));linea(g,ov(x,y-75,11),'#d9a441',2.6);linea(g,`M${x} ${y-75}L${x+5} ${y-80}`,NERO,1.8);g.fillStyle='#ffd676';g.fill(ov(x-36,y-75,4));g.fillStyle='#9fd8b0';g.fill(ov(x+36,y-75,4));
 g.fillStyle=scuro(cromo,.55);g.fillRect(x-68,y-52,136,40);forma(g,tondo(x-80,y-14,160,14,4),cromo,.3,5,-5);
 for(const q of [-32,30]){forma(g,tondo(x+q-14,y-54,28,11,3),chiaro(cromo,.3),.24,4,-3);linea(g,`M${x+q+4} ${y-40}L${x+q+24} ${y-37}`,'#231612',7);g.fillStyle='#d9a441';g.fillRect(x+q-5,y-43,10,5);tazzina(g,x+q,y-20,.62,0,false,false);if(q<0)linea(g,`M${x+q-2} ${y-38}L${x+q-2} ${y-27}M${x+q+2} ${y-38}L${x+q+2} ${y-27}`,'#6b3a1d',1.8)}
 linea(g,`M${x+72} ${y-64}C${x+88} ${y-60} ${x+84} ${y-36} ${x+80} ${y-22}`,chiaro(cromo,.4),3.6);
 linea(g,`M${x+82} ${y-14}c8 -8 -4 -14 4 -22s-3 -14 5 -24`,'rgba(255,250,240,.2)',7);linea(g,`M${x+92} ${y-18}c7 -8 -3 -12 3 -20`,'rgba(255,250,240,.16)',5);
}
function bancone(g,W,y,sera){
 const legno=sera?'#7f4726':'#a5683a';
 g.fillStyle=sera?sfuma(g,0,y,0,430,legno,'#4a2716','#1d100b'):sfuma(g,0,y,0,430,legno,'#8a5430','#5c3620');g.fillRect(0,y+8,W,180);
 for(let x=(W/2)%62-62;x<W;x+=62){linea(g,tondo(x+7,y+28,48,74,6),scuro(legno,.32),3);linea(g,`M${x+9} ${y+101}L${x+53} ${y+101}L${x+53} ${y+31}`,chiaro(legno,.16),1.8)}
 g.fillStyle='rgba(20,8,10,.32)';g.fillRect(0,y+10,W,9);
 g.fillStyle=sera?'#f1e0c0':'#fdf3df';g.fillRect(0,y-3,W,8);g.fillStyle=sera?'#c9ab80':'#d9c19a';g.fillRect(0,y+5,W,6);g.fillStyle='#d9a441';g.fillRect(0,y+11,W,2.6);
}
function cornetto(g,x,y,s=1,r=0){
 g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);forma(g,P('M-24 9C-27 -3 -14 -15 1 -15C16 -15 27 -4 24 8C20 11 16 8 14 4C8 -2 -7 -2 -13 5C-15 9 -20 12 -24 9Z'),'#dd9440',.26,5,-5,.35);
 for(const [a,b] of [[-15,-8],[-6,-13],[5,-14],[15,-9]])linea(g,`M${a} ${b}Q${a*.8+1} ${b+7} ${a*.7} ${b+11}`,'#a9602a',2.2);g.restore();
}
function sedia(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);const arco=(l,y)=>`M${-l-3} 260L${-l} 70C${-l-6} ${y+22} ${-l*.7} ${y} 0 ${y}C${l*.7} ${y} ${l+6} ${y+22} ${l} 70L${l+3} 260`;linea(g,arco(82,-14),'#2b1610',14);linea(g,arco(80,-12),'#7a4526',8);linea(g,arco(52,16),'#643619',6);g.restore()}
function tavolo(g,[cx,cy,rx,ry],sera){
 g.fillStyle='rgba(16,8,10,.4)';g.fill(ov(cx,cy+20,rx*1.03,ry*1.1));
 forma(g,P(`M${cx-rx} ${cy}A${rx} ${ry} 0 0 0 ${cx+rx} ${cy}L${cx+rx} ${cy+12}A${rx} ${ry} 0 0 1 ${cx-rx} ${cy+12}Z`),sera?'#6f3c20':'#8d5530',.3,14,-4);
 const p=ov(cx,cy,rx,ry);g.fillStyle=sera?sfuma(g,cx-rx,0,cx+rx,0,'#9a5a2f','#d18a4b','#a5622f'):sfuma(g,cx-rx,0,cx+rx,0,'#c98d58','#eab780','#c98d58');g.fill(p);
 g.save();g.clip(p);for(let i=-3;i<4;i++)linea(g,`M${cx-rx} ${cy+i*11+4}Q${cx} ${cy+i*10} ${cx+rx} ${cy+i*11+3}`,'rgba(90,40,16,.16)',1.8);if(sera)alone(g,cx,cy-6,rx*.8,'rgba(255,214,140,',.4);g.restore();
 const orlo=new Path2D();orlo.ellipse(cx,cy+1.5,rx-3,ry-2,0,PI*1.06,PI*1.94);linea(g,orlo,'rgba(255,232,184,.5)',2);
}
/** Di sera gli angoli sono al buio. */
const buio=(g,W,forza)=>{const f=g.createRadialGradient(W/2,220,130,W/2,220,W*.6);f.addColorStop(0,'rgba(20,8,14,0)');f.addColorStop(1,`rgba(14,7,18,${forza})`);g.fillStyle=f;g.fillRect(0,0,W,430)};
function giornale(g,x,y,s,r){             // chiuso, piegato in due: le righe sono solo righe
 g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);g.fillStyle='rgba(40,16,10,.3)';g.fill(P('M-36 4L30 8L40 -6L36 14L-32 12Z'));forma(g,P('M-38 -2L-24 -16L42 -12L34 6Z'),'#efe8d8',.14,5,-3);g.fillStyle='#cfc4b0';g.fill(P('M-38 -2L34 6L34 11L-38 3Z'));
 linea(g,'M-20 -11.5L4 -10',NERO,3.4);linea(g,'M9 -10L34 -8.5M8 -6L32 -4.5M7 -2L29 -.500M-24 -6L2 -4M-27 -2.5L-1 -.500','#a49a88',1.7);g.restore();
}
function bicchierino(g,x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(40,16,10,.25)';g.fill(ov(2,1,11,3.5));g.fillStyle='rgba(235,245,248,.5)';g.fill(P('M-8 -24L8 -24L6 0L-6 0Z'));g.fillStyle=c;g.fill(P('M-7.2 -15L7.2 -15L5.6 -1.5L-5.6 -1.5Z'));linea(g,'M-8 -24L-6 0L6 0L8 -24Z','rgba(255,255,255,.75)',1.6);g.restore()}

/**
 * Il bar intero. sera: lampade accese e finestra blu; altrimenti è giorno. umori: {claude:'contento', …}. parla: chi sta parlando, o ''. data: 'AAAA-MM-GG', per la luna, il
 * quadretto e le feste.
 */
export function scena(g,{larghezza=760,altezza=430,sera=true,umori={},parla='',data=''}={}){
 const k=pianta(larghezza,altezza),{W,posti,banco,tavolo:t,a}=k,parlaX=posti[parla]?.[0],oggi=periodo(data),quante=(...u)=>Object.values(umori).filter(x=>u.includes(x)).length,storta=quante('imbronciato')>quante('contento','orgoglioso');
 // tutte guardano chi parla; chi parla guarda le altre
 const verso=id=>{const x=posti[id][0],m=parlaX===undefined||parla===id?(id==='scimmia'?t[0]-1:t[0]):parlaX;return id==='scimmia'&&parlaX===undefined?-1:m>=x?1:-1};
 const entra=id=>{const [x,y,s]=posti[id];g.save();g.translate(x,y);g.scale(s,s);personaggio(g,id,{umore:umori[id],parla:parla===id,verso:verso(id),dietro:id==='gpt'||id==='gemini',fondo:id==='claude'||id==='grok'?200:150});g.restore()};
 // tre quinte ferme (il muro, il bancone, il tavolo) e in mezzo i personaggi. Di sera ogni quinta ha già il suo buio negli angoli
 const quinta=(nome,y,h,fn)=>ricorda(g,[nome,W.toFixed(1),sera,data,storta].join(),0,y,W,h,(q,aParte)=>{fn(q);if(sera){q.save();if(aParte)q.globalCompositeOperation='source-atop';buio(q,W,aParte?.52:.2);q.restore()}});
 g.save();g.beginPath();g.rect(0,0,larghezza,altezza);g.clip();g.scale(k.s,k.s);
 quinta('muro',0,430,q=>{
  muro(q,W,sera);finestra(q,...k.finestra,sera,fase(data));scaffale(q,...k.scaffale,sera);if(a>.5)lavagna(q,mezzo(300,476,a),98,sera,storta);
  if(oggi.luci)lucine(q,...k.scaffale,sera);if(oggi.calza)calza(q,mezzo(206,566,a),102);if(oggi.carnevale)carnevale(q,W,a>.5?8:5);
  lampada(q,mezzo(t[0]-172,t[0]-160,a),70,sera);lampada(q,mezzo(t[0]+172,t[0]+124,a),70,sera);quadro(q,k.macchina[0]+mezzo(46,8,a),mezzo(62,66,a),sera,oggi.quadro);
 });
 entra('scimmia');
 quinta('bancone',110,320,q=>{
  bancone(q,W,banco,sera);macchina(q,...k.macchina,sera);
  // le banane, o quello che c'è in quel periodo, e la monetina che decide tutto
  sulBanco(q,oggi.banco,mezzo(posti.gpt[0]-66,posti.scimmia[0]-122,a),banco);forma(q,ov(posti.scimmia[0]-64,banco-1,8,3.2),'#f5c542',.3,3,-1);
  if(!sera){const [x,y,w]=k.finestra;q.fillStyle='rgba(255,248,214,.2)';q.fill(P(`M${x} ${y}L${x+w} ${y}L${x+w+230} 430L${x+90} 430Z`))}
 });
 entra('gpt');entra('gemini');
 quinta('tavolo',150,280,q=>{
  tavolo(q,t,sera);
  q.fillStyle='rgba(40,16,10,.28)';q.fill(ov(t[0],t[1]+2,54,11));forma(q,ov(t[0],t[1]-2,52,11),'#f6ead4',.2,7,-3);cornetto(q,t[0]-22,t[1]-9,.8,-.12);cornetto(q,t[0]+22,t[1]-8,.8,.14);
  tazzina(q,t[0]-t[2]*.3-6,t[1]-15,.94,0,true);tazzina(q,t[0]+t[2]*.3+8,t[1]-17,.94,0,true);
  bicchierino(q,t[0]-t[2]*.5,t[1]+13,1,'#c96a2a');bicchierino(q,t[0]+t[2]*.46,t[1]+12,1,'#8a3b24');giornale(q,t[0]-t[2]*.26,t[1]+17,.86,-.06);
  for(const id of ['claude','grok'])sedia(q,posti[id][0],posti[id][1]+12,posti[id][2]*1.12);
  if(a>.5)attaccapanni(q,W-74,170,sera);
 });
 entra('claude');entra('grok');
 g.restore();
}
/** Il punto sopra ogni testa dove finisce la punta del fumetto, nelle misure della scena. */
export function teste({larghezza=760,altezza=430}={}){
 const {s,posti}=pianta(larghezza,altezza),alto={scimmia:122,claude:134,gpt:112,gemini:130,grok:134};
 return Object.fromEntries(Object.entries(posti).map(([id,[x,y,k]])=>[id,{x:x*s,y:(y-alto[id]*k-4)*s}]));
}
