// La foto del plastico da mandare agli amici: 1080×1350, con il passe-partout, il titolo, il giorno e il nome dell'ultimo pezzo. Parte per la stessa strada della cartolina.
export const LARGA=1080,ALTA=1350;
const FOTO={x:58,y:58,w:964,h:968,r:14},CARTA='#faf8f1',VERDE='#204e42',MATTONE='#93452d',ORO='#c39a4e',INCHIOSTRO='#243e38';

/** I caratteri della cornice: se non arrivano in due secondi si usa quello che c'è. */
export const caratteri=()=>Promise.race([Promise.all(['400 96px Playball','600 36px Lora','italic 600 40px Lora'].map(f=>document.fonts.load(f).catch(()=>{}))),new Promise(r=>setTimeout(r,2000))]);
/** Scrive una riga al centro; se è troppo larga la rimpicciolisce. */
export function scriviAlCentro(g,testo,x,y,stile,misura,famiglia,larga){
 let m=misura;g.textAlign='center';g.textBaseline='alphabetic';for(;m>14;m-=1){g.font=stile+' '+m+'px '+famiglia;if(g.measureText(testo).width<=larga)break}g.fillText(testo,x,y);
}
/** Un trenino e il suo binario, larghi quanto si vuole: lo stesso disegno della riga sotto la cartolina. x, y: il centro del binario; vuoto: quanto binario si nasconde ai lati del treno. */
export function binario(g,x,y,largo,vuoto=66){
 g.save();g.translate(x,y);g.strokeStyle=ORO;g.lineCap='round';g.lineWidth=3;const m=largo/2,k=vuoto;
 for(const s of [-1,1]){g.beginPath();g.moveTo(s*k,0);g.lineTo(s*m,0);g.stroke();for(let i=k+10;i<m-6;i+=20){g.beginPath();g.moveTo(s*i,0);g.lineTo(s*i,9);g.stroke()}}
 // la locomotiva: caldaia, duomo, camino, cabina, ruote
 g.fillStyle=VERDE;g.beginPath();g.roundRect(-20,-30,56,20,8);g.rect(-44,-46,30,36);g.rect(-50,-51,42,7);g.rect(18,-46,9,18);g.rect(14,-49,17,5);g.roundRect(-4,-37,13,9,4);g.rect(-46,-12,88,6);g.fill();
 g.fillStyle=CARTA;g.beginPath();g.rect(-37,-39,16,12);g.fill();
 for(const [rx,r] of [[-32,10],[-8,10],[16,10],[35,6]]){g.fillStyle=MATTONE;g.beginPath();g.arc(rx,-r+1,r,0,7);g.fill();g.fillStyle=CARTA;g.beginPath();g.arc(rx,-r+1,r*.34,0,7);g.fill()}
 g.fillStyle='#b9c2b8';for(const [fx,fy,fr] of [[25,-57,4],[33,-63,6]]){g.beginPath();g.arc(fx,fy,fr,0,7);g.fill()}
 g.restore();
}
/** Il passe-partout attorno a una finestra: carta, filo d'oro, smusso. */
export function passepartout(g,W,H,{x,y,w,h,r}){
 g.fillStyle=CARTA;g.fillRect(0,0,W,H);const luce=g.createRadialGradient(W/2,H*.08,0,W/2,H*.08,W*.8);luce.addColorStop(0,'#efe5cc');luce.addColorStop(1,'#faf8f100');g.fillStyle=luce;g.fillRect(0,0,W,H);
 g.strokeStyle=ORO;g.lineWidth=3;g.beginPath();g.roundRect(W*.02,W*.02,W*.96,H-W*.04,18);g.stroke();
 g.save();g.shadowColor='#3b2a1b66';g.shadowBlur=24;g.shadowOffsetY=6;g.fillStyle='#fffdf6';g.beginPath();g.roundRect(x-9,y-9,w+18,h+18,r+7);g.fill();g.restore();
 g.strokeStyle='#d9cfb4';g.lineWidth=2;g.beginPath();g.roundRect(x-9,y-9,w+18,h+18,r+7);g.stroke();
}

/** Di sera la scena è quasi buia: sullo schermo va bene, in una chat piccola non si vedrebbe. Si schiarisce quanto serve, mai di giorno. */
export function schiarita(tela){
 const c=document.createElement('canvas');c.width=c.height=24;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(tela,tela.width*.12,tela.height*.2,tela.width*.76,tela.height*.68,0,0,24,24);
 const d=g.getImageData(0,0,24,24).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;const media=s/576;return media>54?'none':'brightness('+Math.min(1.75,54/Math.max(8,media)).toFixed(2)+')';
}
/** Disegna la foto. palco: la scena di adesso, con l'inquadratura che ha scelto papà. Restituisce una tela 1080×1350. */
export async function fotografia(palco,{titolo,giorno,conto,ultimo}){
 await caratteri();
 const c=document.createElement('canvas');c.width=LARGA;c.height=ALTA;const g=c.getContext('2d');passepartout(g,LARGA,ALTA,FOTO);
 await palco.conMisura(FOTO.w/2,FOTO.h/2,2,({tela,secondi,disegna})=>{disegna(secondi);g.save();g.beginPath();g.roundRect(FOTO.x,FOTO.y,FOTO.w,FOTO.h,FOTO.r);g.clip();g.filter=schiarita(tela);g.drawImage(tela,FOTO.x,FOTO.y,FOTO.w,FOTO.h);g.restore()});
 g.strokeStyle='#00000030';g.lineWidth=2;g.beginPath();g.roundRect(FOTO.x+1,FOTO.y+1,FOTO.w-2,FOTO.h-2,FOTO.r);g.stroke();
 const x=LARGA/2;g.fillStyle=VERDE;scriviAlCentro(g,titolo,x,1124,'400',92,'Playball,Lora,serif',940);binario(g,x,1209,560);
 g.fillStyle=INCHIOSTRO;scriviAlCentro(g,giorno+(conto?' · '+conto:''),x,1257,'600',34,'Lora,Georgia,serif',940);
 if(ultimo){g.fillStyle=MATTONE;scriviAlCentro(g,ultimo,x,1304,'italic 600',35,'Lora,Georgia,serif',940)}
 return c;
}

/**
 * Manda (o salva) la foto. Nelle APK passa dal telefono, come la cartolina; nel browser apre la condivisione; dove non c'è, la scarica.
 * Restituisce 'mandata', 'salvata', 'annullata' o 'errore'.
 */
export async function manda(tela,nome,scarica){
 if(window.Android&&typeof Android.shareImage==='function'){
  const esito=Android.shareImage(tela.toDataURL('image/png').split(',')[1],nome,'');return esito&&!/^(errore|error|annullat|cancel|false)/i.test(String(esito))?'mandata':'errore';
 }
 const blob=await new Promise((si,no)=>tela.toBlob(b=>b?si(b):no(Error('foto vuota')),'image/png'));return mandaFile(new File([blob],nome,{type:'image/png'}),scarica);
}
export async function mandaFile(file,scarica){
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return 'mandata'}catch(e){if(e.name==='AbortError')return 'annullata'}}
 scarica(file,file.name);return 'salvata';
}
