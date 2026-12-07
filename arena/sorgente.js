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
const storageKey='arena-v2:'+source.href;
export function previous(){try{const entry=JSON.parse(localGet(storageKey));return valid(entry)?entry:null}catch{return null}}
export function valid(j){return j&&typeof j==='object'&&!Array.isArray(j)&&(Array.isArray(j.leghe)||j.versione===2||typeof j.in_attesa==='boolean')}
export async function fetchData(url){
 const endpoint=new URL(url);endpoint.searchParams.set('_',Date.now().toString());
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
 try{const r=await fetch(endpoint,{cache:'no-store',signal:ctl.signal});if(!r.ok)throw Error();const j=await r.json();if(!valid(j))throw Error();return {j,offline:r.headers.get('X-Arena-Copia')==='1'}}finally{clearTimeout(timer)}
}
export function remember(j){localSet(storageKey,JSON.stringify(j))}
export function documentsFor(d,base){
 const file=d.trasparenza?.file||{},g=typeof d.giro?.id==='string'?encodeURIComponent(d.giro.id):'',folder=typeof file.giri==='string'?file.giri.replace(/\/?$/,'/'):'giri/';
 const dir=new URL('./',base);
 const safe=p=>{try{const u=new URL(p,dir);return u.origin===dir.origin&&u.pathname.startsWith(dir.pathname)&&u.protocol===dir.protocol&&!u.username&&!u.password?u.href:null}catch{return null}};
 return [['Registro',file.registro||'registro.jsonl'],['Regolamento',file.regolamento||'regolamento.json'],['Verbale',g&&folder+g+'/verbale.json'],['Foglio comune',g&&folder+g+'/foglio.md'],['Buste',g&&folder+g+'/buste.json']].map(([label,p])=>({label,url:p?safe(p):null}));
}