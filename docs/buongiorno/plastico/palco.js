// Il palco del plastico: carica three.js e il mondo, tiene il passo (mai più di 30 fotogrammi al secondo, fermo se la pagina è nascosta), ascolta le dita,
// gira il tavolo verso il pezzo che arriva, si accorge se il telefono fatica o perde la grafica. Che cosa c'è scritto nella pagina lo decide pagina.js.
const PASSO=1000/30,LENTO=45,LENTISSIMO=190;                 // millisecondi: fra un fotogramma e l'altro; sopra LENTO si disegna più piccolo; sopra LENTISSIMO si sta fermi
const tra=(v,a,b)=>Math.max(a,Math.min(b,v));

/** Il telefono sa fare il 3D? (three.js vuole WebGL 2.) */
export function ha3D(){
 try{const g=document.createElement('canvas').getContext('webgl2');if(!g)return false;g.getExtension('WEBGL_lose_context')?.loseContext();return true}catch{return false}
}

/**
 * Prepara un mondo dentro il riquadro box. numero: 1, 2 o 3 (mondo-1.js…). calma: poco movimento. densita: quella che andava bene l'ultima volta.
 * cartellino: l'elemento con il nome accanto al pezzo. tocco({che, x, y}): che = 'treno', il numero del pezzo o 0. guasto(perche): la grafica si è persa.
 * mosso(): papà ha mosso la camera. lento(densita): il telefono fatica, si è scesi a questa densità.
 */
export async function creaPalco({box,numero,calma=false,densita=0,cartellino,tocco=()=>{},mosso:mosso_=()=>{},guasto=()=>{},lento=()=>{}}){
 const [THREE,mondo]=await Promise.all([import('./tre.min.js'),import('./mondo-'+numero+'.js')]),tela=document.createElement('canvas');
 tela.setAttribute('role','img');box.prepend(tela);
 let p;try{p=mondo.creaPlastico({THREE,canvas:tela,opzioni:{calma}})}catch(e){tela.remove();throw e}
 const stato={pezzi:0,ora:12,stagione:'estate',tempo:'sereno',neve:0,arrivo:1,vista:'tavolo'};
 let W=0,H=0,d=tra(densita||window.devicePixelRatio||1,1,2),s=0,quadro=0,dentro=false,prima=0,acceso=false,chiuso=false,fermo=false,altrove=false,serve=true,contati=0,somma=0,scena=null,tenuto=null,etichetta=null;

 // ---- la misura
 function misura(forza=false){
  const w=box.clientWidth,h=box.clientHeight;if(chiuso||altrove||w<2||h<2||(!forza&&w===W&&h===H))return;
  W=w;H=h;adatta();
 }
 /** (Certi mondi si danno da soli le misure della tela: qui si riscrivono sempre.) */
 function adatta(){p.ridimensiona(W,H,d);tela.style.width=W+'px';tela.style.height=H+'px';serve=true;svegliati()}
 const occhio=typeof ResizeObserver==='function'?new ResizeObserver(()=>misura()):null;occhio?.observe(box);

 // ---- il tempo che passa
 function imposta(x){Object.assign(stato,x);p.imposta({...stato});serve=true;svegliati()}
 function passo(t){
  quadro=0;if(!acceso||chiuso)return;
  if(prima&&t-prima<PASSO-3){quadro=requestAnimationFrame(passo);return}
  const ms=prima?t-prima:PASSO,dt=Math.min(120,ms)/1000,inScena=!!scena||!!tenuto;prima=t;dentro=true;
  if(scena)recitaUnPo(dt);if(tenuto)spingi(dt);
  if(!fermo||inScena||serve){
   if(!fermo||inScena)s+=dt;serve=false;
   try{p.disegna(s)}catch(e){console.warn('Il plastico si è fermato:',e);dentro=false;chiudi();guasto('errore');return}
   mettiCartellino();tieniIlPasso(ms);
  }
  dentro=false;if(!fermo||scena||tenuto||serve)quadro=requestAnimationFrame(passo);
 }
 /** Quando il telefono fatica i fotogrammi non corrono da soli: chi cambia qualcosa ne chiede uno. */
 function svegliati(){if(acceso&&!chiuso&&!quadro&&!dentro){if(fermo)prima=0;quadro=requestAnimationFrame(passo)}}
 function riparti(){if(chiuso)return;acceso=true;prima=0;contati=0;somma=0;serve=true;svegliati()}
 function ferma(){acceso=false;cancelAnimationFrame(quadro);quadro=0;tenuto=null}
 /** Ogni venti fotogrammi (o due secondi e mezzo) si guarda la media: se è lenta si abbassa la densità; se non basta, si disegna solo quando serve. */
 function tieniIlPasso(ms){
  if(++contati<5||fermo)return;somma+=ms;const n=contati-4;if(n<20&&somma<2500)return;
  const media=somma/n;contati=4;somma=0;if(media<=LENTO)return;
  if(d>1.01){d=media>LENTISSIMO?1:Math.max(1,d*.74);contati=0;adatta();lento(d)}else if(media>LENTISSIMO){fermo=true;lento(d)}
 }

 // ---- piccole scene: durano un tempo, poi si va avanti
 /** (Se ne comincia una mentre un'altra non è finita, quella di prima va subito alla fine: nessuno resta ad aspettare.) */
 const recita=(dura,fa,x={})=>new Promise(ok=>{const q=scena;scena=null;if(q){q.fa(1,0);q.ok()}scena={t:0,dura,fa,ok,...x};svegliati()});
 function recitaUnPo(dt){const q=scena;q.t+=dt;const u=Math.min(1,q.t/q.dura);if(q.fa(u,dt)===false||u>=1){if(scena===q)scena=null;q.ok()}}
 /** Chi ha fretta tocca lo schermo: la scena in corso va subito alla fine. */
 function salta(){if(!scena?.saltabile)return false;scena.t=scena.dura;return true}

 /** Da che parte del tavolo sta un punto dello schermo, visto da chi guarda: 0 = davanti, π = in fondo. Vicino al centro va bene dappertutto. */
 const angolo=(x,y)=>{const a=(x-W/2)*.66,b=y-H*.52;return Math.hypot(a,b)<W*.09?0:Math.atan2(a,b)};
 /** Gira il tavolo finché il pezzo numero n è dalla parte di chi guarda. */
 async function davanti(n,{subito=false}={}){
  if(stato.vista==='treno')return;
  // un pezzo ancora per aria si guarda dove cadrà
  let giu=0;if(n===stato.pezzi&&stato.arrivo<1){const su=p.punto(n).y;p.imposta({...stato,arrivo:1});giu=p.punto(n).y-su;p.imposta({...stato})}
  const dove=()=>{const q=p.punto(n);return Number.isFinite(q?.x)&&Number.isFinite(q?.y)?angolo(q.x,q.y+giu):0};
  if(Math.abs(dove())<.5)return;
  if(calma||fermo||subito){for(let i=0;i<4&&Math.abs(dove())>.35;i++){p.gira(-dove()/.007,0);p.disegna(s)}serve=true;svegliati();return}
  await recita(1.6,(u,dt)=>{const a=dove();if(Math.abs(a)<.28)return false;p.gira(-Math.sign(a)*Math.min(2,Math.abs(a)*2.6)*Math.min(1,u*6+.15)*dt/.007,0)},{saltabile:true});
 }
 /** Vicino al pezzo n (0: di nuovo al tavolo). Se il mondo non sa avvicinarsi si gira il tavolo finché il pezzo è davanti. */
 let accanto=0,inArrivo=false;const vola=typeof p.inquadra==='function';
 async function vicino(n){
  if(stato.vista==='treno'||chiuso)return;if(!vola){if(n)await davanti(n);return}
  if(n===accanto)return;const da=accanto;accanto=n;p.inquadra(n);serve=true;svegliati();if(calma)return;
  // quando i fotogrammi non corrono da soli si disegna finché la camera è arrivata: quanto ci mette lo sa solo il mondo
  let x=NaN,y=NaN;await recita(fermo?5:n?1.3:2.05,(u,dt)=>{if(!fermo)return;const q=p.punto(n||da),ferma=Math.hypot(q.x-x,q.y-y)<.5;x=q.x;y=q.y;return u<.25||!ferma});
 }
 /** Il pezzo numero n scende dall'alto e si posa. dura: secondi. */
 async function arriva(n,{dura=2}={}){
  if(calma){imposta({pezzi:n,arrivo:1});await vicino(n);return}
  inArrivo=true;imposta({pezzi:n,arrivo:0});await vicino(n);if(!chiuso)await recita(dura,u=>{imposta({arrivo:u})},{saltabile:true});inArrivo=false;
 }

 // ---- il cartellino con il nome, vicino al pezzo
 function indica(n,testo,secondi=7){etichetta=n?{n,resta:secondi,t:s,w:0,h:0}:null;if(n)cartellino.textContent=testo;cartellino.hidden=true;serve=true;svegliati()}
 function mettiCartellino(){
  const e=etichetta;if(!e)return;const q=p.punto(e.n);e.resta-=Math.max(0,s-e.t);e.t=s;
  if(e.resta<=0){etichetta=null;cartellino.hidden=true;return}
  const si=q&&q.visibile&&stato.vista!=='treno';cartellino.hidden=!si;if(!si)return;
  if(!e.w){e.w=cartellino.offsetWidth;e.h=cartellino.offsetHeight}
  const x=tra(q.x-e.w/2,6,Math.max(6,W-e.w-6)),y=tra(q.y-e.h-13,6,Math.max(6,H-e.h-6));
  cartellino.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';cartellino.style.setProperty('--punta',tra(q.x-x,14,e.w-14).toFixed(1)+'px');
 }

 // ---- le dita: uno gira, due avvicinano, un tocco chiede che cos'è
 /** Mentre il pezzo nuovo sta scendendo la camera non si tocca; se no si muove (attorno al tavolo, o attorno al pezzo che si guarda da vicino). */
 const muovi=fa=>{if(accanto&&inArrivo)return;fa();mosso_();serve=true;svegliati()};
 const dita=new Map();let mosso=0,giuDa=0,lontane=0;
 const distanza=()=>{const [a,b]=[...dita.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 tela.addEventListener('pointerdown',e=>{
  if(e.button>0)return;try{tela.setPointerCapture(e.pointerId)}catch{/* il dito è già via */}
  dita.set(e.pointerId,{x:e.clientX,y:e.clientY});if(dita.size===1){mosso=0;giuDa=performance.now()}else{mosso=99;if(dita.size===2)lontane=distanza()}
 });
 tela.addEventListener('pointermove',e=>{
  const a=dita.get(e.pointerId);if(!a)return;const dx=e.clientX-a.x,dy=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;
  if(dita.size===1){mosso+=Math.abs(dx)+Math.abs(dy);if(mosso>9)muovi(()=>p.gira(dx,dy))}
  else if(dita.size===2){const l=distanza();if(lontane>0&&l>0)muovi(()=>p.avvicina(l/lontane));lontane=l}
 });
 const via=e=>{
  if(!dita.delete(e.pointerId))return;if(dita.size===2)lontane=distanza();
  if(e.type==='pointerup'&&!dita.size&&mosso<=9&&performance.now()-giuDa<600&&!salta()){const r=tela.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;tocco({che:sotto(x,y),x,y})}
 };
 tela.addEventListener('pointerup',via);tela.addEventListener('pointercancel',via);
 tela.addEventListener('wheel',e=>{e.preventDefault();muovi(()=>p.avvicina(Math.exp(-tra(e.deltaY,-240,240)*.0014)))},{passive:false});
 /** Che cosa c'è sotto il dito. Se il mondo non lo sa dire, il pezzo più vicino. */
 function sotto(x,y){
  if(typeof p.quale==='function'){const q=p.quale(x,y);return q==='treno'||(Number.isInteger(q)&&q>0&&q<=stato.pezzi)?q:0}
  let meglio=0,misura=42;for(let n=1;n<=stato.pezzi;n++){const q=p.punto(n),l=q.visibile?Math.hypot(q.x-x,q.y+8-y):99;if(l<misura){misura=l;meglio=n}}return meglio;
 }
 // ---- i quattro tasti: un tocco fa un passo, tenendo premuto si continua
 function spingi(dt){const {dx,k}=tenuto,t=tenuto.t+=dt;if(tenuto.lasciato&&t>.34){tenuto=null;return}if(dx)p.gira(dx*dt*245,0);else p.avvicina(Math.exp(k*dt*.95))}
 function premi(dx,k){muovi(()=>{if(!calma&&!fermo)tenuto={dx,k,t:0,lasciato:false};else if(dx)p.gira(dx*80,0);else p.avvicina(Math.exp(k*.32))})}
 const lascia=()=>{if(tenuto)tenuto.lasciato=true};

 tela.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!chiuso){chiudi();guasto('perso')}});

 /** Disegna la scena a un'altra misura (la foto, il video) e poi rimette tutto com'era. fa({tela, disegna(secondi, stato), gira}) */
 async function conMisura(w,h,dens,fa){
  const andava=acceso;ferma();altrove=true;
  try{p.ridimensiona(w,h,dens);return await fa({tela,secondi:s,stato:{...stato},disegna:(sec,x={})=>{p.imposta({...stato,...x});p.disegna(sec)},gira:(dx,dy)=>p.gira(dx,dy)})}
  finally{altrove=false;if(!chiuso){p.imposta({...stato});misura(true);p.disegna(s);if(andava)riparti()}}
 }
 function chiudi(){
  if(chiuso)return;ferma();chiuso=true;occhio?.disconnect();cartellino.hidden=true;try{p.distruggi()}catch{/* era già rotto */}
  try{tela.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()}catch{/* già perso */}tela.remove();
 }
 /** Il primo fotogramma, subito: è quello che prepara gli shader, il più lungo di tutti. */
 const primo=()=>{p.disegna(s)};
 /** Salire e scendere dal treno è un salto secco: l'immagine di prima resta sopra e svanisce. (Chi sale guardando un pezzo da vicino, quando scende ritrova tutto il tavolo.) */
 function treno(si){
  let velo=null;if(!calma&&acceso)try{velo=document.createElement('canvas');velo.width=tela.width;velo.height=tela.height;velo.getContext('2d').drawImage(tela,0,0);velo.className='velo';tela.after(velo)}catch{velo=null}
  indica(0);if(accanto){accanto=0;p.inquadra(0)}imposta({vista:si?'treno':'tavolo'});if(velo){setTimeout(()=>velo.classList.add('via'),60);setTimeout(()=>velo.remove(),800)}
 }
 misura(true);
 return {PEZZI:mondo.PEZZI,tela,primo,treno,imposta,arriva,davanti,vicino,indica,premi,lascia,riparti,ferma,salta,conMisura,chiudi,
  descrivi(t){tela.setAttribute('aria-label',t)},
  get stato(){return {...stato}},get densita(){return d},get fermo(){return fermo},get accanto(){return accanto},vola,get secondi(){return s},get misure(){return [W,H]},get mondo(){return p}};
}
