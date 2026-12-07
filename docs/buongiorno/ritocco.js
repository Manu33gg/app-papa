// Ritocco con Claude (facoltativo): la chiave resta solo su questo dispositivo.
const CHIAVE = 'buongiorno-papa-claude';
const $ = s => document.querySelector(s);
const leggi = () => { try { return JSON.parse(localStorage.getItem(CHIAVE) || '{}'); } catch { return {}; } };
const scrivi = v => { try { localStorage.setItem(CHIAVE, JSON.stringify(v)); return true; } catch { return false; } };
const avviso = t => { const n = $('#notice'); if (n) { n.textContent = t; n.classList.add('show'); setTimeout(() => n.classList.remove('show'), 4000); } };
const TONI = [
  ['Più breve', 'rendilo più breve, massimo 20 parole'],
  ['Più dolce', 'rendilo più dolce e affettuoso'],
  ['Più spiritoso', 'rendilo più spiritoso, con una battuta gentile'],
  ['In romanesco', 'riscrivilo in un romanesco leggero e comprensibile a tutti'],
  ['Con una rima', 'riscrivilo come quattro versi brevi in rima'],
];

async function ritocca(testo, istruzione) {
  const { chiave, modello } = leggi();
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': chiave, 'anthropic-version': '2023-06-01',
               'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({
      model: modello || 'claude-sonnet-5-5', max_tokens: 400,
      system: 'Riscrivi biglietti del buongiorno e della buonanotte in italiano impeccabile. Mantieni il senso e il calore, niente cliché, niente emoji, niente virgolette. Rispondi solo con il nuovo testo, al massimo 35 parole; per andare a capo usa un a capo vero.',
      messages: [{ role: 'user', content: `Testo: ${testo}\n\nRichiesta: ${istruzione}.` }],
    }),
  });
  if (!r.ok) throw new Error(r.status === 401 ? 'chiave non valida' : `errore ${r.status}`);
  const d = await r.json();
  return (d.content || []).map(b => b.text || '').join('').trim();
}

function montaChip() {
  const editor = $('.wordEditor');
  if (!editor || $('#ritocco')) return;
  const box = document.createElement('div');
  box.id = 'ritocco';
  box.className = 'tools ritocco';
  box.innerHTML = '<p class="ritoccoTitolo">Ritocca con Claude</p>';
  for (const [nome, istruzione] of TONI) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = nome;
    b.onclick = async () => {
      const area = $('#draft');
      const testo = (area && area.value.trim()) || ($('#verse') && $('#verse').textContent) || '';
      if (!testo) return;
      box.querySelectorAll('button').forEach(x => (x.disabled = true));
      b.textContent = 'Sto scrivendo…';
      try {
        const nuovo = await ritocca(testo, istruzione);
        if (area && nuovo) { area.value = nuovo; $('#useDraft') && $('#useDraft').click(); avviso('Fatto: guarda la carta. «Testo originale» la riporta com’era.'); }
      } catch (e) {
        avviso('Ritocco non riuscito: ' + e.message);
      } finally {
        b.textContent = nome;
        box.querySelectorAll('button').forEach(x => (x.disabled = false));
      }
    };
    box.append(b);
  }
  editor.append(box);
  box.hidden = !leggi().chiave;
}

function montaImpostazioni() {
  const sez = $('#impostazioni');
  if (!sez || $('#ritoccoForm')) return;
  const det = document.createElement('details');
  det.className = 'subcard';
  det.innerHTML = '<summary>Ritocco dei testi con l’AI (facoltativo)</summary>' +
    '<p>Con una chiave API di Claude compaiono i pulsanti «Più breve», «Più dolce», «In romanesco»… sotto «Cambia le parole». La chiave resta solo su questo dispositivo e ogni ritocco costa meno di un centesimo.</p>' +
    '<form id="ritoccoForm"><label>Chiave API di Claude<input name="chiave" type="password" autocomplete="off" placeholder="sk-ant-…"></label>' +
    '<label>Modello<input name="modello" placeholder="claude-sonnet-5-5"></label>' +
    '<div class="tools"><button class="primary" type="submit">Salva chiave</button><button type="button" id="togliChiave">Togli chiave</button></div></form>';
  sez.querySelector('details') ? sez.insertBefore(det, sez.querySelector('details')) : sez.append(det);
  const f = $('#ritoccoForm');
  const v = leggi();
  f.modello.value = v.modello || '';
  f.chiave.placeholder = v.chiave ? 'Chiave salvata (•••)' : 'sk-ant-…';
  f.onsubmit = e => {
    e.preventDefault();
    const chiave = f.chiave.value.trim() || leggi().chiave;
    if (!chiave) return avviso('Incolla prima la chiave.');
    scrivi({ chiave, modello: f.modello.value.trim() });
    f.chiave.value = '';
    f.chiave.placeholder = 'Chiave salvata (•••)';
    $('#ritocco') && ($('#ritocco').hidden = false);
    avviso('Chiave salvata su questo dispositivo.');
  };
  $('#togliChiave').onclick = () => { scrivi({}); f.chiave.placeholder = 'sk-ant-…'; $('#ritocco') && ($('#ritocco').hidden = true); avviso('Chiave tolta.'); };
}

montaImpostazioni();
montaChip();
