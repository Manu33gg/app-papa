// «Al bar» come immagine 1080×1350 per WhatsApp: la scena, chi offre e tutte le battute. Si disegna solo quando papà tocca «Manda».
import {W,H,round,wrap,foglio,manda} from '../condividi.js';
import {caricaDisegno,FORMATI} from './riquadro.js';

const M=54,CARTA='#fff5e0',INCHIOSTRO='#23170c',OUTFIT='Outfit, sans-serif',SANS='"Plus Jakarta Sans", sans-serif';
/** Lo scontrino con il bordo a zig zag in fondo. */
function carta(g,x,y,w,h){
 const z=9,n=Math.round(w/(2*z));g.fillStyle=CARTA;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w,y+h);for(let i=0;i<n;i++){g.lineTo(x+w-(i+.5)*w/n,y+h+z);g.lineTo(x+w-(i+1)*w/n,y+h)}g.closePath();g.fill();
}
export async function disegnaBar(s){
 const [{c,g},m]=await Promise.all([foglio(),caricaDisegno().catch(()=>null)]),[,alta]=FORMATI.immagine,su=60;
 const scrivi=(t,x,y,font,colore,lato='left')=>{g.wordSpacing=font.endsWith(SANS)?'2px':'0px';g.font=font;g.fillStyle=colore;g.textAlign=lato;g.fillText(t,x,y);const w=g.measureText(t).width;g.textAlign='left';return w};
 g.textBaseline='alphabetic';g.fillStyle='#120c0b';g.fillRect(0,0,W,H);
 if(m){g.save();g.translate(0,su);m.scena(g,{larghezza:FORMATI.immagine[0],altezza:alta,sera:true,umori:s.umori,parla:'',data:s.data});g.restore()}
 // in alto la scena sfuma nel titolo, in basso nelle battute
 const sopra=g.createLinearGradient(0,su,0,su+150);sopra.addColorStop(0,'#120c0b');sopra.addColorStop(.35,'rgba(18,12,11,.72)');sopra.addColorStop(1,'rgba(18,12,11,0)');g.fillStyle=sopra;g.fillRect(0,su-1,W,152);
 const sotto=g.createLinearGradient(0,su+alta-70,0,su+alta);sotto.addColorStop(0,'rgba(18,12,11,0)');sotto.addColorStop(1,'#120c0b');g.fillStyle=sotto;g.fillRect(0,su+alta-70,W,71);
 scrivi('Al bar',M,112,'800 88px '+OUTFIT,'#fff5e0');scrivi('ARENA AI',W-M,72,'700 28px '+SANS,'#f5b942','right');scrivi(s.quando,W-M,112,'500 30px '+SANS,'#e6d8c0','right');
 // chi offre
 let y=su+alta-34;const o=s.offre;
 if(o){
  const chi='Offre '+(o.id==='scimmia'?'la ':'')+o.nome,conto=o.testo.replace(/\.$/,'')+(o.caffe>1?'':'.');carta(g,M,y,W-2*M,66);
  scrivi(chi,M+26,y+46,'800 36px '+OUTFIT,INCHIOSTRO);let px=30;do g.font='600 '+px+'px '+SANS;while(g.measureText(conto).width>W-2*M-330&&--px>20);scrivi(conto,W-M-26,y+45,g.font,'#5d4327','right');y+=66+34;
 }else y+=30;
 // le battute: la faccia di chi parla, il nome nel suo colore e il testo, il più grande che ci sta
 const fine=H-114,n=Math.min(5,s.battute.length),faccia=m?[0,200,150,122,100,82][n]:0,x=M+(m?faccia+24:26),largo=W-M-x;let corpo=[0,58,50,42,38,34][n],righe,alte,vuoto;
 for(;;corpo--){g.font='600 '+corpo+'px '+SANS;g.wordSpacing='2px';righe=s.battute.map(b=>wrap(g,b.testo,largo,7));alte=righe.map(r=>Math.max(faccia,corpo*(.9+1.26*r.length)));const resto=fine-y-alte.reduce((a,b)=>a+b,0);vuoto=Math.min(34,resto/s.battute.length);if(corpo<=22||vuoto>=(n>4?7:12))break}
 y+=Math.max(0,(fine-y-alte.reduce((a,b)=>a+b+vuoto,-vuoto))/2);
 s.battute.forEach((b,i)=>{
  const testo=corpo*(.9+1.26*righe[i].length),nome=corpo*.82;let r=y+(alte[i]-testo)/2+nome*.82;
  if(m){const fy=y+(alte[i]-faccia)/2;g.save();round(g,M,fy,faccia,faccia,faccia*.22);g.clip();const f=g.createRadialGradient(M+faccia*.6,fy+faccia*.28,0,M+faccia/2,fy+faccia/2,faccia*.8);f.addColorStop(0,'#a8652f');f.addColorStop(1,'#3a2013');g.fillStyle=f;g.fillRect(M,fy,faccia,faccia);g.translate(M+faccia/2,fy+faccia/2);g.scale(faccia/300,faccia/300);m.personaggio(g,b.id,{umore:b.umore,parla:true,verso:1});g.restore();g.save();round(g,M,fy,faccia,faccia,faccia*.22);g.clip();g.fillStyle=b.colore;g.fillRect(M,fy+faccia-5,faccia,5);g.restore()}
  else{g.fillStyle=b.colore;round(g,M,y,8,alte[i],4);g.fill()}
  scrivi(b.nome,x,r,'800 '+Math.round(nome)+'px '+OUTFIT,b.id==='scimmia'?'#dba874':b.colore);for(const riga of righe[i]){r+=corpo*1.26;scrivi(riga,x,r-corpo*.12,'600 '+corpo+'px '+SANS,'#fff8ec')}
  y+=alte[i]+vuoto;
 });
 g.fillStyle='rgba(245,185,66,.9)';g.fillRect(M,H-98,W-2*M,2);scrivi('Quattro AI giocano in borsa con soldi finti. La sera si punzecchiano.',M,H-60,'700 25px '+SANS,'#f3ead3');scrivi('Prezzi veri di Borsa Italiana. Non è consulenza finanziaria.',M,H-26,'500 24px '+SANS,'#cdbfa5');
 return c;
}
export async function condividiBar(s,dico){await manda(await disegnaBar(s),'arena-al-bar-'+s.data+'.png','Al bar',dico,'Immagine scaricata.')}
