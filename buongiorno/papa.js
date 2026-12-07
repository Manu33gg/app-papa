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
export function drawPapa(canvas,{d,img,message,dedication='',signature='',contrast=false},meteoIcona){
 const g=canvas.getContext('2d'),night=d.momento==='sera',t=cardWords(d);g.save();g.textAlign='center';g.textBaseline='middle';
 // Impagina dal basso: conserva prima i versi scritti, poi compatta i pannelli
 // soltanto se sottrarrebbero spazio al soggetto fotografico al centro.
 const bottom=H-(signature?100:70),verses=message.split('\n').length;
 let saint,poem,name,bio,poemH,saintH,bornH,bornGap,saintGap,saintPad,bornTop,start;
 for(let level=0;level<=12;level++){
  const factor=1-level*.026;
  saint=flow(g,t.saint,800,Math.round(61*factor),125,'700',2);
  name=flow(g,t.name,884,Math.round(85*factor),110,'700',1);
  bio=flow(g,t.bio,888,Math.round(40*factor),107,'400',2);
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
 // La foto si ingrandisce un poco dal basso quando i pannelli salgono, così il treno resta visibile sopra i riquadri.
 if(img){const zoom=Math.min(1.2,Math.max(1,(H-(start-25))/(H*.38))),k=Math.max(W/img.width,H/img.height)*zoom,w=img.width*k,h=img.height*k;g.drawImage(img,(W-w)/2,zoom>1?H-h:(H-h)/2,w,h)}else landscape(g,night);

 g.fillStyle=gradient(g,0,710,[[0,night?'rgba(10,18,44,.86)':'rgba(255,250,240,.9)'],[.56,night?'rgba(10,18,44,.69)':'rgba(255,250,240,.74)'],[1,night?'rgba(10,18,44,0)':'rgba(255,250,240,0)']]);g.fillRect(0,0,W,710);
 g.fillStyle=gradient(g,980,940,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.28)']]);g.fillRect(0,980,W,940);
 g.save();g.shadowColor=night?'#08122e':'#fffcf0';g.shadowBlur=8;single(g,d.saluto,183,210,900,night?light:red,'400',script);g.restore();flourish(g,540,290,520);
 single(g,t.date,364,62,963,night?light:ink,'700');
 if(t.weather){font(g,38,'italic 600');const width=Math.min(978,g.measureText(t.weather).width+112),x=(W-width)/2;rounded(g,x,416,width,69,34);g.fillStyle=night?'rgba(15,27,61,.87)':'rgba(251,243,223,.92)';g.fill();meteoIcona(g,t.forecast.codice,x+19,425,48,night);g.save();g.translate(23,0);single(g,t.weather,451,38,width-92,night?light:ink,'italic 600');g.restore()}
 let end=bottom;
 if(t.name){
  const y=end-bornH;plate(g,y,960,bornH,contrast);
  pill(g,'Oggi nasceva',y,44,'#fff9e6','#96651f',lora,420,'600');
  renderLines(g,name,y+bornTop,red);if(t.bio)renderLines(g,bio,y+bornTop+4+name.h,ink);end=y-bornGap;
 }
 const poemY=end-poemH;plate(g,poemY,960,poemH,contrast);
 // nessun titolo sopra la frase (niente «Aforisma», «Proverbio»…): solo il ricciolo dorato
 flourish(g,540,poemY+22,130);
 renderLines(g,poem,poemY+(poemH-poem.h)/2+7,ink);end=poemY-saintGap;
 if(t.saint){const sw=Math.max(460,Math.min(920,Math.max(...saint.lines.map(s=>{font(g,saint.size,'700');return g.measureText(s).width}))+120));const y=end-saintH;plate(g,y,sw,saintH,contrast);renderLines(g,saint,y+saintPad+2,ink);end=y-20}
 if(dedication)pill(g,dedication,end-36,53,red,'#fbf3df',script,920);
 if(signature){g.save();g.shadowColor='#19130e';g.shadowBlur=7;g.shadowOffsetY=2;single(g,'— '+signature,H-49,44,920,light,'400',script);g.restore()}
 g.restore();
}