// «La settimana in un minuto» (e il mese) come immagine 1080×1350 per WhatsApp: quanto ha guadagnato ogni AI, poi il racconto.
// Si carica solo quando papà tocca «Condividi», così l'apertura dell'app resta leggera.
import {records,list,str,num,money,format,date,roster} from './dati.js';
import {W,H,round,wrap,foglio,manda} from './condividi.js';

const M=64,SANS='"Plus Jakarta Sans", sans-serif';
export async function disegnaRacconto(data,r){
 const {c,g}=await foglio(),l=records(data.leghe).find(x=>x.id===r.guadagni?.sfida),conti=roster(l||{});let y=92;
 const righe=list(r.guadagni?.conti).map(([id,euro])=>({p:conti.find(p=>p.id===id),euro:num(euro)||0})).filter(x=>x.p);
 g.textBaseline='alphabetic';g.fillStyle='#f5b942';g.font='700 28px '+SANS;g.fillText('ARENA AI',M,y);
 g.textAlign='right';g.fillStyle='#bcc8dc';g.font='500 28px '+SANS;g.fillText(date(data.aggiornato,'time'),W-M,y);g.textAlign='left';
 let px=70;do g.font='800 '+px+'px Outfit, sans-serif';while(g.measureText(r.titolo).width>W-2*M&&(px-=2)>40);
 y+=84;g.fillStyle='#f5f8fd';g.fillText(r.titolo,M,y);
 y+=48;g.fillStyle='#bcc8dc';g.font='500 30px '+SANS;g.fillText(str(r.quando,''),M,y);y+=34;
 // le barre: quanto ha guadagnato o perso ognuna nella sfida grande
 if(righe.length>1){
  // se c'è chi ha guadagnato e chi ha perso, lo zero sta in mezzo: a destra i guadagni, a sinistra le perdite
  const alta=62,bh=84+righe.length*alta,su=Math.max(0,...righe.map(x=>x.euro)),giu=Math.max(0,...righe.map(x=>-x.euro)),mista=su>0&&giu>0,da=M+226,largo=W-M-230-da,scala=largo/(mista?su+giu:Math.max(su,giu,1)),zero=da+(mista?giu*scala:0);
  round(g,M,y,W-2*M,bh,24);g.fillStyle='#111b2e';g.fill();g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,.09)';g.stroke();
  g.fillStyle='#bcc8dc';g.font='700 28px '+SANS;g.fillText((mista?'Com’è andata':su?'Quanto hanno guadagnato':'Quanto hanno perso')+' nella '+str(l.nome),M+28,y+50);
  if(mista){g.fillStyle='rgba(203,213,225,.45)';g.fillRect(zero-1,y+78,2,righe.length*alta-8)}
  righe.forEach((x,i)=>{
   const ry=y+72+i*alta,w=Math.max(6,Math.abs(x.euro)*scala);
   g.fillStyle=x.p._line;round(g,M+28,ry+18,20,20,6);g.fill();
   g.fillStyle='#f5f8fd';g.font='700 36px Outfit, sans-serif';g.fillText(x.p._label,M+60,ry+41);
   g.globalAlpha=x.euro<0?.55:1;g.fillStyle=x.p._line;round(g,mista&&x.euro<0?zero-w:zero,ry+14,w,28,Math.min(8,w/2));g.fill();g.globalAlpha=1;
   g.textAlign='right';g.fillStyle=x.euro<0?'#ff9c9c':'#7ef7c2';g.font='700 34px "JetBrains Mono", monospace';g.fillText((x.euro>0?'+':'')+(Math.abs(x.euro)<10?money(x.euro,'EUR'):format(x.euro,0)+' €'),W-M-28,ry+41);g.textAlign='left';
  });
  y+=bh;
 }
 // il racconto, il più grande che ci sta
 const spazio=H-118-y-34,capi=[];let da=0;for(const n of r.capoversi){capi.push(r.scritto.slice(da,da+n).join(' '));da+=n}
 let corpo=38,pezzi;for(;;corpo--){g.font='500 '+corpo+'px '+SANS;pezzi=capi.filter(Boolean).map(t=>wrap(g,t,W-2*M,40));if(corpo<=24||pezzi.flat().length*corpo*1.46+(pezzi.length-1)*corpo*.7<=spazio)break}
 g.fillStyle='#f5f8fd';y+=34+corpo;
 for(const p of pezzi){for(const t of p){g.fillText(t,M,y);y+=corpo*1.46}y+=corpo*.7}
 g.fillStyle='rgba(245,185,66,.9)';g.fillRect(M,H-92,W-2*M,2);
 g.fillStyle='#f3ead3';g.font='600 26px '+SANS;g.fillText('Soldi finti, prezzi veri di Borsa Italiana. Non è consulenza finanziaria.',M,H-50);
 return c;
}
export async function condividiRacconto(data,r,say){
 await manda(await disegnaRacconto(data,r),'arena-'+str(r.tipo,'racconto')+'-'+str(data.aggiornato,'').slice(0,10)+'.png',str(r.titolo,''),say,'Immagine scaricata.');
}
