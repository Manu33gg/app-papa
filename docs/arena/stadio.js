// Veduta a volo d’uccello. La geometria resta stabile quando cambia la finestra.
export function drawStadium(canvas) {
  const box=canvas.getBoundingClientRect();
  if(!box.width||!box.height)return;
  const scale=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(box.width*scale);
  canvas.height=Math.round(box.height*scale);
  const g=canvas.getContext('2d');
  if(!g)return;
  g.scale(scale,scale);
  const w=box.width,h=box.height;
  const unit=Math.min(w/810,h/327);
  g.translate(w*.57,h*.57);g.scale(unit,unit);
  const disc=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()};
  const ellipse=(rx,ry,c,y=0)=>{g.beginPath();g.ellipse(0,y,rx,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill()};
  const ring=(rx,ry,c,line=1,y=0)=>{g.beginPath();g.ellipse(0,y,rx,ry,0,0,Math.PI*2);g.strokeStyle=c;g.lineWidth=line;g.stroke()};
  const line=(x,y,x2,y2,c,t)=>{g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.strokeStyle=c;g.lineWidth=t;g.stroke()};
  let seed=315;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.save();g.rotate(-.16);
  // Quartiere e viali intorno allo stadio.
  for(let i=0;i<175;i++){const x=rand()*1100-550,y=rand()*520-260;
    g.fillStyle=['#213337','#1a2c30','#263839'][i%3];g.fillRect(x,y,5+rand()*25,2+rand()*8)}
  for(let i=0;i<5;i++){ring(336+i*12,124+i*5,'#52706c3d',1.2,17)}
  ellipse(337,125,'#071115',21);ellipse(329,121,'#2b4240',14);
  for(let i=0;i<72;i++){const a=i*Math.PI/36;line(Math.cos(a)*327,Math.sin(a)*118+6,Math.cos(a)*327,Math.sin(a)*118+21,'#71918a83',2)}
  ellipse(330,120,'#71867b',3);ellipse(327,118,'#263b3c');ring(325,117,'#b3c5a5',1.5);
  for(let i=0;i<22;i++)ring(319-i*2.7,113-i*1.63,i%4===0?'#889a85':'#425d55',i%4===0?1.5:1);
  for(let i=0;i<4200;i++){const a=rand()*Math.PI*2,n=rand();const x=Math.cos(a)*(263+n*55),y=Math.sin(a)*(77+n*35);g.fillStyle=['#a1a78e','#e7deae','#82a496','#dae889','#78a9ad'][i%5];g.globalAlpha=.15+rand()*.57;g.fillRect(x,y,1+rand()*1.7,.8)}
  g.globalAlpha=1;
  for(let i=0;i<52;i++){const a=i*Math.PI/26;line(Math.cos(a)*264,Math.sin(a)*78,Math.cos(a)*319,Math.sin(a)*113,'#152c2c',2)}
  ellipse(260,76,'#152f30');ring(258,75,'#bad29b',1.3);
  ellipse(246,67,'#455950');for(let i=0;i<4;i++)ring(246-i*3.2,67-i*1.9,'#a4ad7e',.8);
  ellipse(231,58,'#376b44');
  // Campo proiettato sul piano di gioco.
  g.save();g.scale(1,.48);
  const field=g.createLinearGradient(-165,-65,170,75);field.addColorStop(0,'#537d42');field.addColorStop(1,'#294c39');
  g.fillStyle=field;g.fillRect(-169,-71,338,142);
  for(let i=0;i<10;i+=2){g.fillStyle='#b8d36d24';g.fillRect(-169+i*33.8,-71,33.8,142)}
  g.strokeStyle='#e2edbe';g.lineWidth=1.6;g.strokeRect(-167,-69,334,138);line(0,-69,0,69,'#e2edbe',1.6);ring(21,21,'#e2edbe',1.6);disc(0,0,2,'#e2edbe');
  for(const s of [-1,1]){g.strokeRect(s<0?-167:124,-37,43,74);g.strokeRect(s<0?-167:151,-16,16,32);disc(s*140,0,2,'#e2edbe')}g.restore();g.restore();
  function lights(x,y,dir){g.save();g.translate(x,y);
    const glow=g.createRadialGradient(0,0,0,0,0,65);glow.addColorStop(0,'#e2f9be62');glow.addColorStop(.21,'#c7eec22f');glow.addColorStop(1,'#b5efc000');g.fillStyle=glow;g.fillRect(-65,-65,130,130);
    const beam=g.createLinearGradient(0,0,dir*125,118);beam.addColorStop(0,'#d7f0c44a');beam.addColorStop(1,'#e0f6c300');
    g.beginPath();g.moveTo(-14,-1);g.lineTo(15,0);g.lineTo(dir*83+80,130);g.lineTo(dir*83-42,130);g.closePath();g.fillStyle=beam;g.fill();
    line(-2,3,2,63,'#7b9992',2);line(2,3,5,63,'#556e68',1.2);
    g.rotate(-.18);g.fillStyle='#758983';g.fillRect(-15,-4,30,7);for(let n=0;n<6;n++){disc(n*5.2-13,-1,1.9,'#f3ffd9');disc(n*5.2-13,1.8,1.3,'#ecf5cc')}g.restore()}
  lights(-270,-74,1);lights(167,-141,-1);lights(298,-41,-1);lights(-195,60,1);
}