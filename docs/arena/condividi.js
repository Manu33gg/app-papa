// «Condividi»: la classifica della sfida diventa un'immagine 1080×1350 (il formato delle foto di WhatsApp).
// Parte solo quando papà tocca il tasto: niente invii automatici.
import {num,str,money,pct,format,date,perSoldi} from './dati.js';

export const W=1080,H=1350,FONTS=['800 64px Outfit','700 40px Outfit','500 28px "Plus Jakarta Sans"','700 28px "Plus Jakarta Sans"','700 36px "JetBrains Mono"','600 26px "JetBrains Mono"'];
const inApp=()=>!!(window.Android&&typeof Android.shareImage==='function');
export function round(g,x,y,w,hh,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+hh,r);g.arcTo(x+w,y+hh,x,y+hh,r);g.arcTo(x,y+hh,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
export function wrap(g,text,maxW,maxLines){
 const words=String(text).split(/[^\S\u00a0]+/),lines=[];let line='';     // «10.000 €» non si divide mai
 for(const w of words){const t=line?line+' '+w:w;if(g.measureText(t).width<=maxW)line=t;else{if(line)lines.push(line);line=w}}
 if(line)lines.push(line);
 if(lines.length>maxLines){lines.length=maxLines;let last=lines[maxLines-1];while(last&&g.measureText(last+'…').width>maxW)last=last.slice(0,-1);lines[maxLines-1]=last.replace(/[\s,.;:]+$/,'')+'…'}
 return lines;
}
export function fit(g,text,maxW){let t=String(text);if(g.measureText(t).width<=maxW)return t;while(t&&g.measureText(t+'…').width>maxW)t=t.slice(0,-1);return t+'…'}

/** Il foglio vuoto con lo sfondo «stadio di notte» e i caratteri pronti, uguale per tutte le immagini da mandare. */
export async function foglio(){
 try{await Promise.race([Promise.all(FONTS.map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))])}catch{}
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b1425');bg.addColorStop(.5,'#070c17');bg.addColorStop(1,'#05080f');g.fillStyle=bg;g.fillRect(0,0,W,H);
 for(const [x,y,rx,col] of [[180,-40,620,'rgba(76,141,246,.22)'],[900,-60,560,'rgba(245,185,66,.18)'],[540,40,700,'rgba(46,229,157,.07)']]){const r=g.createRadialGradient(x,y,0,x,y,rx);r.addColorStop(0,col);r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,W,H)}
 return {c,g};
}

export async function drawStandings(l,players,data){
 const {c,g}=await foglio(),M=64;let y=92;
 g.textBaseline='alphabetic';g.fillStyle='#f5b942';g.font='700 28px "Plus Jakarta Sans", sans-serif';
 g.fillText(('Arena AI · '+str(l.nome,'Sfida')).toUpperCase(),M,y);
 g.textAlign='right';g.fillStyle='#bcc8dc';g.font='500 28px "Plus Jakarta Sans", sans-serif';g.fillText(date(data.aggiornato,'time'),W-M,y);g.textAlign='left';
 y+=78;g.fillStyle='#f5f8fd';g.font='800 64px Outfit, sans-serif';g.fillText(perSoldi(l)?'Chi fa più soldi?':'Chi batte il mercato?',M,y);
 // la frase del giorno, nel riquadro verde (o rosso se nessuno batte l'indice)
 const rivals=players.filter(p=>!p._index),beat=perSoldi(l)||rivals.filter(p=>num(p._gap)>.005).length;
 g.font='700 34px Outfit, sans-serif';const lines=wrap(g,str(l.riassunto?.frase,''),W-2*M-56,3);
 const boxH=lines.length?lines.length*46+44:0;y+=34;
 if(boxH){round(g,M,y,W-2*M,boxH,24);g.fillStyle=beat?'rgba(46,229,157,.12)':'rgba(255,107,107,.12)';g.fill();g.lineWidth=2;g.strokeStyle=beat?'rgba(46,229,157,.45)':'rgba(255,107,107,.45)';g.stroke();
  g.fillStyle='#f5f8fd';lines.forEach((t,i)=>g.fillText(t,M+28,y+54+i*46));y+=boxH}
 // la torre dei tempi
 y+=30;const rows=players.slice(0,8),gapY=12,avail=H-y-118,rowH=Math.min(112,Math.floor((avail-gapY*(rows.length-1))/Math.max(1,rows.length)));
 for(const p of rows){
  const col=p._index?'#cbd5e1':p._line;
  round(g,M,y,W-2*M,rowH,20);g.fillStyle=p._index?'rgba(148,163,184,.14)':'#111b2e';g.fill();
  if(p._index){g.setLineDash([12,8]);g.lineWidth=2.5;g.strokeStyle='rgba(203,213,225,.55)';g.stroke();g.setLineDash([])}else{g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,.09)';g.stroke()}
  g.save();round(g,M,y,W-2*M,rowH,20);g.clip();g.fillStyle=col;g.fillRect(M,y,10,rowH);g.restore();
  const bx=M+30,by=y+(rowH-60)/2,medal=p._posto&&!p._via&&p._posto<=3?[['#ffe08a','#e29d20'],['#f1f5f9','#94a3b8'],['#f0b688','#b56a36']][p._posto-1]:null;
  round(g,bx,by,p._index?76:60,60,14);
  if(medal){const gr=g.createLinearGradient(bx,by,bx+60,by+60);gr.addColorStop(0,medal[0]);gr.addColorStop(1,medal[1]);g.fillStyle=gr}else g.fillStyle=p._index?'rgba(203,213,225,.22)':'rgba(255,255,255,.08)';
  g.fill();g.fillStyle=medal?'#090d16':'#f5f8fd';g.textAlign='center';g.font=(p._index?'800 24px':'800 32px')+' Outfit, sans-serif';g.fillText(p._index?'IND':p._via?'=':p._posto?String(p._posto):'–',bx+(p._index?38:30),by+(p._index?39:42));g.textAlign='left';
  const nx=bx+(p._index?96:82),right=W-M-28;
  g.fillStyle='#f5f8fd';g.font='700 40px Outfit, sans-serif';g.fillText(fit(g,p._index?'Indice':p._label,420),nx,y+rowH/2-4);
  g.font='600 26px "JetBrains Mono", monospace';
  if(p._index){g.fillStyle='#cbd5e1';g.font='500 26px "Plus Jakarta Sans", sans-serif';g.fillText('il traguardo da battere',nx,y+rowH/2+32)}
  else if(p._soldi){const d=num(p.distacco)||0;g.fillStyle=p._posto&&d<.005?'#f5b942':'#bcc8dc';g.font='600 26px "Plus Jakarta Sans", sans-serif';g.fillText(!p._posto?'fuori gara':d<.005?'in testa':'a '+money(d,l.valuta)+' dalla prima',nx,y+rowH/2+32)}
  else{const n=num(p._gap);g.fillStyle=n>0?'#7ef7c2':n<0?'#ff9c9c':'#cbd5e1';g.fillText((n>0?'▲ +':n<0?'▼ ':'')+format(n,2,false,2).replace('−','')+' punti sull’indice',nx,y+rowH/2+32)}
  g.textAlign='right';g.fillStyle='#f5f8fd';g.font='700 36px "JetBrains Mono", monospace';g.fillText(money(p.valore,l.valuta),right,y+rowH/2-4);
  const r=num(p.rendimento_pct);g.fillStyle=r>0?'#7ef7c2':r<0?'#ff9c9c':'#cbd5e1';g.font='700 28px "JetBrains Mono", monospace';g.fillText(pct(r),right,y+rowH/2+32);g.textAlign='left';
  y+=rowH+gapY;
 }
 // in fondo, l'avviso
 g.fillStyle='rgba(245,185,66,.9)';g.fillRect(M,H-92,W-2*M,2);
 g.fillStyle='#f3ead3';g.font='600 26px "Plus Jakarta Sans", sans-serif';g.fillText(fit(g,'Soldi finti, prezzi veri di Borsa Italiana. Non è consulenza finanziaria.',W-2*M),M,H-50);
 return c;
}

/** Disegna e condivide (o salva) la classifica; say() mostra un messaggio breve. */
export async function shareStandings(l,players,data,say){
 await manda(await drawStandings(l,players,data),'arena-'+str(l.id,'sfida')+'-'+str(data.aggiornato,'').slice(0,10)+'.png',str(l.nome,''),say,'Immagine della classifica scaricata.');
}
/** Apre la condivisione del telefono con l'immagine `c`; dove non c'è, la scarica e lo dice con `fatto`. */
export async function manda(c,name,titolo,say,fatto){
 if(inApp()){
  const b64=c.toDataURL('image/png').split(',')[1],esito=Android.shareImage(b64,name,'');
  if(esito&&!/^(errore|error|annullat|cancel|false)/i.test(String(esito)))return;
  if(typeof Android.saveImage==='function'&&Android.saveImage(b64,name)){say('Immagine salvata nelle foto.');return}
  say('Condivisione non riuscita.');return;
 }
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob){say('Immagine non disponibile.');return}
 const file=new File([blob],name,{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'Arena AI · '+titolo});return}catch(e){if(e?.name==='AbortError')return}}
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 say(fatto);
}
