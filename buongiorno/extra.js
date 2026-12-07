// Impostazioni in più: collegamento ai dati della squadra AI e promemoria sul telefono (solo nell'app Android).
const $ = s => document.querySelector(s);
const inApp = !!(window.Android && typeof Android.shareImage === 'function');
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const avviso = t => { const n = $('#notice'); if (n) { n.textContent = t; n.classList.add('show'); setTimeout(() => n.classList.remove('show'), 4500); } };

function sezione(titolo, html) {
  const det = document.createElement('details');
  det.className = 'subcard';
  det.innerHTML = `<summary>${titolo}</summary>${html}`;
  const sez = $('#impostazioni'), ultimo = sez && sez.querySelector('details:last-of-type');
  if (!sez) return null;
  ultimo ? sez.insertBefore(det, ultimo) : sez.append(det);
  return det;
}

function collegamento() {
  const previsto = (window.APP_CONFIG && window.APP_CONFIG.datiBuongiorno) || '';
  let scelto = '';
  try { scelto = localStorage.getItem('buongiorno-dati') || ''; } catch { /* ok */ }
  const attivo = scelto === 'nessuno' ? '' : scelto || previsto;
  const det = sezione('Collegamento per gli aggiornamenti',
    '<p>Con il collegamento arrivano da soli, senza reinstallare l’app, le rime e le foto nuove. ' +
    'Senza collegamento l’app funziona lo stesso con quello che ha dentro.</p>' +
    '<p id="statoDati" role="status"></p>' +
    '<form id="datiForm"><label>Indirizzo delle app (GitHub Pages)<input name="url" type="url" inputmode="url" autocomplete="off" placeholder="https://nome.github.io/app-papa/"></label>' +
    '<div class="tools"><button class="primary" type="submit">Collega</button><button type="button" id="scollega">Scollega</button></div></form>');
  if (!det) return;
  const f = det.querySelector('#datiForm');
  f.url.value = attivo;
  det.querySelector('#statoDati').textContent = attivo ? 'Collegata: gli aggiornamenti arrivano da soli.' : 'Non collegata.';
  f.onsubmit = async e => {
    e.preventDefault();
    const url = f.url.value.trim();
    if (!/^https:\/\//.test(url)) return avviso('Scrivi un indirizzo che inizia con https://');
    try {
      const base = url.replace(/\/+$/, '').replace(/\/(buongiorno|arena)$/, '');
      const r = await fetch((/\/data\/buongiorno$/.test(base) ? base : base + '/data/buongiorno') + '/oggi.json', { cache: 'no-store' });
      if (!r.ok) throw Error();
      localStorage.setItem('buongiorno-dati', url);
      avviso('Collegata. Riapro la carta.');
      setTimeout(() => location.reload(), 900);
    } catch { avviso('Non trovo i dati a quell’indirizzo. Controlla e riprova.'); }
  };
  det.querySelector('#scollega').onclick = () => {
    // se l'indirizzo è già dentro l'app, per spegnerlo va scritto che è stato tolto apposta
    try { if (previsto) localStorage.setItem('buongiorno-dati', 'nessuno'); else localStorage.removeItem('buongiorno-dati'); } catch { /* ok */ }
    avviso('Scollegata: il telefono prepara da solo il buongiorno.'); setTimeout(() => location.reload(), 900);
  };
}

export function orariSalvati(){return leggi('buongiorno-promemoria',{attivo:true,mattina:'08:00',sera:'20:30'})}
export function salvaPromemoria(x,dire=false){
 scrivi('buongiorno-promemoria',x);
 const f=$('#promForm');
 if(f){f.attivo.checked=x.attivo;f.mattina.value=x.mattina;f.sera.value=x.sera}
 if(inApp&&typeof Android.setReminders==='function'){
  const esito=Android.setReminders(JSON.stringify(x));
  if(dire)avviso(esito==='ok'?'Promemoria salvati.':'Controlla il permesso delle notifiche sul telefono.')
 }
}
function promemoria() {
  if (!inApp || typeof Android.setReminders !== 'function') return;
  const v = orariSalvati();
  const det = sezione('Promemoria sul telefono',
    '<p>All’ora scelta arriva una notifica: la tocchi e la carta è pronta da mandare.</p>' +
    '<form id="promForm"><label class="check"><input name="attivo" type="checkbox">Promemoria attivi</label>' +
    '<label>Buongiorno alle<input name="mattina" type="time"></label><label>Buonanotte alle<input name="sera" type="time"></label>' +
    '<button class="primary" type="submit">Salva promemoria</button></form>');
  const f = det.querySelector('#promForm');
  f.attivo.checked = !!v.attivo; f.mattina.value = v.mattina; f.sera.value = v.sera;
  f.onsubmit = e => { e.preventDefault(); const x = { attivo: f.attivo.checked, mattina: f.mattina.value || '08:00', sera: f.sera.value || '20:30' }; salvaPromemoria(x,true); };
  if(leggi('buongiorno-promemoria',null))salvaPromemoria(v);
}

collegamento();
promemoria();
