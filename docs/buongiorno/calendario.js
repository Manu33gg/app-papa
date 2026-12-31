// «Promemoria nel calendario», nelle impostazioni dell'app aperta dal sito (nell'APK ci sono già i promemoria del telefono).
// Un sito non può suonare a un'ora precisa: lo fa il calendario. Si apre Google Calendar con l'evento già scritto, oppure si scarica un file per un altro calendario.
// Non parte niente da solo: l'evento esiste solo se papà tocca «Salva».
export const MOMENTI={
 mattina:{ora:'08:00',titolo:'Buongiorno: manda la cartolina',nota:'La cartolina del buongiorno è pronta: '},
 sera:{ora:'20:30',titolo:'Buonanotte: manda la cartolina',nota:'La cartolina della buonanotte è pronta: '}};
const DURATA=10,due=n=>String(n).padStart(2,'0'),oraBuona=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v||'');
// ora del posto dove si trova il telefono, senza fuso: «alle 8» resta alle 8 anche con l'ora legale
const locale=d=>d.getFullYear()+due(d.getMonth()+1)+due(d.getDate())+'T'+due(d.getHours())+due(d.getMinutes())+'00';
const universale=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
/** La prossima volta che saranno le «hh:mm»: oggi se deve ancora venire, se no domani. */
export function prossima(ora,adesso=new Date()){const [h,m]=ora.split(':').map(Number),d=new Date(adesso);d.setHours(h,m,0,0);if(d<=adesso){d.setDate(d.getDate()+1);d.setHours(h,m,0,0)}return d}

/** L'indirizzo che apre Google Calendar con l'evento di ogni giorno già compilato. */
export function linkGoogle(momento,ora,app,adesso=new Date()){
 const x=MOMENTI[momento],da=prossima(ora,adesso),a=new Date(da);a.setMinutes(a.getMinutes()+DURATA);
 const q={action:'TEMPLATE',text:x.titolo,dates:locale(da)+'/'+locale(a),recur:'RRULE:FREQ=DAILY',details:x.nota+app,crm:'AVAILABLE'};
 return 'https://calendar.google.com/calendar/render?'+Object.entries(q).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
}
/** Le righe di un file .ics non possono superare 75 byte: quelle lunghe continuano sotto, dopo uno spazio. */
const piega=riga=>{const out=[];let pezzo='',peso=0;for(const c of riga){const n=new TextEncoder().encode(c).length;if(peso+n>73){out.push(pezzo);pezzo=' ';peso=1}pezzo+=c;peso+=n}return [...out,pezzo].join('\r\n')};
const pulito=t=>t.replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
/** Un file .ics con un evento al giorno per ogni momento scelto, e l'avviso all'ora esatta. Stesso UID ogni volta: rifarlo con un'altra ora lo sposta, non lo raddoppia. */
export function fileIcs(orari,app,adesso=new Date()){
 const eventi=Object.entries(orari).flatMap(([momento,ora])=>{const x=MOMENTI[momento];return ['BEGIN:VEVENT','UID:buongiorno-di-papa-'+momento+'@'+new URL(app).hostname,'SEQUENCE:'+Math.floor(adesso/1000),'DTSTAMP:'+universale(adesso),'DTSTART:'+locale(prossima(ora,adesso)),'DURATION:PT'+DURATA+'M','RRULE:FREQ=DAILY',
  'SUMMARY:'+pulito(x.titolo),'DESCRIPTION:'+pulito(x.nota+app),'URL:'+app,'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+pulito(x.titolo),'TRIGGER:PT0S','END:VALARM','END:VEVENT']});
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Buongiorno di papa//Promemoria//IT','CALSCALE:GREGORIAN','METHOD:PUBLISH',...eventi,'END:VCALENDAR',''].map(piega).join('\r\n');
}

export function monta(){
 const pagina=document.querySelector('#impostazioni');if(!pagina||document.querySelector('#promCalendario'))return;
 const KEY='buongiorno-calendario',app=new URL('./',location.href).href,box=document.createElement('details');box.id='promCalendario';box.className='subcard';
 let orari={};try{orari=JSON.parse(localStorage.getItem(KEY))||{}}catch{}for(const k in MOMENTI)if(!oraBuona(orari[k]))orari[k]=MOMENTI[k].ora;
 const riga=(k,nome,quale)=>`<div class="promRiga"><label>${nome}<input type="time" name="${k}" required value="${orari[k]}"></label><a class="primary" data-momento="${k}" target="_blank" rel="noopener noreferrer">Metti il promemoria nel calendario<span class="visuallyHidden"> (${quale}, si apre Google Calendar)</span></a></div>`;
 box.innerHTML='<summary>Promemoria nel calendario</summary><p>Ogni giorno, all’ora che scegli, il calendario ti ricorda la cartolina. Tocca il tasto: si apre Google Calendar con tutto già scritto e tu tocchi «Salva».</p>'+
  riga('mattina','Buongiorno alle','mattina')+riga('sera','Buonanotte alle','sera')+
  '<p>Prima di salvare guarda che ci sia «Ogni giorno» e che l’avviso arrivi all’ora giusta, non mezz’ora prima. Se non salvi non succede niente; per cambiarlo o toglierlo si fa dal calendario.</p>'+
  '<p>Usi un altro calendario? Scarica il file e aprilo: dentro ci sono tutti e due i promemoria.</p><button type="button" id="promFile">Scarica il file per il calendario</button><p id="promStato" role="status"></p>';
 const primo=pagina.querySelector('details');primo?pagina.insertBefore(box,primo):pagina.append(box);
 const campi=[...box.querySelectorAll('input[type=time]')],leggi=()=>{for(const c of campi)if(oraBuona(c.value))orari[c.name]=c.value;return orari};
 const collega=()=>{leggi();for(const a of box.querySelectorAll('a[data-momento]'))a.href=linkGoogle(a.dataset.momento,orari[a.dataset.momento],app)};
 collega();for(const c of campi)c.onchange=()=>{collega();try{localStorage.setItem(KEY,JSON.stringify(orari))}catch{}};
 // l'indirizzo si rifà al momento del tocco: se la pagina è aperta da ieri, il primo giorno deve essere quello giusto
 box.addEventListener('pointerdown',collega,true);box.addEventListener('focusin',collega);
 box.querySelector('#promFile').onclick=()=>{
  const url=URL.createObjectURL(new Blob([fileIcs(leggi(),app)],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='promemoria-buongiorno.ics';box.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  box.querySelector('#promStato').textContent='File scaricato: «promemoria-buongiorno.ics». Aprilo e scegli il tuo calendario.';
 };
}
