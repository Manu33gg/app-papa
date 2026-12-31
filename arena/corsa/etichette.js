// Dove vanno i nomi delle concorrenti sopra la scena: vicino a ognuna, mai uno sull'altro, mai fuori dal riquadro, mai sopra una corona o un simbolo.
// Solo conti, senza pagina: si prova con node (tests/prova_corsa.mjs).

/**
 * Mette in fila dei segmenti senza accavallarli, spostandoli il meno possibile da dove vorrebbero stare.
 * voci: [{voglia: posizione dell'inizio, lungo}], già in ordine. Restituisce gli inizi.
 */
export function inColonna(voci,stacco,minimo,massimo){
 const blocchi=[];
 voci.forEach((v,i)=>{
  let b={da:i,quanti:1,somma:v.voglia,lungo:v.lungo+stacco,inizio:v.voglia};
  // se tocca il blocco di prima si uniscono, e il blocco nuovo si centra su quello che vorrebbero tutti
  for(let p=blocchi.at(-1);p&&p.inizio+p.lungo>b.inizio;p=blocchi.at(-1)){blocchi.pop();b={da:p.da,quanti:p.quanti+b.quanti,somma:p.somma+b.somma-b.quanti*p.lungo,lungo:p.lungo+b.lungo};b.inizio=b.somma/b.quanti}
  blocchi.push(b);
 });
 const out=[];for(const b of blocchi){let y=b.inizio;for(let k=0;k<b.quanti;k++){out.push(y);y+=voci[b.da+k].lungo+stacco}}
 // dentro i limiti: prima si spinge in giù da sopra, poi in su da sotto
 for(let i=0;i<out.length;i++)out[i]=Math.max(out[i],i?out[i-1]+voci[i-1].lungo+stacco:minimo);
 for(let i=out.length-1;i>=0;i--)out[i]=Math.min(out[i],(i<out.length-1?out[i+1]-stacco:massimo)-voci[i].lungo);
 // se proprio non ci stanno, meglio due nomi che si toccano che uno fuori dalla scena
 return out.map(y=>Math.max(minimo,y));
}

/** Lo spazio che occupa una concorrente, corona e freccia comprese: lì sopra i nomi non vanno. */
const corpo=v=>({x0:v.x-v.raggio*1.1,x1:v.x+v.raggio*1.1,y0:v.alto,y1:v.y+v.raggio*1.4});

/**
 * voci: [{id,x,y,alto,raggio,w,h}]: centro, punto più alto (corona compresa) e raggio della concorrente, misura della sua etichetta.
 * Restituisce {colonna, posti:[{id,x,y}]}, con l'angolo in alto a sinistra di ogni etichetta.
 * Se le concorrenti sono tutte raccolte e a destra c'è posto, le etichette stanno lì in colonna, dalla più alta alla più bassa; se invece
 * corrono affiancate, ognuna ha il nome sopra di sé. largoColonna: quanto è larga un'etichetta quando sta in colonna (nome e numero in fila).
 */
export function disponi(voci,{W,H,alto=4,basso=4,stacco=4,colonna=null,largoColonna=0}){
 if(!voci.length)return {colonna:!!colonna,posti:[]};
 const fila=[...voci].sort((a,b)=>a.y-b.y||(a.id<b.id?-1:1)),raggio=Math.max(...fila.map(v=>v.raggio)),xx=fila.map(v=>v.x),destra=Math.max(...xx)+raggio*1.9+4,largo=largoColonna||Math.max(...fila.map(v=>v.w));
 // la larghezza delle etichette cambia fra i due modi: per decidere conta quanto sono sparse le concorrenti, con un margine per non ballare
 const sparse=Math.max(...xx)-Math.min(...xx),limite=Math.min(W*.3,150+raggio*4),usa=sparse<=limite*(colonna?1.15:1)&&destra+largo<=W-4+(colonna?6:0)&&fila.reduce((s,v)=>s+v.h+stacco,0)<=H-alto-basso;
 if(usa){const y=inColonna(fila.map(v=>({voglia:v.y-v.h/2,lungo:v.h})),stacco,alto,H-basso);return {colonna:true,posti:fila.map((v,i)=>({id:v.id,x:Math.min(destra,W-4-v.w),y:y[i]}))}}
 // si mettono una alla volta, dalla più bassa, ognuna nel posto libero più vicino a dove vorrebbe stare: sopra la sua, o a fianco se sopra non
 // c'è spazio. Costa allontanarsi e costa moltissimo coprire qualcuna; chi non trova posto finisce nella colonna di riserva, che lo trova sempre
 const corpi=fila.map(corpo),messi=[],massimoY=H-basso;let intoppo=false;
 for(const v of [...fila].reverse()){
  let meglio=null;const cx=Math.max(4,Math.min(W-4-v.w,v.x-v.w/2));
  for(const [x,meta,pena] of [[cx,v.alto-stacco*.75-v.h,0],[v.x+v.raggio*1.3,v.y-v.h/2,v.raggio],[v.x-v.raggio*1.3-v.w,v.y-v.h/2,v.raggio*1.1]]){
   if(x<4||x+v.w>W-4)continue;const massimo=massimoY-v.h,vicini=messi.filter(q=>q.x<x+v.w+stacco&&q.x+q.w+stacco>x),sotto=corpi.filter(c=>c.x0<x+v.w&&c.x1>x);
   for(const y0 of [meta,alto,massimo,...vicini.flatMap(q=>[q.y-v.h-stacco,q.y+q.h+stacco]),...sotto.flatMap(c=>[c.y0-stacco*.75-v.h,c.y1+stacco])]){
    const y=Math.max(alto,Math.min(massimo,y0));if(vicini.some(q=>y+v.h+stacco>q.y+.01&&y<q.y+q.h+stacco-.01))continue;
    const c=pena+Math.abs(y-meta)*(y>meta?1.6:1)+sotto.filter(b=>b.y0<y+v.h-.5&&b.y1>y+.5).length*(H+W);if(!meglio||c<meglio.c-.01)meglio={id:v.id,x,y,w:v.w,h:v.h,c};
   }
  }
  if(!meglio){intoppo=true;break}messi.push(meglio);
 }
 if(intoppo){const y=inColonna(fila.map(v=>({voglia:v.alto-v.h,lungo:v.h})),stacco,alto,massimoY);return {colonna:false,posti:fila.map((v,i)=>({id:v.id,x:Math.max(4,Math.min(W-4-v.w,v.x-v.w/2)),y:y[i]}))}}
 return {colonna:false,posti:messi.map(({id,x,y})=>({id,x,y}))};
}
