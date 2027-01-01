const W=1080,H=1920,red='#7B1113',ink='#2B1A12',light='#FFF3D6';
const lora='"Lora",Georgia,serif',script='"Playball",Georgia,serif';
export function cardWords(d){
 const evening=d.momento==='sera',year=d.data?.slice(0,4)||'';
 const date=[d.etichetta_giorno,year&&!d.etichetta_giorno?.includes(year)?year:''].filter(Boolean).join(' ');
 const forecast=evening?d.meteo?.domani:d.meteo?.oggi;
 const range=[forecast?.min,forecast?.max].every(v=>v!=null)?forecast.min+'° / '+forecast.max+'°C':'';
 const weather=forecast?(evening?'Domani: ':'Oggi: ')+[forecast.descrizione?.toLocaleLowerCase('it-IT'),range].filter(Boolean).join(' • '):'';
 // Del santo si scrive solo il nome, senza scritte sopra (papà non vuole «Santo del giorno»): di sera è quello di domani e lo dice la riga stessa.
 const tomorrow=evening&&d.santo_domani?.principale,saint=tomorrow?'Domani: '+tomorrow:d.santo?.principale||'';
 return {date,weather,forecast,saint,name:d.nato?.nome||'',bio:[d.nato?.anno,d.nato?.professione].filter(Boolean).join(' • ')};
}
function font(g,px,style='400',family=lora){g.font=style+' '+px+'px '+family}
function single(g,s,y,px,w,color,style='400',family=lora){
 font(g,px,style,family);const width=g.measureText(s).width;
 if(width>w)font(g,px*w/width,style,family);
 g.fillStyle=color;g.fillText(s,W/2,y);
}
function wrap(g,para,width){
 const lines=[];let line='';
 for(const word of para.trim().split(/\s+/)){
  const joined=line+' '+word;
  if(line&&g.measureText(joined).width>width){lines.push(line);line=''}
  line=line?joined:word;
 }
 lines.push(line);return lines;
}
// balanced: un testo che va a capo viene diviso in righe di lunghezza simile (niente parola sola sull'ultima riga)
function flow(g,text,width,max,limit,style,maxRows=Infinity,balanced=false){
 for(let size=max;size>=1;size--){
  font(g,size,style);const lines=[];
  for(const para of text.split('\n')){
   let rows=wrap(g,para,width);
   if(balanced&&rows.length>1){
    let lo=width*.45,hi=width;
    for(let n=0;n<12;n++){const mid=(lo+hi)/2;if(wrap(g,para,mid).length<=rows.length)hi=mid;else lo=mid}
    rows=wrap(g,para,hi);
   }
   lines.push(...rows);
  }
  const step=Math.ceil(size*1.25);
  if(lines.length<=maxRows&&lines.length*step<=limit&&lines.every(s=>g.measureText(s).width<=width))return {lines,size,step,h:lines.length*step,style};
 }
 return {lines:[text.replace(/\s+/g,' ')],size:1,step:2,h:2,style};
}
// Il nome del santo, su due righe se è lungo: non si spezza dopo «San» o «Santa» («Domani: San / Corrado Confalonieri»), ma nel punto buono più vicino
const TITOLO=/(^|\s)(San|Sant[aeio]|Beat[aeio])$/;
function santo(g,text,max){
 const b=flow(g,text,800,max,125,'700',2,true);
 if(b.lines.length<2||!TITOLO.test(b.lines[0]))return b;
 font(g,b.size,b.style);const p=text.split(' '),larga=r=>Math.max(...r.map(s=>g.measureText(s).width));
 const righe=p.slice(1).map((_,i)=>[p.slice(0,i+1).join(' '),p.slice(i+1).join(' ')]).filter(r=>!TITOLO.test(r[0])).sort((x,y)=>larga(x)-larga(y))[0];
 return righe&&larga(righe)<=800?{...b,lines:righe}:b;
}
function renderLines(g,block,y,color){font(g,block.size,block.style);g.fillStyle=color;block.lines.forEach((s,i)=>g.fillText(s,W/2,y+block.step*(i+.5)))}
function gradient(g,y,h,stops){const grad=g.createLinearGradient(0,y,0,y+h);stops.forEach(([at,c])=>grad.addColorStop(at,c));return grad}
function gold(g){const a=g.createLinearGradient(60,0,1020,0);['#A77529','#E8C97A','#B8862F','#F0DB96','#AD7D2E'].forEach((c,i)=>a.addColorStop(i/4,c));return a}
function rounded(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function plate(g,y,w,h,strong){
 const x=(W-w)/2;g.save();rounded(g,x,y,w,h,30);g.fillStyle=strong?'#FBF3DF':'rgba(251,243,223,.95)';g.shadowColor='#22130955';g.shadowBlur=15;g.shadowOffsetY=6;g.fill();g.shadowColor='transparent';g.strokeStyle=gold(g);g.lineWidth=3;g.stroke();rounded(g,x+8,y+8,w-16,h-16,23);g.strokeStyle='#b88d425e';g.lineWidth=1.6;g.stroke();g.restore();
}
function flourish(g,x,y,w){
 g.save();g.translate(x,y);g.scale(w/480,1);g.beginPath();g.moveTo(-240,9);g.bezierCurveTo(-145,-16,-68,-13,0,-1);g.bezierCurveTo(87,13,157,12,240,-12);g.bezierCurveTo(144,23,61,13,-1,4);g.bezierCurveTo(-110,-15,-177,-5,-240,9);g.fillStyle='#B8862F';g.fill();g.restore();
}
function pill(g,text,y,size,color,fill,family,width,weight='400'){
 font(g,size,weight,family);const w=Math.min(width,g.measureText(text).width+66);
 rounded(g,(W-w)/2,y-36,w,72,36);g.fillStyle=fill;g.fill();g.lineWidth=2;g.strokeStyle=gold(g);g.stroke();single(g,text,y,size,w-42,color,weight,family);
}
function landscape(g,night){
 g.fillStyle=gradient(g,0,H,night?[[0,'#101d3c'],[.47,'#526283'],[1,'#21313e']]:[[0,'#a1c9de'],[.43,'#ffe4b2'],[1,'#7c9164']]);g.fillRect(0,0,W,H);
 g.fillStyle=night?'#f8e6b1':'#fff0bb';g.beginPath();g.arc(794,702,56,0,Math.PI*2);g.fill();
 for(let i=0;i<4;i++){g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=8)g.lineTo(x,910+i*70+Math.sin(x/(134+i*31)+i)*36+Math.sin(x/260+i)*35);g.lineTo(W,H);g.fillStyle=(night?['#516078','#434f68','#34465b','#25384a']:['#c4b695','#a0aa8c','#80957c','#637d67'])[i];g.fill()}
}
// I fuochi di San Silvestro: scoppi d'oro, rossi e chiari nel cielo sopra i riquadri. Sempre uguali, così la cartolina non cambia riaprendola.
// Le misure si calcolano una volta sola: ogni scoppio ha i suoi raggi (angolo, lunghezza, spessore, punta) e le sue faville (dove, luce, grandezza).
export const SCOPPI=(()=>{
 let h=2027;const caso=()=>((h=Math.imul(h,1664525)+1013904223>>>0)/4294967296);
 return [[214,652,182,'255,205,105',46],[858,640,196,'255,118,92',48],[540,604,118,'255,238,196',36],[392,742,66,'255,160,196',22],[676,748,58,'150,214,255',20]].map(([x,y,r,c,n])=>{
  const raggi=[],faville=[];
  for(let i=0;i<n;i++)raggi.push([i/n*Math.PI*2+caso()*.09,r*(.7+caso()*.34),2.1+caso()*1.5,2.2+caso()*2.4]);
  for(let i=0;i<n*.8;i++)faville.push([caso()*Math.PI*2,r*caso()*.95,(.35+caso()*.5).toFixed(2),1+caso()*1.9]);
  return {x,y,r,c,raggi,faville};
 });
})();
// Uno scoppio aperto del tutto è quello della cartolina ferma; il video lo fa crescere e spegnere: apre = quanto sono lunghi i raggi (0-1),
// luce = quanto si vede, cuore = da dove cominciano le scie (0,24: quasi dal centro), punte = grandezza dei puntini in cima ai raggi.
export function scoppia(g,{x,y,r,c,raggi,faville},apre=1,luce=1,cuore=.24,punte=1){
 if(!(apre>0&&luce>0))return;
 const prima=g.globalAlpha;g.globalAlpha=prima*luce;
 const alone=g.createRadialGradient(x,y,0,x,y,r*1.25);alone.addColorStop(0,`rgba(${c},.34)`);alone.addColorStop(.45,`rgba(${c},.1)`);alone.addColorStop(1,`rgba(${c},0)`);
 g.fillStyle=alone;g.fillRect(x-r*1.3,y-r*1.3,r*2.6,r*2.6);
 for(const [a,lungo,spesso,punta] of raggi){
  const l=lungo*apre,cade=l*.16,x1=x+Math.cos(a)*l,y1=y+Math.sin(a)*l+cade,x0=x+Math.cos(a)*l*cuore,y0=y+Math.sin(a)*l*cuore;
  const scia=g.createLinearGradient(x0,y0,x1,y1);scia.addColorStop(0,`rgba(${c},0)`);scia.addColorStop(.7,`rgba(${c},.55)`);scia.addColorStop(1,`rgba(${c},.95)`);
  g.strokeStyle=scia;g.lineWidth=spesso;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x+Math.cos(a)*l*.66,y+Math.sin(a)*l*.62,x1,y1);g.stroke();
  g.fillStyle='rgba(255,250,232,.95)';g.beginPath();g.arc(x1,y1,punta*punte,0,Math.PI*2);g.fill();
 }
 for(const [a,lungo,chiara,grande] of faville){const l=lungo*apre;g.fillStyle=`rgba(${c},${chiara})`;g.beginPath();g.arc(x+Math.cos(a)*l,y+Math.sin(a)*l+l*.1,grande,0,Math.PI*2);g.fill()}
 g.globalAlpha=prima;
}
function fuochiInCielo(g){g.save();g.globalCompositeOperation='lighter';g.lineCap='round';for(const s of SCOPPI)scoppia(g,s);g.restore()}
// layout: {preset, blocchi}. «preset» è la disposizione dei riquadri (vedi DISPOSIZIONI); «blocchi» = {id: {dx, dy, s}} dice di quanto
// papà ha spostato a mano (in punti della cartolina, 1080×1920) e ingrandito ogni testo, partendo da dove lo mette la disposizione.
// mark: {scelto} disegna i contorni tratteggiati mentre si spostano i testi (mai nell'immagine da mandare).
// Dopo il disegno canvas._blocchi elenca i riquadri: {id, x, y, w, h} com'è ora e {bx, by, bw, bh} dov'è di suo.
// strato: lo usa il video (scena.js) per avere ogni parte su un foglio suo. Prima di ogni parte ('foto', con la cornice in cui è messa, 'veli',
// 'fuochi' e poi i riquadri, con le loro misure) gli si chiede la tela su cui disegnarla. Senza strato si disegna tutto sulla stessa tela, come sempre.
// velo: {alto, basso}, quanto velo in più vuole una foto scelta da papà (foto.js); img.inquadrata: l'ha già sistemata lui, non si ingrandisce da sola.
// gioco: {testo, disegna}, il biglietto nascosto nella foto (nascondi.js): disegna(g) lo mette insieme alla foto, il testo è la domanda in fondo alla cartolina.
export const BLOCCHI={saluto:'Saluto',data:'Data',meteo:'Meteo',fregio:'Disegno della festa',santo:'Santo',frase:'Frase',nato:'Oggi nasceva',dedica:'Dedica',firma:'Firma',gioco:'Domanda del gioco'};
export const DISPOSIZIONI={classica:'Classica: tutto in basso','alto':'Tutto in alto, foto libera in basso','frase-alto':'Frase in alto','nato-alto':'«Oggi nasceva» in alto',foglietti:'Foglietti appoggiati'};
export function drawPapa(canvas,{d,img,message,dedication='',signature='',contrast=false,layout={},mark=null,strato=null,velo:piu=null,gioco=null},meteoIcona){
 const tela=canvas.getContext('2d'),foglio=(parte,misure)=>{if(strato)g=strato(parte,misure)};
 let g=tela;const night=d.momento==='sera',t=cardWords(d);g.save();g.textAlign='center';g.textBaseline='middle';
 // Impagina dal basso: conserva prima i versi scritti, poi compatta i pannelli
 // soltanto se sottrarrebbero spazio al soggetto fotografico al centro.
 const sale=gioco?66:0,bottom=H-(signature?100+sale:gioco?106:70),verses=message.split('\n').length;
 let saint,poem,name,bio,poemH,saintH,bornH,bornGap,saintGap,saintPad,bornTop,start;
 for(let level=0;level<=12;level++){
  const factor=1-level*.026;
  saint=santo(g,t.saint,Math.round(61*factor));
  name=flow(g,t.name,884,Math.round(85*factor),110,'700',1);
  // mai sotto i 34 punti (con dedica e firma insieme scendeva a 28); su due righe solo se su una non ci sta, e allora divise a metà:
  // «cantante e attore cinematografico / italiano» lasciava una parola sola
  bio=flow(g,t.bio,888,Math.max(34,Math.round(40*factor)),107,'400',1);
  if(bio.size<34)bio=flow(g,t.bio,888,Math.max(34,Math.round(40*factor)),107,'400',2,true);
  const ceiling=Math.round(50*factor),room=Math.round(300*factor);
  poem=flow(g,message,906,ceiling,room,'italic 400',Infinity,true);
  if(verses>1&&poem.lines.length>verses){
   const unbroken=flow(g,message,906,ceiling,room,'italic 400',verses);
   if(unbroken.size>=34)poem=unbroken;
  }
  saintPad=27-level;bornTop=52-level;
  poemH=Math.max(149-level*2,poem.h+66-level*2.7);
  saintH=saint.h+saintPad*2;bornH=bornTop+name.h+(t.bio?bio.h+4:0)+19;
  bornGap=58-level;saintGap=34-level;
  start=bottom-(t.name?bornH+bornGap:0)-poemH-(t.saint?saintGap+saintH:0)-(dedication?92:0);
  if(start>=1080)break;
 }
 // Dove vanno i riquadri: di suo impilati dal basso (classica); le altre disposizioni portano in alto, sotto l'intestazione, tutto o una parte.
 const pre=Object.hasOwn(DISPOSIZIONI,layout?.preset)?layout.preset:'classica',top0=(t.weather?485:406)+46,Y={};
 const giu=ids=>{let end=bottom;for(const id of ids){
  if(id==='nato'&&t.name){Y.nato=end-bornH;end=Y.nato-bornGap}else if(id==='frase'){Y.frase=end-poemH;end=Y.frase-saintGap}
  else if(id==='santo'&&t.saint){Y.santo=end-saintH;end=Y.santo-20}else if(id==='dedica'&&dedication){Y.dedica=end-36;end=Y.dedica-56}}return end};
 const su=ids=>{let y=top0;ids.forEach((id,n)=>{
  if(id==='dedica'&&dedication){Y.dedica=y+36;y+=92}else if(id==='santo'&&t.saint){Y.santo=y;y+=saintH+saintGap}
  else if(id==='frase'){Y.frase=y;y+=poemH+bornGap}else if(id==='nato'&&t.name){Y.nato=y+(n?0:40);y=Y.nato+bornH+34}})};
 if(pre==='alto'){su(['dedica','santo','frase','nato']);start=H}
 else if(pre==='frase-alto'){su(['frase']);start=giu(['nato','santo','dedica'])}
 else if(pre==='nato-alto'){su(['nato']);start=giu(['frase','santo','dedica'])}
 else start=giu(['nato','frase','santo','dedica']);
 // nei «foglietti» i riquadri sono un filo più piccoli e appena ruotati, come biglietti appoggiati sulla foto
 const posa=pre==='foglietti'?{santo:{r:-.022,s:.93,dx:-30},frase:{r:.016,s:.95,dx:18},nato:{r:-.012,s:.95,dx:-10},dedica:{r:.02,s:.95,dx:24}}:{};
 // La foto si ingrandisce un poco dal basso quando i pannelli salgono, così il treno resta visibile sopra i riquadri.
 if(img){const zoom=img.inquadrata?1:Math.min(1.2,Math.max(1,(H-(start-25))/(H*.38))),k=Math.max(W/img.width,H/img.height)*zoom,w=img.width*k,h=img.height*k,x=(W-w)/2,y=zoom>1?H-h:(H-h)/2;foglio('foto',{cornice:{x,y,w,h}});g.drawImage(img,x,y,w,h)}else{foglio('foto');landscape(g,night)}
 gioco?.disegna?.(g);

 foglio('veli');
 // con il fregio della festa il velo scende più in basso, così il disegno resta pulito qualunque foto ci sia sotto
 const conFregio=d.fregio&&(pre==='classica'||pre==='foglietti'),velato=night?'rgba(10,18,44,':'rgba(255,250,240,',fine=conFregio?(t.weather?880:804):710;
 g.fillStyle=gradient(g,0,fine,(conFregio?[[0,.9],[.5,.8],[.8,.62],[1,0]]:[[0,night?.86:.9],[.56,night?.69:.74],[1,0]]).map(([a,b])=>[a,velato+(b?b+(1-b)*(piu?.alto||0):0)+')']));g.fillRect(0,0,W,fine);
 g.fillStyle=gradient(g,980,940,[[0,'rgba(0,0,0,0)'],[1,`rgba(0,0,0,${.28+(piu?.basso||0)})`]]);g.fillRect(0,980,W,940);
 if(d.fuochi){foglio('fuochi');fuochiInCielo(g)}
 // Ogni testo è un blocco: senza layout resta dov'è sempre stato, altrimenti si sposta e si ingrandisce attorno al proprio centro.
 const boxes=[];
 const blocco=(id,x,y,w,h,draw)=>{
  const o=layout?.blocchi?.[id]||{},q=posa[id]||{},dx=(+o.dx||0)+(q.dx||0),dy=+o.dy||0,cx=x+w/2,cy=y+h/2;
  const s=Math.max(.6,Math.min(1.6,(W-24)/w,(H-24)/h,(+o.s||1)*(q.s||1)));      // ingrandito mai oltre i bordi della cartolina
  foglio(id,{x:cx+dx-w*s/2,y:cy+dy-h*s/2,w:w*s,h:h*s,r:q.r||0});g.save();g.translate(cx+dx,cy+dy);if(q.r)g.rotate(q.r);g.scale(s,s);g.translate(-cx,-cy);draw(Math.abs(+o.dx||0)+Math.abs(dy)>24);g.restore();
  boxes.push({id,x:cx+dx-w*s/2,y:cy+dy-h*s/2,w:w*s,h:h*s,bx:x,by:y,bw:w,bh:h});
 };
 // un testo senza riquadro (saluto, data, firma) portato fuori dal suo velo si legge male: gli si mette dietro un velo suo
 const velo=(x,y,w,h)=>{rounded(g,x,y,w,h,34);g.fillStyle=night?'rgba(10,18,44,.66)':'rgba(255,250,240,.78)';g.fill()};
 blocco('saluto',90,64,900,252,moved=>{if(moved)velo(96,70,888,240);g.save();g.shadowColor=night?'#08122e':'#fffcf0';g.shadowBlur=8;single(g,d.saluto,183,210,900,night?light:red,'400',script);g.restore();flourish(g,540,290,520)});
 blocco('data',58,322,964,84,moved=>{if(moved)velo(70,324,940,80);single(g,t.date,364,62,963,night?light:ink,'700')});
 if(t.weather){font(g,38,'italic 600');const width=Math.min(978,g.measureText(t.weather).width+112),x=(W-width)/2;
  blocco('meteo',x,416,width,69,()=>{rounded(g,x,416,width,69,34);g.fillStyle=night?'rgba(15,27,61,.87)':'rgba(251,243,223,.92)';g.fill();meteoIcona(g,t.forecast.codice,x+19,425,48,night);g.save();g.translate(23,0);single(g,t.weather,451,38,width-92,night?light:ink,'italic 600');g.restore()})}
 // nei giorni di festa, fra l'intestazione e la foto, il fregio dorato (fregi.js); con i testi portati in alto non c'è posto e non si mette
 if(conFregio){const y=t.weather?500:424;blocco('fregio',130,y,820,230,()=>{g.translate(540,y+115);d.fregio(g)})}
 if(t.name){
  const y=Y.nato;
  blocco('nato',60,y-38,960,bornH+38,()=>{plate(g,y,960,bornH,contrast);pill(g,'Oggi nasceva',y,44,'#fff9e6','#96651f',lora,420,'600');renderLines(g,name,y+bornTop,red);if(t.bio)renderLines(g,bio,y+bornTop+4+name.h,ink)});
 }
 const poemY=Y.frase;
 // nessun titolo sopra la frase (niente «Aforisma», «Proverbio»…): solo il ricciolo dorato
 blocco('frase',60,poemY,960,poemH,()=>{plate(g,poemY,960,poemH,contrast);flourish(g,540,poemY+22,130);renderLines(g,poem,poemY+(poemH-poem.h)/2+7,ink)});
 if(t.saint){const sw=Math.max(460,Math.min(920,Math.max(...saint.lines.map(s=>{font(g,saint.size,'700');return g.measureText(s).width}))+120)),y=Y.santo;
  blocco('santo',(W-sw)/2,y,sw,saintH,()=>{plate(g,y,sw,saintH,contrast);renderLines(g,saint,y+saintPad+2,ink)})}
 if(dedication){const y=Y.dedica;blocco('dedica',80,y-38,920,76,()=>pill(g,dedication,y,53,red,'#fbf3df',script,920))}
 if(signature)blocco('firma',80,H-88-sale,920,78,moved=>{if(moved)velo(90,H-86-sale,900,74);g.save();g.shadowColor=moved&&!night?'transparent':'#19130e';g.shadowBlur=7;g.shadowOffsetY=2;single(g,'— '+signature,H-49-sale,44,920,moved&&!night?ink:light,'400',script);g.restore()});
 if(gioco){font(g,36,'italic 600');const w=Math.min(960,g.measureText(gioco.testo).width+64),x=(W-w)/2;blocco('gioco',x,H-78,w,60,()=>{rounded(g,x,H-78,w,60,30);g.fillStyle='rgba(35,21,13,.72)';g.fill();g.lineWidth=2;g.strokeStyle=gold(g);g.stroke();single(g,gioco.testo,H-47,36,w-44,light,'italic 600')})}
 g=tela;
 if(mark){
  g.save();g.strokeStyle='#ffd35c';g.shadowColor='#0009';g.shadowBlur=6;
  for(const b of boxes){const on=b.id===mark.scelto;g.setLineDash(on?[]:[16,14]);g.lineWidth=on?7:3;g.globalAlpha=on?1:.75;rounded(g,b.x-7,b.y-7,b.w+14,b.h+14,24);g.stroke()}
  g.restore();
 }
 canvas._blocchi=boxes;
 g.restore();
}
