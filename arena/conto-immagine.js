// «Manda com'è andata»: il conto di papà diventa un'immagine per WhatsApp (1080×1350), con lo stile delle altre. Si carica solo quando tocca il tasto:
// l'immagine nasce sul telefono e va soltanto dove la manda lui.
import {date,money,pct,format,articolo} from './dati.js';
import {W,H,round,wrap,fit,foglio,manda} from './condividi.js';

const M=64,OUTFIT='Outfit, sans-serif',SANS='"Plus Jakarta Sans", sans-serif',MONO='"JetBrains Mono", monospace',POSTI=['','Primo','Secondo','Terzo','Quarto','Quinto','Sesto','Settimo'],QUANTI=['','uno','due','tre','quattro','cinque','sei','sette'];
const elenco=x=>x.length<2?x.join(''):x.slice(0,-1).join(', ')+' e '+x.at(-1),segno=v=>v>=.005?'#7ef7c2':v<=-.005?'#ff9c9c':'#cbd5e1';
/** «Secondo su sei: davanti c'è solo Gemini.» Vale per chi manda e per chi riceve. */
export function inParole(righe){
 const io=righe.find(r=>r.tu),sopra=righe.filter(r=>r.pct>io.pct+.005),n=righe.length;
 if(n<2)return 'La corsa è appena cominciata.';if(!sopra.length)return 'Davanti a tutte le AI e all’indice!';if(sopra.length===n-1)return 'Per ora le AI e l’indice sono davanti.';
 return POSTI[sopra.length+1]+' su '+QUANTI[n]+': davanti '+(sopra.length===1?'c’è solo ':'ci sono ')+elenco(sopra.map(r=>r.indice?'l’indice':r.nome))+'.';
}
/** Le linee della corsa, tutte da zero; quella di papà è d'oro e sta sopra le altre. */
function linee(g,righe,x,y,w,hh){
 const giorni=[...new Set(righe.flatMap(r=>r.curva.map(p=>p[0])))].sort(),valori=righe.map(r=>{const m=new Map(r.curva);let v=null;return giorni.map(d=>{if(m.has(d))v=m.get(d);return v===null?null:(v/r.curva[0][1]-1)*100})});
 let lo=0,hi=0;for(const v of valori)for(const p of v)if(p!==null){lo=Math.min(lo,p);hi=Math.max(hi,p)}const aria=Math.max(.2,(hi-lo)*.08);lo-=aria;hi+=aria;
 const px=i=>x+18+(giorni.length<2?.5:i/(giorni.length-1))*(w-36),py=v=>y+18+(hi-v)/(hi-lo)*(hh-36);
 round(g,x,y,w,hh,24);g.fillStyle='#080e1a';g.fill();g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,.09)';g.stroke();
 g.setLineDash([4,8]);g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.moveTo(x+18,py(0));g.lineTo(x+w-18,py(0));g.stroke();g.setLineDash([]);
 g.lineJoin=g.lineCap='round';
 for(const i of righe.map((_,i)=>i).sort((a,b)=>!!righe[a].tu-!!righe[b].tu)){
  const r=righe[i],col=r.indice?'#cbd5e1':r.colore;g.strokeStyle=col;g.lineWidth=r.tu?9:4.5;g.setLineDash(r.indice?[14,10]:[]);g.beginPath();let su=false,ultimo=null;
  valori[i].forEach((v,k)=>{if(v===null)return;su?g.lineTo(px(k),py(v)):g.moveTo(px(k),py(v));su=true;ultimo=[px(k),py(v)]});g.stroke();g.setLineDash([]);
  if(ultimo){g.fillStyle=col;g.beginPath();g.arc(...ultimo,r.tu?13:8,0,7);g.fill()}
 }
}
/** righe: [{nome, tu, indice, pct, curva, colore}], dal primo all'ultimo. */
export async function disegnaConto({nome,valore,capitale,dal,al,righe}){
 const {c,g}=await foglio(),testo=(t,x,y,font,colore,lato='left')=>{g.wordSpacing=font.endsWith(SANS)?'3px':'0px';g.font=font;g.fillStyle=colore;g.textAlign=lato;g.fillText(t,x,y);g.textAlign='left'};let y=92;
 g.textBaseline='alphabetic';testo('ARENA AI · FUORI GARA',M,y,'700 28px '+SANS,'#f5b942');testo(date(al,'long').toLowerCase(),W-M,y,'500 28px '+SANS,'#bcc8dc','right');
 y+=78;const titolo=nome?'Il conto di '+nome:'Il mio conto';let px=64;do g.font='800 '+px+'px '+OUTFIT;while(g.measureText(titolo).width>W-2*M&&(px-=2)>40);testo(fit(g,titolo,W-2*M),M,y,g.font,'#f5f8fd');
 y+=48;testo(format(capitale,0)+' € finti contro le AI, '+articolo('dal',date(dal,'day'))+'.',M,y,'500 30px '+SANS,'#bcc8dc');
 y+=112;const cifra=money(valore,'EUR'),p=(valore/capitale-1)*100;testo(cifra,M,y,'700 80px '+MONO,'#f5b942');testo(pct(p),W-M,y,'700 52px '+MONO,segno(p),'right');
 g.font='700 38px '+OUTFIT;const frase=wrap(g,inParole(righe),W-2*M-64,2),alto=frase.length*48+44;y+=34;
 round(g,M,y,W-2*M,alto,24);g.fillStyle='rgba(245,185,66,.12)';g.fill();g.lineWidth=2;g.strokeStyle='rgba(245,185,66,.45)';g.stroke();frase.forEach((t,i)=>testo(t,M+32,y+58+i*48,'700 38px '+OUTFIT,'#f5f8fd'));y+=alto+22;
 // la classifica in due colonne, poi le linee in tutto lo spazio che resta
 const colonne=2,alte=Math.ceil(righe.length/colonne),rowH=72,spazio=12,larga=(W-2*M-spazio)/colonne,fine=H-122-alte*(rowH+spazio);
 linee(g,righe,M,y,W-2*M,fine-y-10);y=fine+4;
 righe.forEach((r,i)=>{
  const x=M+Math.floor(i/alte)*(larga+spazio),yy=y+i%alte*(rowH+spazio),posto=1+righe.filter(q=>q.pct>r.pct+.005).length;
  round(g,x,yy,larga,rowH,18);g.fillStyle=r.tu?'rgba(245,185,66,.18)':'#111b2e';g.fill();g.lineWidth=r.tu?3:1.5;g.strokeStyle=r.tu?'#f5b942':'rgba(255,255,255,.09)';g.stroke();
  testo(String(posto),x+38,yy+48,'800 34px '+OUTFIT,r.tu?'#f5b942':'#bcc8dc','center');g.fillStyle=r.indice?'#cbd5e1':r.colore;g.beginPath();g.arc(x+80,yy+36,9,0,7);g.fill();
  g.font='700 34px '+OUTFIT;testo(fit(g,r.tu?nome||'Io':r.nome,190),x+102,yy+48,'700 34px '+OUTFIT,'#f5f8fd');testo(pct(r.pct),x+larga-20,yy+47,'700 30px '+MONO,segno(r.pct),'right');
 });
 g.fillStyle='rgba(245,185,66,.9)';g.fillRect(M,H-92,W-2*M,2);g.font='600 26px '+SANS;testo(fit(g,'Soldi finti, prezzi veri di Borsa Italiana. Non è consulenza finanziaria.',W-2*M),M,H-50,'600 26px '+SANS,'#f3ead3');
 return c;
}
/** Disegna e manda (o salva) l'immagine; say() mostra un messaggio breve. */
export async function mandaConto(dati,say){await manda(await disegnaConto(dati),'arena-conto-'+dati.al+'.png',dati.nome?'Il conto di '+dati.nome:'Il mio conto',say,'Immagine del conto scaricata.')}
