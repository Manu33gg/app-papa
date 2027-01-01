// «Manda»: la prima pagina A4 come immagine, uguale a quella stampata. Il foglio che è già nella pagina si mette dentro un SVG con i suoi due fogli di stile e i
// suoi caratteri, e il browser lo disegna su un canvas: niente seconda impaginazione da tenere uguale alla prima, niente librerie.
import {manda} from '../condividi.js';

const W=794,H=1123,SCALA=2.1;       // 1667×2358 punti: su WhatsApp si legge ingrandendo, e il file resta sotto i 2 MB
const base64=async url=>{const b=await (await fetch(url)).blob();return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)})};
let stile=null;
/** carta.css e a4.css in un testo solo, con i caratteri dentro: un SVG usato come immagine non può andare a prendere altri file. */
const preparaStile=()=>stile||=(async()=>{
 let css='';for(const f of ['carta.css','a4.css']){const u=new URL('./'+f,import.meta.url);css+=(await (await fetch(u)).text()).replace(/url\(([^)]+)\)/g,(_,x)=>'url('+new URL(x,u).href+')')+'\n'}
 const dati=new Map();await Promise.all([...new Set([...css.matchAll(/url\((https?:[^)]+|[a-z]+:\/\/[^)]+)\)/g)].map(m=>m[1]))].map(async u=>dati.set(u,await base64(u))));
 return css.replace(/url\(([^)]+)\)/g,(t,u)=>dati.has(u)?'url('+dati.get(u)+')':t);
})().catch(e=>{stile=null;throw e});

export async function immagineDelFoglio(f){
 const css=await preparaStile(),copia=f.cloneNode(true),tele=[...f.querySelectorAll('canvas')];
 copia.removeAttribute('style');
 copia.querySelectorAll('canvas').forEach((c,i)=>{const img=document.createElement('img');img.className=c.className;img.alt='';if(c.hidden)img.hidden=true;else img.src=tele[i].toDataURL('image/png');c.replaceWith(img)});
 const corpo=new XMLSerializer().serializeToString(copia),testo=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><foreignObject width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${css.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</style>${corpo}</div></foreignObject></svg>`;
 const img=new Image();img.decoding='sync';img.width=W;img.height=H;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(testo);await img.decode();
 const c=document.createElement('canvas');c.width=Math.round(W*SCALA);c.height=Math.round(H*SCALA);const g=c.getContext('2d');
 // la prima volta certi browser disegnano prima che i caratteri siano pronti: si aspetta un attimo e si rifà
 for(const attesa of [0,250]){await new Promise(r=>setTimeout(r,attesa));g.fillStyle='#ffffff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height)}
 return c;
}
export async function mandaFoglio(n,f,dico){
 await manda(await immagineDelFoglio(f),'la-voce-dell-arena-'+n.mese+'.png','La Voce dell’Arena, '+n.nome.toLowerCase()+' '+n.anno,dico,'Immagine della prima pagina scaricata.');
}
