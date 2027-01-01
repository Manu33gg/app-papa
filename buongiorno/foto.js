// «La tua foto»: papà sceglie una foto dal telefono, la sistema con il dito dentro la cartolina e diventa lo sfondo dell'immagine e del video.
// Tutto resta qui: la foto si rimpicciolisce sul telefono e si tiene nella sua memoria (IndexedDB), al massimo dodici. Si carica solo a questo tocco.
import {drawPapa} from './papa.js';
import {drawCard,meteoIcona} from './art.js';
import {conIl} from './giorni.js';

export const TANTE=12,QUANTE='buongiorno-mie-foto',DEPOSITO='buongiorno-foto';      // li nomina anche «Cancella dati personali» (app.js)
// La finestra in cui si vede la foto, modello per modello. sporge: di quanto (in frazione dell'altezza) il bordo della foto può entrare nella cartolina, sopra e
// sotto: lì ci sono il velo del saluto e i riquadri, e la foto continua allo specchio. Così il soggetto si porta sempre dove si vede. centro: da dove si parte.
// dito: nel biglietto del treno la foto è un francobollo; la finestra è quattro volte più grande di come si vede, e così anche il passo del dito.
const FORME={papa:{w:1080,h:1920,sporge:.2,centro:.56},cartolina:{w:1080,h:1350,sporge:.2,centro:.56},notte:{w:1080,h:1350,sporge:.2,centro:.56},polaroid:{w:1080,h:603,sporge:0,centro:.5},biglietto:{w:1080,h:800,sporge:0,centro:.5,dito:4.2}};
const INGRANDISCE=4,crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e},tasto=(testo,fa,classe)=>{const b=crea('button',testo,classe);b.type='button';b.onclick=fa;return b};
const tela=(w,h,legge)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d',legge?{willReadFrequently:true}:undefined)]},fra=(a,b,v)=>a>b?(a+b)/2:Math.min(b,Math.max(a,v));
let vestito;const stile=()=>vestito||=new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('foto.css',import.meta.url).href;l.onload=l.onerror=()=>ok();document.head.append(l)});
/** Un inciampo da raccontare a papà con le sue parole. */
class Gentile extends Error{}

// ---- la memoria: una foto per riga, {id, quando, blob, mini, w, h, posa}
function deposito(modo,fa){
 return new Promise((ok,no)=>{const r=indexedDB.open(DEPOSITO,1);r.onupgradeneeded=()=>r.result.createObjectStore('foto',{keyPath:'id'});r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('occupata'));
  r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();try{const t=db.transaction('foto',modo),q=fa(t.objectStore('foto'));t.oncomplete=()=>{db.close();ok(q?.result)};t.onabort=t.onerror=()=>{db.close();no(t.error||q?.error||Error('memoria'))}}catch(e){db.close();no(e)}}});
}
const segnaQuante=n=>{try{localStorage.setItem(QUANTE,String(n))}catch{/* al prossimo tocco si apre la scelta */}};
export async function tutte(){const l=(await deposito('readonly',s=>s.getAll())).sort((a,b)=>b.quando-a.quando);segnaQuante(l.length);return l}
const metti=async f=>{await deposito('readwrite',s=>s.put({id:f.id,quando:f.quando,blob:f.blob,mini:f.mini,w:f.w,h:f.h,posa:f.posa}));await tutte()},togli=async id=>{await deposito('readwrite',s=>s.delete(id));return tutte()};
/** Una foto già tenuta, pronta da disegnare; null se non c'è più. */
export async function riprendi(id){const f=await deposito('readonly',s=>s.get(id));return f?carica({...f,tenuta:true}):null}
const carica=async f=>{if(!f.img)f.img=await createImageBitmap(f.blob);return f};

// ---- dal file alla foto da tenere
/** Che cos'è, dai primi segni del file: il nome e il tipo dichiarato possono sbagliare. */
async function cheCosE(file){
 const s=String.fromCharCode(...new Uint8Array(await file.slice(0,16).arrayBuffer()));
 return /^(\xff\xd8\xff|\x89PNG|GIF8|BM|RIFF....WEBP|....ftypavi[fs])/s.test(s)?'foto':/^....ftyp(hei[cfmsx]|hev[cmsx]|mif1|msf1)/s.test(s)?'heic':'';
}
/** Quanti punti ha, letti nel file senza aprirlo: una foto da cento milioni di punti si tratta diversamente. */
async function punti(file){
 const b=new DataView(await file.slice(0,524288).arrayBuffer()),n=b.byteLength;if(n>24&&b.getUint32(0)===0x89504e47)return b.getUint32(16)*b.getUint32(20);
 if(n>4&&b.getUint16(0)===0xffd8)for(let i=2;i+9<n;){const t=b.getUint8(i+1);if(b.getUint8(i)!==0xff||t===0xff){i++;continue}if(t>=0xc0&&t<=0xcf&&![0xc4,0xc8,0xcc].includes(t))return b.getUint16(i+5)*b.getUint16(i+7);i+=2+(t===1||t>=0xd0&&t<=0xd9?0:b.getUint16(i+2))}
 return 0;
}
async function apri(file){
 const subito=async()=>{const i=await createImageBitmap(file,{imageOrientation:'from-image'});return {img:i,w:i.width,h:i.height,chiudi:()=>i.close()}};
 const pagina=()=>new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>ok({img:i,w:i.naturalWidth,h:i.naturalHeight,chiudi:()=>URL.revokeObjectURL(u)});i.onerror=()=>{URL.revokeObjectURL(u);no(Error('non si apre'))};i.src=u});
 // una foto enorme passa dall'immagine della pagina: il browser la legge già rimpicciolita e la memoria del telefono basta
 const enorme=(await punti(file).catch(()=>0))>4e7;for(const strada of enorme?[pagina,subito]:[subito,pagina])try{const a=await strada();if(a.w>0&&a.h>0)return a;a.chiudi()}catch{/* si prova l'altra strada */}
 return null;
}
const inFoto=(c,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('vuota')),'image/jpeg',q));
/** Raddrizza e rimpicciolisce: ne resta quanto basta perché il ritaglio sulla cartolina (1080×1920) sia nitido al punto, mai più di 2560 sul lato lungo. */
export async function prepara(file){
 if(!file?.size)throw new Gentile('Questo file è vuoto. Scegli un’altra foto.');
 const tipo=await cheCosE(file).catch(()=>''),a=await apri(file);
 if(!a)throw new Gentile(tipo==='heic'?'Questa foto è di un tipo che qui non si apre (HEIC). Aprila in Galleria, fai una schermata e scegli quella.':tipo?'Questa foto non si apre: può essere rovinata, o troppo grande per il telefono. Aprila in Galleria, fai una schermata e scegli quella.':'Questo file non è una foto. Scegline una dalla Galleria.');
 try{
  const {w,h}=a,k=Math.min(1,Math.max(1080/w,1920/h)*1.15,2560/Math.max(w,h)),[c,g]=tela(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)));
  g.fillStyle='#fffaf0';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(a.img,0,0,c.width,c.height);       // il fondo serve alle immagini trasparenti: se no uscirebbe nero
  const [m,p]=tela(240,320),s=Math.max(240/c.width,320/c.height);p.imageSmoothingQuality='high';p.drawImage(c,(240-c.width*s)/2,(320-c.height*s)/2,c.width*s,c.height*s);
  const f={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),quando:Date.now(),blob:await inFoto(c,.88),mini:await inFoto(m,.8),w:c.width,h:c.height,posa:null,sgranata:Math.max(1080/w,1920/h)>2.4};
  c.width=m.width=0;return await carica(f);
 }catch{throw new Gentile('Questa foto è troppo grande per il telefono. Aprila in Galleria, fai una schermata e scegli quella.')}finally{a.chiudi()}
}

// ---- la foto dentro la cartolina
/** posa: {x, y} il punto della foto (da 0 a 1) che sta al centro della finestra, z l'ingrandimento (1 = la copre appena). Disegna e corregge la posa se esce. */
function ritaglia(g,img,posa,{w:W,h:H,sporge}){
 posa.z=fra(1,INGRANDISCE,posa.z);const s=Math.max(W/img.width,H/img.height)*posa.z,w=img.width*s,h=img.height*s,mx=W/2/w,my=H/2/h,sp=sporge*H/h;posa.x=fra(mx,1-mx,posa.x);posa.y=fra(my-sp,1-my+sp,posa.y);
 const x=W/2-posa.x*w,y=H/2-posa.y*h;g.drawImage(img,x,y,w,h);
 if(y>.5){g.save();g.translate(0,y);g.scale(1,-1);g.drawImage(img,x,0,w,h);g.restore()}
 if(y+h<H-.5){g.save();g.translate(0,y+h);g.scale(1,-1);g.drawImage(img,x,-h,w,h);g.restore()}
}
/**
 * Quanto velo serve in più perché le scritte si leggano su questa foto: alto (saluto e data) e basso (firma), da 0 a 1. Di mattina il velo è chiaro e
 * lo chiede una foto scura, di sera il contrario; una foto molto mossa sotto le parole (rami, folla, insegne) lo chiede sempre.
 */
export function velature(c,sera){
 const W=108,H=Math.round(W*c.height/c.width),[,g]=tela(W,H,true);g.imageSmoothingQuality='high';g.drawImage(c,0,0,W,H);const d=g.getImageData(0,0,W,H).data;
 const zona=(da,a)=>{let n=0,s=0,q=0;for(let y=Math.round(H*da);y<Math.round(H*a);y++)for(let x=8;x<W-8;x++){const i=(y*W+x)*4,l=d[i]*.3+d[i+1]*.59+d[i+2]*.11;n++;s+=l;q+=l*l}const m=s/n;return [m,Math.sqrt(Math.max(0,q/n-m*m))]};
 const [m,mosso]=zona(.03,.25),[fondo]=zona(.93,1);
 return {alto:Math.round(fra(0,.75,.4*fra(0,1,sera?(m-70)/150:(170-m)/150)+.6*fra(0,1,(mosso-26)/45))*100)/100,basso:Math.round(fra(0,.45,(fondo-60)/330)*100)/100};
}
/** Lo sfondo pronto per un modello: {img, velo, nome}. Nel nome c'è «interno»: così il video si limita a luce e pulviscolo, senza stelle o pioggia addosso a chi è nella foto. */
export function perCartolina(foto,modello,sera){
 const forma=FORME[modello]||FORME.papa,k=modello+sera+JSON.stringify(foto.posa);if(foto.pronta?.k===k)return foto.pronta;
 const [c,g]=tela(forma.w,forma.h),posa={...(foto.posa||{x:.5,y:forma.centro,z:1})};g.imageSmoothingQuality='high';ritaglia(g,foto.img,posa,forma);c.inquadrata=true;
 return foto.pronta={k,img:c,velo:velature(c,sera),nome:'mie/foto-interno-'+foto.id};
}

/** Con il dito, dentro la cartolina: si sposta e si ingrandisce finché va bene. Finisce con 'usa', 'altra' o 'lascia'. */
function sistema(foto,{carta,modello,dati,dire}){
 return new Promise(fatto=>{
  const forma=FORME[modello]||FORME.papa,posto=carta.parentElement,studio=carta.closest('.studio'),posa={...(foto.posa||{x:.5,y:forma.centro,z:1})},[ritaglio,R]=tela(forma.w,forma.h),sera=dati.d.momento==='sera',base={...dati,img:ritaglio,mark:null,d:{...dati.d,fuochi:false}};
  ritaglio.inquadrata=true;let sopra=null,velo=null,chiesto=0,via=false;
  // nella cartolina di papà quello che sta sopra la foto (veli, scritte) si disegna una volta sola: mentre il dito si muove cambia soltanto la foto
  const veste=()=>{
   velo=velature(ritaglio,sera);if(modello!=='papa')return;const [c,g]=tela(1080,1920),[,niente]=tela(1,1);g.textAlign='center';g.textBaseline='middle';
   drawPapa(tela(8,8)[0],{...base,velo,strato:parte=>parte==='foto'?niente:g},meteoIcona);if(sopra)sopra.width=0;sopra=c;
  };
  const disegna=()=>{R.imageSmoothingQuality=dita.size?'low':'high';ritaglia(R,foto.img,posa,forma);if(sopra){const g=carta.getContext('2d');g.drawImage(ritaglio,0,0);g.drawImage(sopra,0,0)}else drawCard(carta,{...base,velo})};
  const presto=()=>{if(!chiesto)chiesto=requestAnimationFrame(()=>{chiesto=0;if(!via)disegna()})},fermo=()=>{disegna();veste();disegna()};
  // ---- le dita: una sposta, due spostano e ingrandiscono; il punto preso resta sotto le dita
  const dita=new Map();let presa=null;const cover=()=>Math.max(forma.w/foto.img.width,forma.h/foto.img.height);
  const mano=()=>{const v=[...dita.values()],r=carta.getBoundingClientRect(),k=forma.w*(forma.dito||1)/r.width,x=v.reduce((s,p)=>s+p[0],0)/v.length,y=v.reduce((s,p)=>s+p[1],0)/v.length;return {x:(x-r.left)*k-forma.w/2,y:(y-r.top)*k-forma.h/2,d:v.length>1?Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])||1:0}};
  const prendi=()=>{if(!dita.size){presa=null;return}const m=mano(),s=cover()*posa.z;presa={...m,z:posa.z,px:posa.x+m.x/(foto.img.width*s),py:posa.y+m.y/(foto.img.height*s)}};
  const porta=(m,z)=>{posa.z=fra(1,INGRANDISCE,z);const s=cover()*posa.z;posa.x=presa.px-m.x/(foto.img.width*s);posa.y=presa.py-m.y/(foto.img.height*s);presto()};
  const giu=e=>{e.stopPropagation();e.preventDefault();dita.set(e.pointerId,[e.clientX,e.clientY]);try{carta.setPointerCapture(e.pointerId)}catch{/* dito già alzato */}prendi()};
  const muove=e=>{if(!dita.has(e.pointerId))return;e.stopPropagation();dita.set(e.pointerId,[e.clientX,e.clientY]);if(presa){const m=mano();porta(m,m.d&&presa.d?presa.z*m.d/presa.d:presa.z)}};
  const su=e=>{if(!dita.delete(e.pointerId))return;e.stopPropagation();prendi();if(!dita.size)fermo()};
  const attorno=(q,m={x:0,y:-forma.h*.08,d:0})=>{const s=cover()*posa.z;presa={...m,px:posa.x+m.x/(foto.img.width*s),py:posa.y+m.y/(foto.img.height*s)};const prima=posa.z;porta(m,posa.z*q);presa=null;if(posa.z===prima)dire(q>1?'Più grande di così si sgrana.':'Più piccola di così non copre la cartolina.')};
  let quieta=0;const rotella=e=>{e.preventDefault();dita.set(-1,[e.clientX,e.clientY]);const m=mano();dita.delete(-1);attorno(Math.exp(-e.deltaY/600),m);clearTimeout(quieta);quieta=setTimeout(()=>{if(!via)fermo()},250)};
  const tasti=e=>{const p={ArrowLeft:[.03,0],ArrowRight:[-.03,0],ArrowUp:[0,.03],ArrowDown:[0,-.03]}[e.key];if(p){e.preventDefault();posa.x+=p[0]/posa.z;posa.y+=p[1]/posa.z;fermo()}else if(e.key==='+'||e.key==='-'){attorno(e.key==='+'?1.12:1/1.12);fermo()}};
  const ascolta=[['pointerdown',giu],['pointermove',muove],['pointerup',su],['pointercancel',su],['wheel',rotella],['keydown',tasti]];for(const [e,f] of ascolta)posto.addEventListener(e,f,{capture:true,passive:false});
  const chiudi=esito=>{
   if(via)return;via=true;cancelAnimationFrame(chiesto);clearTimeout(quieta);for(const [e,f] of ascolta)posto.removeEventListener(e,f,{capture:true});removeEventListener('hashchange',fuori);barra.remove();studio.classList.remove('conFoto');carta.classList.remove('moving');carta.removeAttribute('tabindex');
   ritaglio.width=0;if(sopra)sopra.width=0;if(esito==='usa')foto.posa={x:+posa.x.toFixed(4),y:+posa.y.toFixed(4),z:+posa.z.toFixed(4)};fatto(esito);
  },fuori=()=>chiudi('lascia');
  const barra=crea('div',null,'moveBar fotoBar'),dice=crea('p','Sposta la foto con il dito. Con due dita la fai più grande.'),riga=crea('div',null,'moveTools');barra.setAttribute('role','region');barra.setAttribute('aria-label','La tua foto nella cartolina');dice.setAttribute('role','status');
  riga.append(tasto('Più grande',()=>{attorno(1.12);fermo()}),tasto('Più piccola',()=>{attorno(1/1.12);fermo()}),tasto('Un’altra foto',()=>chiudi('altra')),tasto('Lascia stare',()=>chiudi('lascia')),tasto('Usa questa foto',()=>chiudi('usa'),'primary'));barra.append(dice,riga);posto.after(barra);
  addEventListener('hashchange',fuori);studio.classList.add('conFoto');carta.classList.add('moving');carta.tabIndex=0;
  if(foto.sgranata)dice.textContent='Questa foto è piccola: sulla cartolina si vedrà un po’ sgranata. Spostala con il dito, se vuoi.';
  fermo();posto.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
 });
}

// ---- «Le tue foto»
/** La raccolta: si sceglie dal telefono o tra quelle già usate, e si toglie (due tocchi). Restituisce {foto}, {file}, {tolta} (se si doveva fare posto) oppure null. */
async function raccolta(avviso='',posto=false){
 await stile();let l=[];try{l=await tutte()}catch{avviso||='La memoria del telefono non risponde: la foto che scegli vale solo per questa cartolina.'}
 return new Promise(fatto=>{
  const finestra=crea('dialog',null,'mieFoto'),dentro=crea('div',null,'mieFotoDentro'),titolo=crea('h2',posto?'Fai posto a questa':'Le tue foto'),dice=crea('p',avviso,'mieFotoDice'),griglia=crea('div',null,'mieFotoGriglia'),file=crea('input'),indirizzi=[];let esito=null;
  finestra.setAttribute('aria-labelledby','titoloMieFoto');titolo.id='titoloMieFoto';dice.setAttribute('role','status');file.type='file';file.accept='image/*';file.hidden=true;file.setAttribute('aria-label','Scegli una foto dal telefono');
  const chiudi=x=>{esito=x;finestra.close()},nuova=tasto('Scegli dal telefono',()=>{file.value='';file.click()},'primary');file.onchange=()=>{if(file.files[0])chiudi({file:file.files[0]})};
  const riempi=()=>{
   griglia.replaceChildren(...l.map(f=>{
    const quadro=crea('div',null,'mieFotoUna'),i=crea('img'),usa=tasto('',()=>chiudi({foto:f}),'mieFotoUsa'),giorno=new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric'}).format(f.quando),u=URL.createObjectURL(f.mini);indirizzi.push(u);i.src=u;i.alt='';usa.append(i);usa.setAttribute('aria-label','Usa la foto '+conIl(giorno,'del'));usa.disabled=posto;
    const t=tasto('Togli',async()=>{if(!t.classList.contains('sicuro')){dillo(true);return}try{l=await togli(f.id)}catch{dice.textContent='Non riesco a toglierla. Riprova tra poco.';return}if(posto){chiudi({tolta:true});return}dice.textContent='Foto tolta.';riempi()},'mieFotoTogli');
    const dillo=si=>{t.classList.toggle('sicuro',si);t.textContent=si?'Togli davvero':'Togli';t.setAttribute('aria-label',t.textContent+' la foto '+conIl(giorno,'del'))};dillo(false);t.addEventListener('blur',()=>dillo(false));quadro.append(usa,t);return quadro;
   }));
   if(!l.length)griglia.append(crea('p','Qui trovi le foto che usi, per la prossima volta.'));
  };
  riempi();dentro.append(titolo,dice,...(posto?[]:[nuova,file]),griglia,crea('p','Le foto restano su questo telefono: non vanno su nessun sito e non entrano nella copia della Rubrica.','mieFotoNota'),tasto(posto?'Non tenerla':'Chiudi',()=>chiudi(null)));
  finestra.append(dentro);document.body.append(finestra);finestra.addEventListener('click',e=>{if(e.target===finestra)chiudi(null)});finestra.addEventListener('close',()=>{for(const u of indirizzi)URL.revokeObjectURL(u);finestra.remove();fatto(esito)});finestra.showModal();
 });
}

/**
 * Tutto il giro, dal tocco alla foto confermata: restituisce la foto (con la sua posa) oppure null se papà lascia stare.
 * file: quello appena scelto (se manca si apre la raccolta); carta: la tela; modello e dati: la cartolina di adesso; dire: avviso in fondo alla pagina.
 */
export async function laTuaFoto({file=null,...k}){
 await stile();let avviso='';
 for(;;){
  let foto=null;
  if(!file){const r=await raccolta(avviso);avviso='';if(!r)return null;file=r.file||null;foto=r.foto||null}
  try{if(file){k.dire('Preparo la foto…');foto=await prepara(file);k.dire('')}else{foto.tenuta=true;await carica(foto)}}
  catch(e){k.dire('');avviso=e instanceof Gentile?e.message:'Questa foto non si apre più. Scegline un’altra.';file=null;continue}
  file=null;const esito=await sistema(foto,k);if(esito==='lascia')return null;if(esito==='altra')continue;
  foto.quando=Date.now();foto.pronta=null;
  try{
   if(!foto.tenuta&&(await tutte()).length>=TANTE&&!(await raccolta(`Ne tieni già ${TANTE}. Per ritrovare anche questa la prossima volta, togline una.`,true))?.tolta){k.dire('Va bene: questa vale solo per la cartolina di adesso.');return foto}
   await metti(foto);foto.tenuta=true;k.dire('Ecco la tua foto. La ritrovi qui, in «La tua foto».');
  }catch{foto.tenuta=false;k.dire('La memoria del telefono è piena: la foto vale per questa cartolina, ma non la posso tenere.')}
  return foto;
 }
}
