// Quello che si vede delle lettere: il trenino che arriva in fondo allo schermo con la busta, il foglio che si apre e il cassetto in Archivio.
// Si carica solo quando c'è una lettera (posta.js) o quando si scrive (scrivi.js). Chi ha chiesto meno movimento trova la busta già ferma.
import {disegno,treno,busta,campagna} from './disegni.js';
import {giornoDi,nelCassetto} from './lettere.js';

const crea=(tag,testo,classe)=>{const e=document.createElement(tag);if(testo!=null)e.textContent=testo;if(classe)e.className=classe;return e};
const tasto=(testo,fa,classe)=>{const b=crea('button',testo,classe);b.type='button';b.onclick=fa;return b};
export const calmo=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch{return false}};
const data=(iso,come={day:'numeric',month:'long',year:'numeric'})=>new Intl.DateTimeFormat('it-IT',{...come,timeZone:'UTC'}).format(new Date(iso+'T12:00:00Z'));
/** Lo stile arriva insieme alla prima lettera: si aspetta, se no la busta comparirebbe senza vestito. */
let vestito;const stile=()=>vestito||=new Promise(ok=>{
 if(document.querySelector('link[href$="lettere.css"]'))return ok();
 const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('lettere.css',import.meta.url).href;l.onload=l.onerror=()=>ok();document.head.append(l);
});

// ---- il trenino
/**
 * Fa arrivare il trenino in fondo allo schermo, sopra la pagina e senza bloccarla. Finisce con {esito, da}: 'apri' se si tocca la busta (da: dov'era la busta
 * in quel momento), 'dopo' se si rimanda, 'via' se la striscia viene tolta da fuori (togli). carico: 'busta', 'chiusa' (c'è ma non si apre) o '' (carro vuoto).
 */
let striscia=null;
export async function arrivo({testo='C’è una lettera per te',carico='busta',sera=false,no='Dopo'}={}){
 await stile();striscia?.togli();
 return new Promise(fatto=>{
  const fermo=calmo(),box=crea('section',null,'posta'+(sera?' sera':'')+(fermo?' ferma':'')+(carico==='busta'?'':' parla')),scena=crea('div',null,'postaScena'),strada=crea('div',null,'postaStrada'),sopra=crea('div',null,'postaSopra'),cartello=crea('p',testo,'postaCartello'),voce=crea('p',null,'visuallyHidden'),via=tasto(no,()=>chiudi('dopo'),'postaDopo');
  box.id='posta';box.setAttribute('aria-label','La posta');scena.setAttribute('aria-hidden','true');strada.setAttribute('aria-hidden','true');cartello.setAttribute('aria-hidden','true');voce.setAttribute('role','status');
  scena.innerHTML=campagna(sera)+'<div class="postaBinari"></div>';strada.innerHTML='<div class="postaTreno">'+(fermo?(carico?busta.piccola:''):treno({busta:!!carico}))+'</div>';
  sopra.append(cartello,via);box.append(scena,strada,sopra,voce);
  const convoglio=strada.firstElementChild,bustina=strada.querySelector('.bustina'),moti=[],si=carico==='busta'&&tasto('',()=>chiudi('apri'),'postaApri');
  if(si){si.setAttribute('aria-label','Apri la lettera');box.insertBefore(si,sopra)}                       // si tocca dappertutto: la busta, il treno, il cartello
  let finito=false;
  const chiudi=(esito,subito=esito==='via')=>{
   if(finito)return;finito=true;const r=bustina?.getBoundingClientRect(),da=esito==='apri'&&r?.width?{x:r.left,y:r.top,w:r.width,h:r.height}:null;striscia=null;document.body.classList.remove('conPosta');
   for(const m of moti)m.cancel();
   const togli=()=>box.remove();box.inert=true;if(esito==='apri'&&bustina)bustina.style.visibility='hidden';
   if(fermo||subito||!box.animate)togli();
   else{
    // il trenino riparte: chi ha preso la busta lo vede andare via con il carro vuoto, chi la rimanda lo vede ripartire con la busta
    parti(convoglio,box,moti,true);
    box.animate([{transform:'none',opacity:1},{transform:'none',opacity:1,offset:.6},{transform:'translateY(100%)',opacity:.6}],{duration:esito==='apri'?900:700,easing:'ease-in',fill:'forwards'}).onfinish=togli;
   }
   fatto({esito,da});
  };
  striscia={togli:piano=>chiudi('via',!piano)};
  // quanto è alta: lo spazio che c'è sotto «Invia su WhatsApp», così quel tasto resta libero anche mentre il trenino aspetta
  const invia=document.querySelector('#share')?.getBoundingClientRect(),libero=invia?.height?innerHeight-invia.bottom-10:0;box.style.setProperty('--alta',Math.round(Math.max(118,Math.min(228,libero||200)))+'px');
  document.body.append(box);document.body.classList.add('conPosta');document.body.style.setProperty('--posta',box.offsetHeight+'px');
  // dove sotto non c'è abbastanza posto (telefono piccolo, fascia «Installa» ancora aperta) la pagina sale di quel poco che basta a lasciare «Invia» scoperto
  const manca=invia?.height?invia.bottom+8-(innerHeight-box.offsetHeight):0;if(manca>0)scrollBy({top:manca,behavior:fermo?'auto':'smooth'});
  const dillo=()=>{voce.textContent=testo};                                // scritto dopo, così chi usa il lettore di schermo lo sente arrivare
  if(fermo||!box.animate){setTimeout(dillo,30);return}
  box.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.3,1)'});
  sopra.style.opacity=0;setTimeout(()=>{if(finito)return;dillo();sopra.style.opacity='';sopra.animate([{transform:'translateY(-120%)',opacity:0},{transform:'translateY(5%)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:420,easing:'ease-out'})},1450);
  parti(convoglio,box,moti,false,()=>{
   if(finito||!bustina)return;const salta=bustina.closest('.sulCarro');
   // la busta fa un saltello quando il treno si ferma, poi ogni tanto si muove appena: qualche volta, non per sempre
   moti.push(salta.animate([{transform:'none'},{transform:'translateY(-9px) rotate(-3deg)',offset:.3},{transform:'none',offset:.6},{transform:'translateY(-3px) rotate(1.5deg)',offset:.8},{transform:'none'}],{duration:520,easing:'ease-out'}));
   if(si)moti.push(salta.animate([{transform:'none'},{transform:'none',offset:.8},{transform:'rotate(-3.5deg) translateY(-2px)',offset:.86},{transform:'rotate(3deg)',offset:.92},{transform:'none'}],{duration:3600,delay:900,iterations:5}));
  });
 });
}
/** Toglie la striscia, se c'è: subito (papà ha cambiato pagina) oppure piano, facendo ripartire il treno. */
export const togliStriscia=piano=>striscia?.togli(piano);
export const inStazione=()=>!!striscia;

/** Il treno entra da destra e si ferma in mezzo, oppure riparte verso sinistra. Le ruote girano di quanto serve per la strada che fa. */
function parti(convoglio,box,moti,via,poi){
 const w=convoglio.offsetWidth,qui=convoglio.getBoundingClientRect(),tutto=box.getBoundingClientRect(),strada=via?qui.right-tutto.left+20:tutto.right-qui.left+20,dura=via?900:2350,come={duration:dura,easing:via?'cubic-bezier(.5,0,.9,.6)':'cubic-bezier(.13,.62,.32,1)',fill:'both'},scala=w/372,gradi=r=>strada/(r*scala)*180/Math.PI;
 const corre=convoglio.animate(via?[{transform:'none'},{transform:`translateX(${-strada}px)`}]:[{transform:`translateX(${strada}px)`},{transform:'none'}],come),gira=(e,r,verso=1)=>moti.push(e.animate(via?[{transform:'rotate(0deg)'},{transform:`rotate(${-verso*gradi(r)}deg)`}]:[{transform:`rotate(${verso*gradi(r)}deg)`},{transform:'rotate(0deg)'}],come));
 for(const e of convoglio.querySelectorAll('.ruota'))gira(e,+e.dataset.raggio);
 const b=convoglio.querySelector('.biella');if(b){gira(b,17);gira(b.querySelector('.contro'),17,-1)}
 // gli sbuffi restano indietro finché il treno corre, poi salgono dritti
 for(let i=0;i<(via?4:11);i++){
  const s=crea('i',null,'sbuffo'),q=i/(via?4:11),dopo=via?i*140:q*3100,indietro=via?70:120*Math.max(0,1-q*1.35),grande=(.7+((i*37)%10)/18)*scala*1.15;convoglio.append(s);
  s.animate([{transform:`translate(0,0) scale(${grande*.3})`,opacity:0},{transform:`translate(${indietro*.25*scala}px,${-14*scala}px) scale(${grande*.75})`,opacity:.95,offset:.2},{transform:`translate(${(indietro+(i%3)*6)*scala}px,${-(46+(i%4)*7)*scala}px) scale(${grande*1.7})`,opacity:0}],{duration:1150+(i%3)*160,delay:dopo,easing:'ease-out',fill:'both'}).onfinish=()=>s.remove();
 }
 corre.onfinish=()=>{if(via)return;corre.cancel();moti.push(convoglio.animate([{transform:'none'},{transform:`translateX(${-5*scala}px)`,offset:.35},{transform:`translateX(${2*scala}px)`,offset:.7},{transform:'none'}],{duration:340,easing:'ease-out'}));poi?.()};
}

// ---- il foglio
/** La lettera come si legge: un foglio di cartoncino con i tagli tondi dei biglietti del treno, il disegno, la data timbrata, le parole e la firma. */
export function foglio(b){
 const f=crea('article',null,'foglio'),testa=crea('div',null,'foglioTesta'),figura=crea('div',null,'foglioDisegno'),lungo=[...b.testo].length,giorno=giornoDi(b);
 figura.innerHTML=disegno(b.disegno);testa.append(figura);
 if(giorno){const t=crea('time',null,'foglioTimbro');t.dateTime=giorno;t.append(crea('b',data(giorno,{day:'numeric'})),crea('span',data(giorno,{month:'short'}).replace('.','')),crea('span',giorno.slice(0,4)));t.setAttribute('aria-label',data(giorno));testa.append(t)}
 f.append(testa,crea('p',b.testo,'foglioTesto '+(lungo<=60?'corto':lungo<=130?'medio':'lungo')));if(b.firma)f.append(crea('p',b.firma,'foglioFirma'));
 f.tabIndex=-1;return f;
}
const breve=(t,n)=>{const s=t.replace(/\s+/g,' ');return [...s].length>n?[...s].slice(0,n-1).join('').trim()+'…':s};
/** La risposta già pronta: papà può cambiarla prima di mandarla. */
export const risposta=b=>'Ho letto la tua lettera: «'+breve(b.testo,90)+'». Grazie! 🚂';
/** Condivide un testo; dove non si può lo copia. Dice che cosa è successo: 'mandato', 'copiato', 'lasciato' o 'niente'. */
export async function condividi(testo){
 if(navigator.share){try{await navigator.share({text:testo});return 'mandato'}catch(e){if(e?.name==='AbortError')return 'lasciato'}}
 try{await navigator.clipboard.writeText(testo);return 'copiato'}catch{const a=crea('textarea');a.value=testo;(document.querySelector('dialog[open]')||document.body).append(a);a.select();let si=false;try{si=document.execCommand('copy')}catch{}a.remove();return si?'copiato':'niente'}
}
/**
 * Apre la lettera a tutto schermo: la busta vola al centro, si apre e ne esce il foglio. Finisce con 'chiuso' oppure 'altro' (vuole la prossima).
 * da: dov'era la busta sul carro. nota: la riga piccola in fondo. altro: ce n'è un'altra da aprire. subito: senza busta (si sta rileggendo).
 */
export async function apriLettera(b,{da=null,nota='',altro=false,subito=false,rispondi=true}={}){
 await stile();
 return new Promise(fatto=>{
  const finestra=crea('dialog',null,'lettera'),tavolo=crea('div',null,'letteraTavolo'),f=foglio(b),tasti=crea('div',null,'letteraTasti'),piccola=crea('p',nota,'letteraNota'),prima=document.activeElement;
  finestra.setAttribute('aria-label',b.firma?'Lettera di '+b.firma:'Lettera');let esito='chiuso';const chiudi=e=>{esito=e;finestra.close()};
  piccola.setAttribute('role','status');
  if(rispondi)tasti.append(tasto('Rispondi',async()=>{const r=await condividi(risposta(b));if(r==='copiato')piccola.textContent='Risposta copiata: apri WhatsApp e incollala.';if(r==='niente')piccola.textContent='Qui non riesco a preparare la risposta: scrivila tu in WhatsApp.'},'primary'));
  if(altro)tasti.append(tasto('Ce n’è un’altra',()=>chiudi('altro')));tasti.append(tasto('Chiudi',()=>chiudi('chiuso')));
  tavolo.append(f,tasti,piccola);finestra.append(tavolo);document.body.append(finestra);
  finestra.addEventListener('click',e=>{if(e.target===finestra||e.target===tavolo)chiudi('chiuso')});
  finestra.addEventListener('close',()=>{finestra.remove();try{prima?.isConnected&&prima.focus({preventScroll:true})}catch{}fatto(esito)});
  finestra.showModal();f.focus({preventScroll:true});
  if(subito||calmo()||!f.animate)return;
  // la busta grande, a pezzi: il dietro, il davanti che nasconde il foglio finché è dentro, la linguetta che si alza
  const apre=crea('div',null,'apertura');apre.setAttribute('aria-hidden','true');apre.innerHTML=`<div class="dietro">${busta.dietro}</div><div class="davanti">${busta.davanti}</div><div class="linguetta"><div class="gira"><div>${busta.linguetta}</div><div class="interno">${busta.interno}</div></div></div>`;tavolo.prepend(apre);
  const [dietro,davanti,linguetta]=apre.children,q=f.getBoundingClientRect(),a=apre.getBoundingClientRect(),k=Math.min(.7,(a.width-26)/q.width,(a.height-10)/q.height),dx=a.left+a.width/2-q.left-q.width/2,dy=a.top+a.height/2-q.top-q.height/2;
  const da0=da?`translate(${da.x+da.w/2-a.left-a.width/2}px,${da.y+da.h/2-a.top-a.height/2}px) scale(${da.w/a.width})`:'translateY(40px) scale(.5)',vola={duration:430,easing:'cubic-bezier(.3,.1,.2,1)',fill:'backwards'};
  for(const e of [dietro,davanti,linguetta])e.animate([{transform:da0,opacity:da?1:0},{transform:'none',opacity:1}],vola);
  const T=(e,passi,delay,duration,easing='ease-in-out')=>e.animate(passi,{delay,duration,easing,fill:'both'});
  T(linguetta.firstElementChild,[{transform:'perspective(900px) rotateX(0deg)'},{transform:'perspective(900px) rotateX(178deg)'}],430,330);T(linguetta,[{zIndex:4},{zIndex:1}],600,1,'step-end');   // alzata, passa dietro al foglio
  const esce=T(f,[{transform:`translate(${dx}px,${dy}px) scale(${k})`,opacity:0},{transform:`translate(${dx}px,${dy}px) scale(${k})`,opacity:1,offset:.04},{transform:`translate(${dx}px,${dy-a.height*.42}px) scale(${k})`,opacity:1,offset:.45},{transform:'none',opacity:1}],700,760,'cubic-bezier(.3,.7,.3,1)');
  for(const e of [dietro,davanti,linguetta])T(e,[{transform:'none',opacity:1},{transform:'translateY(46vh)',opacity:0}],1040,420,'ease-in');
  T(tasti,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],1340,260);T(piccola,[{opacity:0},{opacity:1}],1400,260);
  const sopra=T(f,[{zIndex:2},{zIndex:5}],1060,1,'step-end');esce.onfinish=()=>{esce.cancel();sopra.cancel();apre.remove()};
 });
}

// ---- il cassetto in Archivio
/** Come si chiama il cassetto: con il nome di chi firma, se è uno solo. */
export function nomeCassetto(lista){const firme=[...new Set(lista.map(b=>b.firma).filter(Boolean))];return firme.length===1?'Le lettere di '+firme[0]:'Le tue lettere'}
/** Mette nella pagina Archivio il cassetto con le lettere arrivate (o lo aggiorna). Se non ce n'è nessuna il cassetto non esiste. rileggi(lettera) la apre. */
export async function montaCassetto(lista,oggi,rileggi){
 const pagina=document.querySelector('#archivio');if(!pagina)return;const sue=nelCassetto(lista,oggi);let box=document.querySelector('#cassetto');
 if(!sue.length){box?.remove();return}
 await stile();if(!box){box=crea('details',null,'subcard cassetto');box.id='cassetto';box.append(crea('summary'),crea('div',null,'cassettoLista'));pagina.insertBefore(box,document.querySelector('#history'))}
 const chiuse=sue.filter(b=>!b.letto).length;box.firstElementChild.textContent=nomeCassetto(sue)+(chiuse?' · '+(chiuse===1?'una da aprire':chiuse+' da aprire'):'');if(chiuse)box.open=true;
 box.lastElementChild.replaceChildren(...sue.map(b=>{
  const r=crea('article'),figura=crea('span',null,'cassettoFigura'),parole=crea('div'),g=giornoDi(b);figura.innerHTML=b.letto?disegno(b.disegno):busta.piccola;
  parole.append(crea('strong',b.letto?breve(b.testo,60):'Una lettera da aprire'),crea('small',b.letto?(g?data(g):''):'È arrivata con il trenino'));
  const apri=tasto(b.letto?'Rileggi':'Apri',()=>rileggi(b,figura.getBoundingClientRect()));apri.setAttribute('aria-label',b.letto?'Rileggi: '+breve(b.testo,60):'Apri la lettera');r.append(figura,parole,apri);return r;
 }));
}
