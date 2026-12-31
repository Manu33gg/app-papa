// «Manda il risultato»: la giornata di «Tu contro le AI» diventa un'immagine per WhatsApp (1080×1350), con lo stile della classifica.
// Si carica solo quando papà tocca il tasto. Il nome è «Tu», oppure quello che ha scritto lui.
import {date} from './dati.js';
import {W,H,round,wrap,fit,foglio,manda} from './condividi.js';

const M=64,OUTFIT='Outfit, sans-serif',SANS='"Plus Jakarta Sans", sans-serif';
const parte=x=>x?.[1]?x[0]/x[1]:-1,conto=x=>x?.[1]?x[0]+' su '+x[1]:'—';

/** righe: [{nome, colore, oggi: [giuste, contate], sempre: […], tu}], già in ordine. */
export async function disegnaRisultato({per,nome,frase,righe,serie,meglio}){
 const {c,g}=await foglio(),testo=(t,x,y,font,colore,lato='left')=>{g.wordSpacing=font.endsWith(SANS)?'3px':'0px';g.font=font;g.fillStyle=colore;g.textAlign=lato;g.fillText(t,x,y);g.textAlign='left'};let y=92;
 g.textBaseline='alphabetic';testo('ARENA AI · TESTA A TESTA',M,y,'700 28px '+SANS,'#f5b942');testo(date(per,'long').toLowerCase(),W-M,y,'500 28px '+SANS,'#bcc8dc','right');
 y+=78;const titolo=(nome||'Tu')+' contro le AI';let px=64;do g.font='800 '+px+'px '+OUTFIT;while(g.measureText(titolo).width>W-2*M&&(px-=2)>40);testo(fit(g,titolo,W-2*M),M,y,g.font,'#f5f8fd');      // con un nome lungo il titolo si rimpicciolisce
 y+=50;testo('Azioni di Milano, una domanda sola: sale o scende?',M,y,'500 30px '+SANS,'#bcc8dc');
 // la frase del giorno, nel riquadro: verde se ha battuto qualcuno, d'oro negli altri casi
 g.font='700 40px '+OUTFIT;const linee=wrap(g,frase,W-2*M-64,2),alto=linee.length*50+48,verde=/battuto|tutte!/.test(frase);y+=32;
 round(g,M,y,W-2*M,alto,24);g.fillStyle=verde?'rgba(46,229,157,.12)':'rgba(245,185,66,.12)';g.fill();g.lineWidth=2;g.strokeStyle=verde?'rgba(46,229,157,.45)':'rgba(245,185,66,.45)';g.stroke();
 linee.forEach((t,i)=>testo(t,M+32,y+62+i*50,'700 40px '+OUTFIT,'#f5f8fd'));y+=alto+28;
 // una riga per ognuno: posto, nome, un quadretto per azione, quante ne ha prese
 const sotto=[serie>1?serie+' giorni di gioco di fila':'',meglio?'giorno migliore '+conto(meglio.conto):''].filter(Boolean).join('  ·  '),fine=H-118-(sotto?56:0),spazio=14,rowH=Math.min(150,Math.floor((fine-y-spazio*(righe.length-1))/righe.length));
 for(const r of righe){
  const posto=1+righe.filter(x=>parte(x.oggi)>parte(r.oggi)).length,medaglia=[['#ffe08a','#e29d20'],['#f1f5f9','#94a3b8'],['#f0b688','#b56a36']][posto-1],by=y+(rowH-68)/2,bx=M+32,nx=bx+96,meta=y+rowH/2;
  round(g,M,y,W-2*M,rowH,20);g.fillStyle=r.tu?'rgba(245,185,66,.16)':'#111b2e';g.fill();g.lineWidth=r.tu?3:1.5;g.strokeStyle=r.tu?'#f5b942':'rgba(255,255,255,.09)';g.stroke();
  g.save();round(g,M,y,W-2*M,rowH,20);g.clip();g.fillStyle=r.colore;g.fillRect(M,y,10,rowH);g.restore();
  round(g,bx,by,68,68,16);if(medaglia&&parte(r.oggi)>0){const oro=g.createLinearGradient(bx,by,bx+68,by+68);oro.addColorStop(0,medaglia[0]);oro.addColorStop(1,medaglia[1]);g.fillStyle=oro}else g.fillStyle='rgba(255,255,255,.08)';g.fill();
  testo(parte(r.oggi)<0?'–':String(posto),bx+34,by+47,'800 36px '+OUTFIT,medaglia&&parte(r.oggi)>0?'#090d16':'#f5f8fd','center');
  g.font='700 50px '+OUTFIT;testo(fit(g,r.nome,450),nx,meta-3,'700 50px '+OUTFIT,'#f5f8fd');
  for(let i=0;i<(r.oggi?.[1]||0);i++){round(g,nx+i*36,meta+20,26,26,7);if(i<r.oggi[0]){g.fillStyle='#2ee59d';g.fill()}else{g.lineWidth=2.5;g.strokeStyle='rgba(203,213,225,.45)';g.stroke()}}
  testo(conto(r.oggi),W-M-32,meta+4,'800 58px '+OUTFIT,r.tu?'#f5b942':'#f5f8fd','right');testo('dall’inizio '+conto(r.sempre),W-M-32,meta+46,'500 27px '+SANS,'#bcc8dc','right');
  y+=rowH+spazio;
 }
 if(sotto)testo(fit(g,sotto.charAt(0).toUpperCase()+sotto.slice(1),W-2*M),M,y+38,'700 30px '+SANS,'#f5b942');
 g.fillStyle='rgba(245,185,66,.9)';g.fillRect(M,H-92,W-2*M,2);g.font='600 26px '+SANS;
 testo(fit(g,'È solo un gioco, con prezzi veri. Non è consulenza finanziaria.',W-2*M),M,H-50,'600 26px '+SANS,'#f3ead3');
 return c;
}

/** Disegna e manda (o salva) il risultato; say() mostra un messaggio breve. */
export async function mandaRisultato(dati,say){
 await manda(await disegnaRisultato(dati),'arena-tu-'+dati.per+'.png',(dati.nome||'Tu')+' contro le AI',say,'Immagine del risultato scaricata.');
}
