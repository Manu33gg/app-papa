import {letta,salva,diPrima} from './copia.js';

export function remoteURL(input){
 if(typeof input!=='string'||!input.trim())return '';
 try{const u=new URL(input.trim());if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return '';
  let p=u.pathname.replace(/\/+$/,'');if(!p.endsWith('/arena.json')){
   if(p.endsWith('/data/arena'))p+='/arena.json';else p=p.replace(/\/(arena|buongiorno)$/,'')+'/data/arena/arena.json'
  }u.pathname=p;u.hash='';return u.href;
 }catch{return ''}
}
export function localGet(key){try{return localStorage.getItem(key)}catch{return null}}
export function localSet(key,value){try{localStorage.setItem(key,value)}catch{}}
export const localURL=new URL('../data/arena/arena.json',location.href);
const example=new URLSearchParams(location.search).get('prova');
export const fixture=example&&/^[\w-]{1,70}$/.test(example)?example:'';
// Indirizzo dei dati: quello scritto a mano nell'app, altrimenti quello già dentro l'APK; «nessuno» = scollegata apposta.
export const SPENTO='nessuno',scelto=localGet('arena-dati'),previsto=remoteURL(window.APP_CONFIG?.datiArena);
export const source=fixture?new URL('prove/'+fixture+'.json',localURL):new URL(scelto===SPENTO?localURL:(remoteURL(scelto)||previsto||localURL));
/** La copia salvata sul telefono: {j, testo} oppure null. */
export async function previous(){
 const c=await letta,mia=c?.da===source.href,testo=mia?c.testo:diPrima(source.href);
 try{const j=JSON.parse(testo);return valid(j)?{j,testo,diPrima:!mia}:null}catch{return null}
}
export function valid(j){return j&&typeof j==='object'&&!Array.isArray(j)&&(Array.isArray(j.leghe)||j.versione===2||typeof j.in_attesa==='boolean')}
let intera=0;      // quando si è scaricato l'ultima volta tutto il file
export async function fetchData(url){
 const endpoint=new URL(url);endpoint.searchParams.set('_',Date.now().toString());
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
 try{const r=await fetch(endpoint,{cache:'no-store',signal:ctl.signal});if(!r.ok)throw Error();const testo=await r.text(),j=JSON.parse(testo);if(!valid(j))throw Error();intera=Date.now();return {j,testo,offline:r.headers.get('X-Arena-Copia')==='1'}}finally{clearTimeout(timer)}
}
/** L'impronta di arena.json, da `ultimo.json`: poche lettere pubblicate insieme ai dati. Vuota se il file manca o se è solo la copia senza rete. */
async function impronta(){
 try{const u=new URL('ultimo.json',source);u.searchParams.set('_',Date.now().toString());const r=await fetch(u,{cache:'no-store',signal:AbortSignal.timeout(5000)});
  return r.ok&&r.headers.get('X-Arena-Copia')!=='1'?String((await r.json())?.impronta||''):''}catch{return ''}
}
/** I dati nuovi, oppure {uguale:true} se quelli che l'app ha già sono gli ultimi: così non si riscarica ogni volta tutto il file.
 *  Se il prossimo giro è passato da più di un'ora e l'impronta è ancora quella, una volta l'ora si scarica lo stesso: il file piccolo potrebbe essere rimasto indietro. */
export async function fetchNew(have){
 const tardi=Date.now()-Date.parse(have?.prossimo_giro_t||'')>36e5&&Date.now()-intera>36e5;
 if(!fixture&&have?.impronta&&!tardi&&await impronta()===have.impronta)return {uguale:true,offline:false};
 return fetchData(source);
}
export function remember(testo){if(!fixture)void salva(source.href,testo)}
export function documentsFor(d,base){
 const file=d.trasparenza?.file||{},g=typeof d.giro?.id==='string'?encodeURIComponent(d.giro.id):'',folder=typeof file.giri==='string'?file.giri.replace(/\/?$/,'/'):'giri/';
 const dir=new URL('./',base);
 const safe=p=>{try{const u=new URL(p,dir);return u.origin===dir.origin&&u.pathname.startsWith(dir.pathname)&&u.protocol===dir.protocol&&!u.username&&!u.password?u.href:null}catch{return null}};
 return [['Registro',file.registro||'registro.jsonl'],['Regolamento',file.regolamento||'regolamento.json'],['Verbale',g&&folder+g+'/verbale.json'],['Foglio comune',g&&folder+g+'/foglio.md'],['Buste',g&&folder+g+'/buste.json']].map(([label,p])=>({label,url:p?safe(p):null}));
}