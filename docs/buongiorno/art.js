import {drawPapa} from './papa.js';
import {drawManifestoArt} from './manifesto-art.js';
import {drawPolaroidArt} from './polaroid-art.js';
const W=1080,H=1350,serif='"Lora", Georgia, "Times New Roman", serif',sans='"Segoe UI", Arial, sans-serif';
export const names={papa:'Cartolina di papà',biglietto:'Biglietto del treno',cartolina:'Cartolina',manifesto:'Manifesto',notte:'Notte stellata',polaroid:'Polaroid'};
const paper='#fff4dc',ink='#243e35';
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function block(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function dot(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function path(g,points,color,width=1,fill=false){g.beginPath();g.moveTo(...points[0]);points.slice(1).forEach(p=>g.lineTo(...p));if(fill){g.closePath();g.fillStyle=color;g.fill()}else{g.strokeStyle=color;g.lineWidth=width;g.stroke()}}
function grad(g,colors){const l=g.createLinearGradient(0,0,100,H);colors.forEach((v,i)=>l.addColorStop(i/(colors.length-1),v));return l}
function text(g,s,x,y,size,color=ink,face=serif,align='left'){g.font=size+'px '+face;g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)}
function small(g,s,x,y,size,color=ink,align='left'){g.save();g.font='600 '+size+'px '+sans;g.letterSpacing=(size*.09)+'px';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y);g.restore()}
function wrap(g,s,max){
 const lines=[];
 for(const paragraph of s.split('\n')){
  let line='';
  for(const word of paragraph.split(/\s+/)){
   const combined=line?line+' '+word:word;
   if(g.measureText(combined).width<=max){line=combined;continue}
   if(line)lines.push(line);
   line='';
   for(const letter of word){
    if(line&&g.measureText(line+letter).width>max){lines.push(line);line=''}
    line+=letter;
   }
  }
  lines.push(line);
 }
 return lines;
}
// versi: il testo è una rima; se scrivendo un po' più piccolo (mai sotto i 34 punti) ogni verso sta su una riga, non si spezza («… è partito adesso un / treno»)
function fitted(g,s,box,size,face,color,align='left',italic=false,versi=false){const font=n=>{g.font=(italic?'italic ':'')+n+'px '+face};let lines,step;for(;size>=11;size--){font(size);lines=wrap(g,s,box.w);step=size*1.22;if(lines.length*step<=box.h)break}
 const quanti=s.split('\n').length;if(versi&&lines.length>quanti){let n=size;do{font(--n)}while(n>34&&wrap(g,s,box.w).length>quanti);const interi=wrap(g,s,box.w);if(n>=34&&interi.length===quanti){lines=interi;size=n;step=n*1.22}else font(size)}
 g.textAlign=align;g.fillStyle=color;const x=box.x+(align==='center'?box.w/2:0);let y=box.y+(box.h-lines.length*step)/2+size;for(const l of lines){g.fillText(l,x,y);y+=step}return{lines,size,base:y-step,width:Math.max(0,...lines.map(l=>g.measureText(l).width))}}
function cover(g,img,x,y,w,h,fy=.5){const k=Math.max(w/img.width,h/img.height);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(img,x+(w-img.width*k)/2,y+(h-img.height*k)*fy,img.width*k,img.height*k);g.restore()}
// Icona del meteo disegnata dal codice WMO (idea di Grok): la carta esce uguale su ogni telefono, senza emoji.
export function meteoIcona(g,codice,x,y,s,scuro=false){const n=Number(codice)||0,tipo=n===0?'sole':n<=2?'velato':n===3?'nuvola':n<=48?'nebbia':(n>=71&&n<=77)||n===85||n===86?'neve':n>=95?'temporale':'pioggia';const nube=scuro?'#e4e9f1':'#9fb0c2',bordo=scuro?'#c3ccd9':'#7f91a6';g.save();g.translate(x,y);g.lineCap='round';
 const sole=(cx,cy,r)=>{g.fillStyle='#f0b13b';g.strokeStyle='#f0b13b';g.lineWidth=s*.065;dot(g,cx,cy,r,'#f0b13b');for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(cx+Math.cos(a)*r*1.4,cy+Math.sin(a)*r*1.4);g.lineTo(cx+Math.cos(a)*r*1.8,cy+Math.sin(a)*r*1.8);g.stroke()}};
 const nuvola=(cx,cy,k)=>{g.fillStyle=nube;g.strokeStyle=bordo;g.lineWidth=s*.035;g.beginPath();g.arc(cx-k*.3,cy+k*.06,k*.25,Math.PI*.5,Math.PI*1.5);g.arc(cx-k*.02,cy-k*.1,k*.31,Math.PI*1.05,Math.PI*1.95);g.arc(cx+k*.3,cy+k*.07,k*.24,Math.PI*1.5,Math.PI*.5);g.closePath();g.fill();g.stroke()};
 if(tipo==='sole')sole(s*.5,s*.5,s*.22);if(tipo==='velato'){sole(s*.36,s*.36,s*.17);nuvola(s*.56,s*.6,s*.7)}if(['nuvola','pioggia','neve','temporale'].includes(tipo))nuvola(s*.5,s*.42,s*.78);
 if(tipo==='nebbia'){g.strokeStyle=nube;g.lineWidth=s*.08;for(let i=0;i<3;i++){g.beginPath();g.moveTo(s*(.16+i*.05),s*(.34+i*.17));g.lineTo(s*(.86-i*.05),s*(.34+i*.17));g.stroke()}}
 if(tipo==='pioggia'){g.strokeStyle='#4f8fd0';g.lineWidth=s*.07;for(let i=0;i<3;i++){g.beginPath();g.moveTo(s*(.33+i*.18),s*.74);g.lineTo(s*(.28+i*.18),s*.92);g.stroke()}}
 if(tipo==='neve')for(let i=0;i<3;i++)dot(g,s*(.32+i*.18),s*.84,s*.055,scuro?'#ffffff':'#7fa6cf');
 if(tipo==='temporale')path(g,[[s*.54,s*.6],[s*.4,s*.82],[s*.51,s*.82],[s*.43,s*1],[s*.66,s*.73],[s*.54,s*.73]],'#f2c230',1,true);g.restore()}
function grain(g,amount=6000){const r=rng(90);g.fillStyle='#59411c12';for(let i=0;i<amount;i++){g.fillRect(r()*W,r()*H,1+r()*3,1+r()*2)}}
function cypress(g,x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);block(g,c,-2,-18,4,19);g.beginPath();g.moveTo(0,-95);g.bezierCurveTo(-3,-74,-22,-9,-3,-12);g.bezierCurveTo(14,-6,9,-45,0,-95);g.fillStyle=c;g.fill();path(g,[[1,-76],[-3,-23]],'#efdcac55',1.8);g.restore()}
function ridge(x,layer){return 597+layer*70+Math.sin(x/(175+layer*45)+layer*2)*43+Math.cos(x/97+layer*.7)*10+Math.sin(x/330+layer)*36}
function village(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);block(g,'#e6c6a0',0,-32,67,32);path(g,[[-5,-32],[8,-49],[53,-49],[72,-32]],'#984f37',1,true);block(g,'#c7a77e',50,-32,17,32);block(g,'#514c39',10,-20,7,10);block(g,'#535441',35,-20,7,9);block(g,'#6e5942',24,-14,8,14);block(g,'#e2c29c',74,-53,17,54);path(g,[[71,-53],[82,-67],[94,-53]],'#874d3d',1,true);block(g,'#5e5845',80,-46,5,10);g.restore()}
function land(g,night=false){const colors=night?['#445475','#344762','#253955','#182d42']:['#c3af8c','#9eaa8b','#73866b','#455f50'];const r=rng(37);for(let k=0;k<4;k++){const a=[];for(let x=-10;x<=W+14;x+=8)a.push([x,ridge(x,k)]);path(g,[...a,[1100,H],[-10,H]],colors[k],1,true);if(k>0){g.save();g.clip();for(let j=0;j<20;j++){const row=a.map(([x,y])=>[x,y+8+j*9+Math.sin(x/110+j*.3)*j]);path(g,row,night?'#bbc5d01a':'#e9dcad45',1.7)}g.restore()}if(k===1){village(g,690,ridge(710,1),.95);for(const x of [582,600,632,797,818])cypress(g,x,ridge(x,k)+1,.47+r()*.3,night?'#283c50':'#62765b')}if(k===2){for(const x of [45,62,107,130,156,860,897,912,930,985])cypress(g,x,ridge(x,k)+3,.6+r()*.6,night?'#1f3447':'#4b6552')}}}
function birds(g,x,y,c){for(let i=0;i<4;i++){const a=x+i*28,b=y+Math.sin(i*1.4)*12;g.beginPath();g.moveTo(a-9,b-3);g.quadraticCurveTo(a-4,b-4,a,b+3);g.quadraticCurveTo(a+4,b-3,a+11,b-4);g.strokeStyle=c;g.lineWidth=2.2;g.stroke()}}
export function moon(g,x,y,r,data){const light=Math.max(0,Math.min(1,data?.illuminazione??.5)),side=(data?.eta_giorni??7)<14.765?1:-1;dot(g,x,y,r,'#70819a');g.beginPath();for(let i=0;i<=100;i++){const v=-1+i/50,d=Math.sqrt(Math.max(0,1-v*v));const px=x+side*d*r,py=y+v*r;i?g.lineTo(px,py):g.moveTo(px,py)}for(let i=100;i>=0;i--){const v=-1+i/50;g.lineTo(x+side*(1-2*light)*Math.sqrt(Math.max(0,1-v*v))*r,y+v*r)}g.closePath();g.fillStyle='#f9e9bd';g.fill()}
function stars(g,w,h,count){const r=rng(189);for(let i=0;i<count;i++){const x=r()*w,y=r()*h,rad=.7+r()*2;dot(g,x,y,rad,'#ffefcc');if(i%13===0){path(g,[[x-rad*3,y],[x+rad*3,y]],paper,1.3);path(g,[[x,y-rad*3],[x,y+rad*3]],paper,1.3)}}}
function mesh(g,p){block(g,p[0],0,0,W,H);[[930,120,p[1]],[100,1260,p[2]],[720,720,p[3]]].forEach(([x,y,col])=>{const a=g.createRadialGradient(x,y,0,x,y,1000);a.addColorStop(0,col);a.addColorStop(1,col+'00');block(g,a,0,0,W,H)})}
function scene(g,c,img){if(img){cover(g,img,0,0,W,H)}else mesh(g,c.palette);if(!img||/esempio-mattina-c[12]\.jpg$/.test(c.immagine||'')){dot(g,784,465,85,'#fff0c1');for(let i=0;i<3;i++){g.beginPath();g.arc(784,465,100+i*9,0,Math.PI*2);g.strokeStyle='#ffefc47a';g.lineWidth=2;g.stroke()}birds(g,165,453,'#635e51');land(g)}}
function seal(g,x,y,col){g.save();g.translate(x,y);g.rotate(.15);g.strokeStyle=col;g.lineWidth=2.6;for(const r of [40,34]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}g.beginPath();g.arc(0,8,12,Math.PI,0);g.stroke();for(const [a,b] of [[-21,10],[-15,16],[-9,22]])path(g,[[a,b],[-a,b]],col,2.4);for(let i=0;i<7;i++){const a=Math.PI+i*Math.PI/6;path(g,[[Math.cos(a)*16,8+Math.sin(a)*16],[Math.cos(a)*22,8+Math.sin(a)*22]],col,2)}g.restore()}
// una foto scelta da papà, se è scura o molto mossa, vuole un velo in più dietro al saluto (foto.js)
function veloAlto(g,velo,c){if(!velo?.alto)return;const v=g.createLinearGradient(0,0,0,620);v.addColorStop(0,c+velo.alto+')');v.addColorStop(.62,c+velo.alto+')');v.addColorStop(1,c+'0)');block(g,v,0,0,W,620)}
const loaded=new Map();
export async function picture(src){if(!src)return null;if(!loaded.has(src)){loaded.set(src,new Promise(resolve=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>resolve(img);img.onerror=()=>{loaded.delete(src);resolve(null)};img.src=src}))}return loaded.get(src)}
export function drawCard(canvas,{d,c,img,model,dedication='',signature='',message=c.testo,contrast=false,layout={},mark=null,velo=null,gioco=null}){
 // il biglietto lo disegna la funzione che biglietto.js ha già preparato (d.biglietto, come d.fregio): se non è arrivata resta la cartolina di sempre
 if(model==='biglietto'&&!d.biglietto)model='papa';
 const height=model==='papa'?1920:H;if(canvas.height!==height)canvas.height=height;canvas._blocchi=[];if(model==='papa'){drawPapa(canvas,{d,img,message,dedication,signature,contrast,layout,mark,velo,gioco},meteoIcona);return}if(model==='biglietto'){d.biglietto(canvas,{d,img,message,dedication,signature,contrast});return}const g=canvas.getContext('2d');g.save();g.scale(canvas.width/W,canvas.height/H);g.clearRect(0,0,W,H);const date=d.etichetta_giorno.toLocaleUpperCase('it-IT'),night=model==='notte',p=c.palette,custom=img&&!/esempio-mattina-c[12]\.jpg$/.test(c.immagine||'');let color=ink;
if(model==='cartolina'){scene(g,c,img);if(custom){block(g,grad(g,['#fff3dbec','#fff3db11','#00000019']),0,0,W,H);veloAlto(g,velo,'rgba(255,243,219,')}}
if(night){color=paper;block(g,grad(g,['#111e3d','#344568','#866c73']),0,0,W,H);// Con la foto della sera: foto piena e velo blu per il saluto; la luna vera diventa una piccola icona accanto alla data.
if(img){cover(g,img,0,0,W,H,.6);const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(12,20,44,.82)');v.addColorStop(.34,'rgba(12,20,44,.34)');v.addColorStop(.6,'rgba(12,20,44,.06)');v.addColorStop(1,'rgba(12,20,44,.4)');block(g,v,0,0,W,H);veloAlto(g,velo,'rgba(12,20,44,')}else{stars(g,W,830,150);moon(g,788,446,69,d.luna);land(g,true)}}
if(model==='manifesto')drawManifestoArt(g,p);
if(model==='polaroid')drawPolaroidArt(g,{d,c,img,drawScene:scene});
if(model!=='manifesto')gioco?.disegna?.(g);
grain(g);g.strokeStyle=night?'#f7e7c780':'#514c3947';g.lineWidth=2;g.strokeRect(26,26,W-52,H-52);
small(g,date,70,105,29,color);seal(g,951,108,color);if(night&&img&&d.luna){g.save();g.font='600 29px '+sans;g.letterSpacing=(29*.09)+'px';const dw=g.measureText(date).width;g.restore();moon(g,70+dw+30,95,14,d.luna)}
if(model!=='polaroid'){const size=model==='manifesto'?171:153;fitted(g,d.saluto,{x:65,y:150,w:950,h:217},size,serif,color);path(g,[[75,387],[192,387]],color,3)}
const panelY=model==='manifesto'?590:night?812:808;const panelH=H-62-panelY;
if(model==='cartolina'){g.save();g.beginPath();g.roundRect(56,panelY,W-112,panelH,10);g.clip();g.filter='blur(18px)';g.drawImage(canvas,0,0,W,H);g.filter='none';block(g,'rgba(255,244,218,.93)',48,panelY,W-96,panelH);g.restore()}
if(night&&img){g.save();g.beginPath();g.roundRect(55,panelY,W-110,panelH,10);g.clip();g.filter='blur(16px)';g.drawImage(canvas,0,0,W,H);g.filter='none';block(g,'rgba(17,28,52,.72)',55,panelY,W-110,panelH);g.restore()}else if(night)block(g,'#192a40df',55,panelY,W-110,panelH);
const left=model==='manifesto'?75:96,inner=W-left*2;
const top=panelY+39;small(g,(dedication||c.titolo).toLocaleUpperCase('it-IT'),left,top+24,Math.min(26,inner/Math.max(1,(dedication||c.titolo).length)*1.44),color);
fitted(g,message.replace(/'/g,'’'),{x:left,y:top+45,w:inner,h:1190-top-56},model==='manifesto'?80:54,model==='polaroid'?'"Caveat", "Segoe Print", cursive,"Comic Sans MS",Georgia,serif':serif,color,'left',model==='polaroid',message.includes('\n')&&!message.includes('\n— '));
path(g,[[left,1196],[W-left,1196]],night?'#e7d8b979':'#6570587d',2);
const mt=d.meteo&&(d.momento==='sera'?d.meteo.domani:d.meteo.oggi);const meta=[d.santo&&d.santo.principale,mt&&(d.meteo.citta+(d.momento==='sera'?' domani ':'   ')+mt.min+'–'+mt.max+' °C')].filter(Boolean).join('   ·   ');const icona=mt&&mt.codice!=null;const riga=fitted(g,meta,{x:left,y:1205,w:inner-(icona?58:0),h:44},31,sans,color);if(icona&&riga){const s=Math.round(riga.size*1.45);meteoIcona(g,mt.codice,riga.lines.length===1?left+riga.width+14:left+inner-s,riga.base-riga.size*.92-(s-riga.size)/2,s,night)}
if(signature)fitted(g,signature,{x:left,y:1246,w:inner,h:36},25,serif,color,'left',true);
// la domanda del biglietto nascosto, a cavallo del bordo di sopra del riquadro (nella Polaroid, sotto la foto)
if(gioco&&model!=='manifesto'){g.save();g.font='italic 600 30px '+serif;const w=g.measureText(gioco.testo).width+56,y=model==='polaroid'?822:panelY;g.beginPath();g.roundRect((W-w)/2,y-25,w,50,25);g.fillStyle='rgba(35,21,13,.86)';g.fill();g.lineWidth=2;g.strokeStyle='#d9b45e';g.stroke();g.fillStyle='#fff3d6';g.textAlign='center';g.textBaseline='middle';g.fillText(gioco.testo,W/2,y+2);g.restore()}
g.restore()}
// La miniatura del biglietto: un cartoncino sul bancone, con il treno sulla linea di strappo. È un disegnino suo, così i disegni veri non si caricano all'apertura.
function bigliettino(g){
 block(g,'#c2803a',0,0,220,100);for(const [y,c] of [[14,'#a9672a'],[37,'#d29448'],[61,'#a9672a'],[88,'#a9672a']])block(g,c,0,y,220,1.4);
 g.translate(110,52);g.rotate(-.03);g.fillStyle='#5a300d55';g.fillRect(-91,-39,187,91);g.fillStyle='#f4e7c6';g.beginPath();g.roundRect(-94,-43,188,90,4);g.fill();g.strokeStyle='#14302a';g.lineWidth=1.3;g.strokeRect(-89,-38,178,80);
 text(g,'Buongiorno',0,-8,31,'#a3271c','"Playball",Georgia,serif','center');
 g.fillStyle='#14302a';g.beginPath();g.roundRect(-36,8,46,13,2);g.fill();g.fillRect(-52,2,17,19);g.fillRect(-55,-1,23,4);g.fillRect(-1,0,6,9);g.fillRect(-24,4,7,5);g.fillRect(-12,4,6,5);g.fillRect(-84,9,27,12);g.fillRect(-90,24,180,1.6);
 for(const [x,r] of [[-78,3.4],[-64,3.4],[-43,4.6],[-31,4.6],[-19,4.6],[3,3]]){dot(g,x,24-r,r,'#14302a');dot(g,x,24-r,r*.5,'#c8452f')}
 for(const [x,y,r] of [[-3,-3,3],[-10,-5,4],[-19,-4,4.6]])dot(g,x,y,r,'#fffaf0');
 dot(g,36,11,6.4,'#c2803a');g.strokeStyle='#a3271c';g.lineWidth=1.2;for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.moveTo(36+Math.cos(a)*8.4,11+Math.sin(a)*8.4);g.lineTo(36+Math.cos(a)*11,11+Math.sin(a)*11);g.stroke()}
 g.fillStyle='#c2803a';for(let x=-88;x<88;x+=8)g.fillRect(x,28,4,2.6);
 g.strokeStyle='#4b3a94';g.lineWidth=1.6;g.save();g.translate(68,8);g.rotate(-.25);g.beginPath();g.arc(0,0,13,0,Math.PI*2);g.stroke();block(g,'#4b3a94',-9,-3.2,18,2.2);block(g,'#4b3a94',-7,1.6,14,2.2);g.restore();
 for(const [x,w] of [[-82,60],[-14,46]])block(g,'#14302a99',x,35,w,2);
}
export function thumbnail(canvas,model){const g=canvas.getContext('2d');canvas.width=220;canvas.height=100;if(model==='biglietto'){g.save();bigliettino(g);g.restore();return}g.save();g.scale(220/W,100/620);if(model==='papa'){block(g,grad(g,['#cad7d9','#fae2ad','#b09869']),0,0,W,620);text(g,'Buongiorno',W/2,242,185,'#7b1113','"Playball",Georgia,serif','center');for(const [y,w] of [[325,620],[412,810],[505,810]]){g.fillStyle='#fbf3df';g.strokeStyle='#b8862f';g.lineWidth=7;g.beginPath();g.roundRect((W-w)/2,y,w,69,20);g.fill();g.stroke()}g.restore();return}if(model==='notte'){block(g,grad(g,['#23314c','#777790']),0,0,W,620);stars(g,W,620,64);moon(g,805,177,71,{illuminazione:.6,eta_giorni:22})}else if(model==='manifesto'){g.save();g.scale(1,1.9);g.translate(0,-300);drawManifestoArt(g);g.restore()}else{block(g,model==='polaroid'?'#d8ceb6':'#f3c697',0,0,W,620)}if(model!=='manifesto'){if(model==='polaroid'){g.translate(270,78);g.rotate(-.12);g.scale(.53,.67);block(g,'#fffdf1',-35,-30,1150,770);block(g,'#e4b692',0,0,W,620)}if(model!=='notte')dot(g,750,210,65,'#fff0c4');g.translate(0,-180);g.scale(1,.86);land(g,model==='notte')}g.restore()}
