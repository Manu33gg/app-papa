// Edizione preparata sul telefono, senza chiavi e senza server:
// santo del giorno e «Oggi nasceva» dall'almanacco incluso nell'app, ricorrenze, luna, meteo (se c'è rete)
// e le rime ferroviarie scritte da Claude (oppure i testi classici di riserva).
import { categoriaMeteo, giroDelGiorno, temaDelNato } from './sfondi.js';

const DATI = new URL('../data/buongiorno/', import.meta.url);
const letti = {};
const leggi = file => (letti[file] ||= fetch(new URL(file, DATI)).then(r => (r.ok ? r.json() : null)).catch(() => null));
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const SANTI = {
  '01-01': 'Maria Santissima Madre di Dio', '01-06': 'Epifania del Signore', '01-17': 'Sant’Antonio abate', '01-20': 'San Sebastiano',
  '01-21': 'Sant’Agnese', '01-24': 'San Francesco di Sales', '01-25': 'Conversione di San Paolo', '01-28': 'San Tommaso d’Aquino',
  '01-31': 'San Giovanni Bosco', '02-02': 'Presentazione del Signore', '02-03': 'San Biagio', '02-05': 'Sant’Agata',
  '02-10': 'Santa Scolastica', '02-11': 'Beata Vergine di Lourdes', '02-14': 'San Valentino', '03-17': 'San Patrizio',
  '03-19': 'San Giuseppe', '03-25': 'Annunciazione del Signore', '04-23': 'San Giorgio', '04-25': 'San Marco evangelista',
  '04-29': 'Santa Caterina da Siena', '05-01': 'San Giuseppe lavoratore', '05-03': 'Santi Filippo e Giacomo', '05-14': 'San Mattia',
  '05-22': 'Santa Rita da Cascia', '05-26': 'San Filippo Neri', '06-13': 'Sant’Antonio di Padova', '06-21': 'San Luigi Gonzaga',
  '06-24': 'Natività di San Giovanni Battista', '06-29': 'Santi Pietro e Paolo', '07-11': 'San Benedetto', '07-22': 'Santa Maria Maddalena',
  '07-25': 'San Giacomo', '07-26': 'Santi Gioacchino e Anna', '07-31': 'Sant’Ignazio di Loyola', '08-04': 'San Giovanni Maria Vianney',
  '08-08': 'San Domenico', '08-10': 'San Lorenzo', '08-11': 'Santa Chiara', '08-15': 'Assunzione di Maria', '08-24': 'San Bartolomeo',
  '08-28': 'Sant’Agostino', '09-08': 'Natività di Maria', '09-21': 'San Matteo', '09-23': 'San Pio da Pietrelcina',
  '09-29': 'Santi Michele, Gabriele e Raffaele', '09-30': 'San Girolamo', '10-01': 'Santa Teresa di Gesù Bambino',
  '10-02': 'Santi Angeli Custodi', '10-04': 'San Francesco d’Assisi', '10-15': 'Santa Teresa d’Avila', '10-18': 'San Luca evangelista',
  '11-01': 'Tutti i Santi', '11-02': 'Commemorazione dei defunti', '11-04': 'San Carlo Borromeo', '11-11': 'San Martino di Tours',
  '11-22': 'Santa Cecilia', '11-30': 'Sant’Andrea', '12-04': 'Santa Barbara', '12-06': 'San Nicola', '12-07': 'Sant’Ambrogio',
  '12-08': 'Immacolata Concezione', '12-13': 'Santa Lucia', '12-25': 'Natale del Signore', '12-26': 'Santo Stefano',
  '12-27': 'San Giovanni apostolo', '12-31': 'San Silvestro',
};
const FEMMINILI = { Nicola: 'Nicoletta', Giuseppe: 'Giuseppina', Giovanni: 'Giovanna', Michele: 'Michela', Daniele: 'Daniela',
  Emanuele: 'Emanuela', Gabriele: 'Gabriella', Raffaele: 'Raffaella', Luigi: 'Luigia', Andrea: 'Andreina', Simone: 'Simona', Stefano: 'Stefania' };
const WMO = { 0: ['Sereno', '☀️'], 1: ['Quasi sereno', '🌤️'], 2: ['Poco nuvoloso', '⛅'], 3: ['Coperto', '☁️'], 45: ['Nebbia', '🌫️'], 48: ['Nebbia gelata', '🌫️'],
  51: ['Pioviggine', '🌦️'], 53: ['Pioviggine', '🌦️'], 55: ['Pioviggine fitta', '🌧️'], 56: ['Pioviggine gelata', '🌧️'], 57: ['Pioviggine gelata', '🌧️'],
  61: ['Pioggia debole', '🌦️'], 63: ['Pioggia', '🌧️'], 65: ['Pioggia forte', '🌧️'], 66: ['Pioggia gelata', '🌧️'], 67: ['Pioggia gelata', '🌧️'],
  71: ['Neve debole', '🌨️'], 73: ['Neve', '🌨️'], 75: ['Neve forte', '❄️'], 77: ['Nevischio', '🌨️'], 80: ['Rovesci', '🌦️'], 81: ['Rovesci', '🌧️'],
  82: ['Rovesci forti', '⛈️'], 85: ['Neve a tratti', '🌨️'], 86: ['Neve a tratti', '🌨️'], 95: ['Temporale', '⛈️'], 96: ['Temporale con grandine', '⛈️'], 99: ['Temporale con grandine', '⛈️'] };

export function oraRoma(quando = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(quando).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, ora: Number(p.hour), minuti: Number(p.minute) };
}
export const momentoDi = ora => (ora < 17 ? 'mattina' : 'sera');

const giorno = iso => new Date(iso + 'T12:00:00Z');
const sposta = (d, n) => new Date(d.getTime() + n * 86400000);
const isoDi = d => d.toISOString().slice(0, 10);
const md = d => isoDi(d).slice(5);

function pasqua(anno) {
  const a = anno % 19, b = Math.floor(anno / 100), c = anno % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mese = Math.floor((h + l - 7 * m + 114) / 31), gg = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(anno, mese - 1, gg, 12));
}
const ultimaDomenica = (anno, mese) => { const d = new Date(Date.UTC(anno, mese, 0, 12)); return sposta(d, -d.getUTCDay()); };

export function ricorrenze(iso) {
  const d = giorno(iso), anno = d.getUTCFullYear(), out = [];
  const fisse = { '01-01': ['Capodanno', 'festa'], '01-06': ['Epifania', 'festa'], '02-14': ['San Valentino', 'festa'], '03-08': ['Festa della donna', 'civile'],
    '03-19': ['Festa del papà', 'festa'], '03-21': ['Giornata mondiale della poesia', 'curiosita'], '04-25': ['Festa della Liberazione', 'civile'],
    '05-01': ['Festa dei lavoratori', 'civile'], '06-02': ['Festa della Repubblica', 'civile'], '08-15': ['Ferragosto', 'festa'],
    '10-01': ['Giornata internazionale del caffè', 'curiosita'], '10-02': ['Festa dei nonni', 'festa'], '10-31': ['Halloween', 'curiosita'],
    '11-01': ['Ognissanti', 'religiosa'], '11-13': ['Giornata mondiale della gentilezza', 'curiosita'], '12-08': ['Immacolata Concezione', 'religiosa'],
    '12-24': ['Vigilia di Natale', 'festa'], '12-25': ['Natale', 'festa'], '12-26': ['Santo Stefano', 'festa'], '12-31': ['San Silvestro, ultimo giorno dell’anno', 'festa'] };
  if (fisse[md(d)]) out.push({ nome: fisse[md(d)][0], tipo: fisse[md(d)][1] });
  const p = pasqua(anno), mobili = new Map([[-47, ['Martedì grasso', 'festa']], [-46, ['Mercoledì delle Ceneri', 'religiosa']], [-7, ['Domenica delle Palme', 'religiosa']],
    [-2, ['Venerdì santo', 'religiosa']], [0, ['Pasqua', 'festa']], [1, ['Pasquetta', 'festa']], [49, ['Pentecoste', 'religiosa']]]);
  for (const [n, v] of mobili) if (isoDi(sposta(p, n)) === iso) out.push({ nome: v[0], tipo: v[1] });
  const maggio = new Date(Date.UTC(anno, 4, 1, 12)), mamma = sposta(maggio, ((7 - maggio.getUTCDay()) % 7) + 7);
  if (isoDi(mamma) === iso) out.push({ nome: 'Festa della mamma', tipo: 'festa' });
  const natale = new Date(Date.UTC(anno, 11, 25, 12)), quarta = sposta(natale, -(natale.getUTCDay() || 7));
  ['Quarta', 'Terza', 'Seconda', 'Prima'].forEach((nome, n) => { if (isoDi(sposta(quarta, -7 * n)) === iso) out.push({ nome: `${nome} domenica di Avvento`, tipo: 'religiosa' }); });
  if (isoDi(sposta(d, 1)) === isoDi(ultimaDomenica(anno, 3))) out.push({ nome: 'Stanotte torna l’ora legale: lancette avanti di un’ora', tipo: 'curiosita' });
  if (isoDi(sposta(d, 1)) === isoDi(ultimaDomenica(anno, 10))) out.push({ nome: 'Stanotte torna l’ora solare: un’ora di sonno in più', tipo: 'curiosita' });
  const arriva = { primavera: 'Arriva la primavera', estate: 'Solstizio d’estate, il giorno più lungo', autunno: 'Arriva l’autunno', inverno: 'Solstizio d’inverno, da domani le giornate si allungano' }[stagioneCheComincia(iso)];
  if (arriva) out.push({ nome: arriva, tipo: 'curiosita' });
  return out;
}

/** Celebrazioni che cambiano data ogni anno: [giorni da Pasqua, nome]. */
const DA_PASQUA = [[-46, 'Mercoledì delle Ceneri'], [-7, 'Domenica delle Palme'], [-3, 'Giovedì santo'], [-2, 'Venerdì santo'], [-1, 'Sabato santo'],
  [0, 'Pasqua di Risurrezione'], [1, 'Lunedì dell’Angelo'], [7, 'Domenica della Divina Misericordia'], [42, 'Ascensione del Signore'],
  [49, 'Pentecoste'], [56, 'Santissima Trinità'], [63, 'Corpus Domini'], [68, 'Sacro Cuore di Gesù']];
/** In questi giorni il santo resta al primo posto anche se cade una festa mobile: Santi Pietro e Paolo (patroni di Roma) e Santo Stefano. */
const PRIMA_IL_SANTO = ['06-29', '12-26'];

/** La festa mobile di un giorno secondo il calendario italiano (Ascensione e Corpus Domini di domenica), oppure null. */
export function festaMobile(iso) {
  const d = giorno(iso), anno = d.getUTCFullYear(), p = pasqua(anno);
  for (const [n, nome] of DA_PASQUA) if (isoDi(sposta(p, n)) === iso) return nome;
  const natale = new Date(Date.UTC(anno, 11, 25, 12)), primaAvvento = sposta(natale, -(natale.getUTCDay() || 7) - 21);
  if (isoDi(sposta(primaAvvento, -7)) === iso) return 'Cristo Re dell’universo';
  if (isoDi(primaAvvento) === iso) return 'Prima domenica di Avvento';
  // Santa Famiglia: la domenica dopo Natale; se Natale è di domenica, il 30 dicembre
  if (isoDi(sposta(natale, natale.getUTCDay() ? 7 - natale.getUTCDay() : 5)) === iso) return 'Santa Famiglia di Nazaret';
  // Battesimo del Signore: la domenica dopo l'Epifania
  const epifania = new Date(Date.UTC(anno, 0, 6, 12));
  if (isoDi(sposta(epifania, 7 - epifania.getUTCDay())) === iso) return 'Battesimo del Signore';
  return null;
}

export function stagione(iso) {
  const m = iso.slice(5);
  if (m >= '12-21' || m < '03-20') return 'inverno';
  if (m < '06-21') return 'primavera';
  if (m < '09-22') return 'estate';
  return 'autunno';
}

export function luna(iso) {
  const giorni = (Date.parse(iso + 'T20:00:00Z') - Date.parse('2000-01-06T18:14:00Z')) / 86400000, periodo = 29.530588853;
  const eta = ((giorni % periodo) + periodo) % periodo, ill = (1 - Math.cos(2 * Math.PI * eta / periodo)) / 2;
  const fasi = [[1.84566, 'Luna nuova', '🌑'], [5.53699, 'Luna crescente', '🌒'], [9.22831, 'Primo quarto', '🌓'], [12.91963, 'Gibbosa crescente', '🌔'],
    [16.61096, 'Luna piena', '🌕'], [20.30228, 'Gibbosa calante', '🌖'], [23.99361, 'Ultimo quarto', '🌗'], [27.68493, 'Luna calante', '🌘'], [99, 'Luna nuova', '🌑']];
  const [, fase, emoji] = fasi.find(f => eta < f[0]);
  return { fase, illuminazione: Math.round(ill * 1000) / 1000, eta_giorni: Math.round(eta * 100) / 100, emoji };
}

async function conLimite(url, ms = 5000) {
  const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), ms);
  try { const r = await fetch(url, { signal: ctrl.signal }); if (!r.ok) throw Error(r.status); return await r.json(); } finally { clearTimeout(t); }
}

// Rime e almanacco si possono aggiornare dal collegamento (l'indirizzo dei dati pubblicati), senza reinstallare l'app:
// vale la copia con la «versione» più alta fra quella dentro l'app e l'ultima scaricata (dal giorno dopo), che resta in memoria anche senza rete.
const VALIDI = {
  'rime.json': r => ['mattina', 'sera'].every(m => Array.isArray(r?.[m]) && r[m].length >= 20 && r[m].every(x => typeof x?.t === 'string' && x.t.length < 400)),
  'almanacco.json': a => !!a?.giorni && Object.keys(a.giorni).length >= 360,
  'detti.json': x => Array.isArray(x?.proverbi) && x.proverbi.length >= 30 && Array.isArray(x?.aforismi) && [...x.proverbi, ...x.aforismi].every(y => typeof y?.t === 'string' && y.t.length < 300),
};
const versione = x => Number(x?.versione) || 0, chiesti = {};
async function aggiornabile(file, remoto, iso) {
  const dentro = await leggi(file), chiave = 'buongiorno-agg-' + file;
  let scorta = null, dal = '';
  try { scorta = JSON.parse(localStorage.getItem(chiave) || 'null'); dal = localStorage.getItem(chiave + '-dal') || ''; } catch { /* nessuna scorta */ }
  const nuova = scorta && VALIDI[file](scorta) && versione(scorta) > versione(dentro) ? scorta : null;
  if (remoto && !chiesti[file]) {
    chiesti[file] = true;          // un controllo per apertura
    conLimite(new URL(file, remoto), 12000).then(r => {
      if (VALIDI[file](r) && versione(r) > versione(nuova || dentro)) { localStorage.setItem(chiave, JSON.stringify(r)); localStorage.setItem(chiave + '-dal', iso); }
    }).catch(() => { /* senza rete si resta con la copia che c'è */ });
  }
  // la copia scaricata vale dal giorno dopo: così la cartolina di oggi non cambia a metà giornata
  // (basta che sia un altro giorno: se quel giorno l'orologio del telefono era avanti, «dal» è nel futuro)
  return nuova && dal !== iso ? nuova : dentro;
}

// Parole che seguono «Santi…» ma non sono nomi di persona.
const NON_NOMI = ['Angeli', 'Custodi', 'Buon', 'Cinque', 'Quattro', 'Coronati', 'Sette', 'Trenta', 'Quaranta', 'Quarantatré', 'Cinquanta',
  'Trecentodieci', 'Innocenti', 'Monaci', 'Protomartiri', 'Vergini', 'Africa'];
const nomeProprio = w => /^\p{Lu}\p{Ll}+$/u.test(w) && !NON_NOMI.includes(w);
/** I nomi per gli onomastici (con le forme femminili più comuni). Gemella di nomi_dai_santi in buongiorno/contesto.py. */
export function nomiDaiSanti(santi) {
  const nomi = [];
  for (const s of santi.map(x => x.normalize('NFC'))) {
    const a = s.match(/^(?:(?:Santo|Santa|San)\s+|Sant['’]\s*)(\p{L}+)/u);
    if (a && nomeProprio(a[1])) nomi.push(a[1]);
    const b = s.match(/^(?:Santi|Sante)\s+(.+)$/);
    if (b) nomi.push(...(b[1].split(' di ')[0].match(/\p{L}+/gu) || []).filter(nomeProprio));
  }
  const out = [];
  for (const n of nomi) for (const v of [n, FEMMINILI[n], n.endsWith('o') ? n.slice(0, -1) + 'a' : null]) if (v && !out.includes(v)) out.push(v);
  return out;
}
const senzaAccenti = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase();
/**
 * Santo di un giorno: prima le feste mobili (Pasqua, Pentecoste, Corpus Domini…), poi le feste maggiori scritte qui sopra,
 * poi l'almanacco incluso nell'app. Gli onomastici («nomi») vengono sempre dai santi del giorno.
 */
export function santoDi(iso, almanacco) {
  const chiave = iso.slice(5), noto = SANTI[chiave], mobile = festaMobile(iso);
  let santi = ((almanacco?.giorni?.[chiave] || {}).santi || []).slice();
  if (noto) {
    const lungo = santi.find(x => senzaAccenti(x).startsWith(senzaAccenti(noto) + ' '));
    santi = [lungo || noto, ...santi.filter(x => x !== lungo && senzaAccenti(x) !== senzaAccenti(noto))];
  }
  const nomi = nomiDaiSanti(santi.slice(0, 8));
  if (mobile) {
    santi = santi.filter(x => senzaAccenti(x) !== senzaAccenti(mobile));
    santi = noto && PRIMA_IL_SANTO.includes(chiave) ? [santi[0], mobile, ...santi.slice(1)] : [mobile, ...santi];
  }
  if (!santi.length) return { principale: null, altri: [], nomi: [], fonte: null };
  return { principale: santi[0], altri: santi.slice(1, 6), nomi, fonte: 'calendario' };
}
/** Le voci «fondo» dell'almanacco (nomi che dividono) non aprono mai la cartolina: si vedono solo con «Altro personaggio», per ultime. */
const cheAprono = nati => { const a = nati.filter(n => !n.fondo); return a.length ? a : nati; };
/**
 * «Oggi nasceva»: i personaggi più famosi del giorno, dal più noto (l'ordine è già nell'almanacco); le persone di quel giorno ruotano
 * di anno in anno e di sera tocca alla successiva, così le due cartoline dello stesso giorno non ripetono il personaggio.
 */
export function natoDi(iso, almanacco, momento = 'mattina') {
  const nati = cheAprono((almanacco?.giorni?.[iso.slice(5)] || {}).nati || []);
  if (!nati.length) return null;
  // il più noto per primo: l'annata va da dicembre a novembre e parte da dicembre 2026, poi a rotazione
  const annata = Number(iso.slice(0, 4)) + (iso.slice(5, 7) === '12' ? 1 : 0) - 2027 + (momento === 'sera' ? 1 : 0);
  const n = nati[((annata % nati.length) + nati.length) % nati.length];
  return { nome: n.nome, anno: n.anno, professione: n.professione, morto: n.morto ?? null };
}
/** Tutti i personaggi famosi del giorno, a partire da quello della cartolina: l'app li fa scorrere con «Altro personaggio». */
export function natiDi(iso, almanacco, momento = 'mattina') {
  const tutti = (almanacco?.giorni?.[iso.slice(5)] || {}).nati || [], nati = cheAprono(tutti), primo = natoDi(iso, almanacco, momento);
  if (!primo) return [];
  const da = Math.max(0, nati.findIndex(n => n.nome === primo.nome));
  return [...nati.map((_, i) => nati[(da + i) % nati.length]), ...tutti.filter(n => !nati.includes(n))]
    .map(n => ({ nome: n.nome, anno: n.anno, professione: n.professione, morto: n.morto ?? null, ...(n.fondo ? { fondo: true } : {}) }));
}
async function meteo(iso, citta) {
  try {
    const domani = isoDi(sposta(giorno(iso), 1));
    const r = await conLimite(`https://api.open-meteo.com/v1/forecast?latitude=${citta.lat}&longitude=${citta.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=Europe%2FRome&start_date=${iso}&end_date=${domani}`);
    // una risposta a metà (valori vuoti) non deve diventare «sereno • 0° / 0°C»: il giorno che manca resta senza meteo
    const g = i => { const [c, min, max] = [r.daily.weather_code?.[i], r.daily.temperature_2m_min?.[i], r.daily.temperature_2m_max?.[i]];
      if (![c, min, max].every(Number.isFinite)) return null;
      const [descrizione, emoji] = WMO[c] || ['Variabile', '🌤️'];
      return { min: Math.round(min), max: Math.round(max), descrizione, emoji, codice: c }; };
    const primo = g(0), dopo = g(1), ora = x => x?.[0]?.slice(-5) || null;
    return primo || dopo ? { citta: citta.nome, oggi: primo, domani: dopo, alba: ora(r.daily.sunrise), tramonto: ora(r.daily.sunset) } : null;
  } catch { return null; }
}

// Una frase già uscita riposa trecento giorni: passano davanti quelle mai uscite, poi le altre dalla più vecchia alla più recente.
const GIORNI_DI_RIPOSO = 300, FRASI_RICORDATE = 2 * GIORNI_DI_RIPOSO + 20;
/** Quanto hanno riposato le frasi già uscite: 0 = uscita oggi, 0,5 = da centocinquanta giorni. La cartolina di adesso non conta: riaprendo l'app la frase resta la stessa. */
function riposi(usate, iso, momento) {
  const oggi = Date.parse(iso), out = new Map();
  for (const u of usate) {
    if (u.d === iso + momento || out.has(u.k)) continue;     // la prima che si incontra è l'uscita più recente
    const giorni = Math.max(0, (oggi - Date.parse(String(u.d).slice(0, 10))) / 86400000);
    if (giorni < GIORNI_DI_RIPOSO) out.set(u.k, giorni / GIORNI_DI_RIPOSO);
  }
  return out;
}

function rngDa(seme) {
  let h = 2166136261;
  for (const ch of seme) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

// Longitudine del Sole con la formula breve dell'Almanacco astronomico: sbaglia di un quarto d'ora al massimo, e qui basta sapere il giorno.
const longitudineSole = ms => {
  const n = ms / 86400000 - 10957.5, g = (357.528 + 0.9856003 * n) * Math.PI / 180;
  return (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360;
};
/** La stagione che comincia in una data, oppure null: equinozi e solstizi cambiano giorno da un anno all'altro (nel 2027 l'autunno arriva il 23 settembre). */
export function stagioneCheComincia(iso) {
  const mese = iso.slice(5, 7);
  if (!['03', '06', '09', '12'].includes(mese)) return null;
  // la mezzanotte di Roma: un'ora prima di Greenwich a marzo e a dicembre, due a giugno e a settembre
  const inizio = Date.parse(iso + 'T00:00:00Z') - (mese === '06' || mese === '09' ? 2 : 1) * 3600000;
  const [prima, dopo] = [inizio, inizio + 86400000].map(ms => Math.floor(longitudineSole(ms) / 90));
  return prima === dopo ? null : ['primavera', 'estate', 'autunno', 'inverno'][dopo];
}
/** Le chiavi dei giorni speciali di una data, dalla più importante: Pasqua e Pasquetta, il giorno fisso (MM-GG), poi le altre feste mobili, l'inizio di una stagione e il venerdì 17. */
export function giorniSpeciali(iso) {
  const d = giorno(iso), anno = d.getUTCFullYear(), p = pasqua(anno), e = n => isoDi(sposta(p, n)) === iso, out = [];
  if (e(0)) out.push('pasqua');
  if (e(1)) out.push('pasquetta');
  out.push(iso.slice(5));
  if (e(-7)) out.push('palme');
  if (e(-52)) out.push('giovedi-grasso');
  if (e(-2)) out.push('venerdi-santo');
  if (e(-47)) out.push('carnevale');
  const maggio = new Date(Date.UTC(anno, 4, 1, 12));
  if (isoDi(sposta(maggio, ((7 - maggio.getUTCDay()) % 7) + 7)) === iso) out.push('mamma');
  // il cambio dell'ora si annuncia il sabato sera
  if (isoDi(sposta(d, 1)) === isoDi(ultimaDomenica(anno, 3))) out.push('ora-legale');
  if (isoDi(sposta(d, 1)) === isoDi(ultimaDomenica(anno, 10))) out.push('ora-solare');
  const nuova = stagioneCheComincia(iso);
  if (nuova) out.push(nuova);
  if (d.getUTCDay() === 5 && d.getUTCDate() === 17) out.push('venerdi-17');
  return out;
}
/**
 * La frase che smentisce il cielo della cartolina («stelle a migliaia» sopra la foto del temporale) o il calendario (i ciliegi in fiore a giugno):
 * m = tempi adatti, no = tempi in cui stona, mesi = mesi in cui è vera. Si guarda il tempo di oggi (cat) e quello scritto sulla carta, che di sera
 * è quello di domani. Si scarta dopo aver messo in ordine le frasi: così le altre giornate restano come prima.
 */
const stona = (x, cat, carta, mese) => !!((x.m && carta && !x.m.includes(carta)) || (x.no && [cat, carta].some(t => t && x.no.includes(t))) || (x.mesi && !x.mesi.includes(mese)));
/** Il saluto che una frase della sera porta scritto dentro, «Buonanotte» oppure «Buonasera»; vuoto se non saluta o se li dice tutti e due. Il titolo della cartolina lo ripete (avvio.js). */
export const salutoDi = t => { const notte = /\bbu?ona ?notte\b/i.test(t), sera = /\bbuona ?sera\b/i.test(t); return notte === sera ? '' : notte ? 'Buonanotte' : 'Buonasera'; };
/** Chi nelle impostazioni ha scelto «Buonasera» (o «Buonanotte») per tutte le sere non vuole sotto una frase che saluta nell'altro modo. */
const altroSaluto = (t, saluto) => !!saluto && !['', saluto].includes(salutoDi(t));
/** Le rime adatte a oggi (stagione, meteo, giorno), in ordine stabile per tutta la giornata; quelle uscite da poco vanno in coda. saluto: quello scelto da papà per tutte le sere. */
export function scegliRime(rime, { iso, momento, stagione: stag, meteo: cat, carta = null, giorno: nomeGiorno, saluto = null }, usate = []) {
  const adatte = (rime?.[momento] || []).filter(r => r && r.t && (!r.s || r.s.includes(stag)) && (!r.m || (cat && r.m.includes(cat))) && (!r.g || r.g.includes(nomeGiorno)));
  const rng = rngDa(iso + momento + 'rime'), riposo = riposi(usate, iso, momento);
  const peso = r => 1 + (r.s ? 1.5 : 0) + (r.m ? 2.5 : 0) + (r.g ? 2 : 0);
  // le mai uscite hanno un punteggio da 0 a 1, le altre sotto zero: più hanno riposato, più salgono; chi smentisce il cielo o il mese non esce
  const ordinate = adatte.map(r => { const caso = Math.pow(rng(), 1 / peso(r)), gia = riposo.get(r.t.slice(0, 48)); return [gia === undefined ? caso : gia - 1, r]; })
    .filter(x => !stona(x[1], cat, carta, iso.slice(5, 7)) && !altroSaluto(x[1].t, saluto)).sort((a, b) => b[0] - a[0]).map(x => x[1].t);
  // la rima di un giorno di festa è una sola e non si salta: il saluto, sempre a inizio verso e lungo uguale, diventa quello scelto da papà
  const festa = giorniSpeciali(iso).map(k => rime?.speciali?.[k]?.[momento]).find(Boolean), speciale = festa && altroSaluto(festa, saluto) ? festa.replace(/^Buona(?:notte|sera)\b/m, saluto) : festa;
  return [...(speciale ? [speciale] : []), ...ordinate].slice(0, 6);
}

/**
 * Proverbi e aforismi adatti a oggi (momento, stagione, mese, meteo, giorno, feste), in ordine stabile per tutta la giornata;
 * quelli usciti da poco vanno in coda, quelli legati alla data di oggi passano davanti (una volta sola: se è uscito al mattino, la sera tocca a un altro).
 * Ogni voce: {testo, tipo, chiave}.
 * Sulla cartolina non c'è nessun titolo sopra la frase (papà non vuole «Aforisma», «Proverbio» e simili).
 */
export function scegliDetti(detti, { iso, momento, stagione: stag, meteo: cat, carta = null, giorno: nomeGiorno, tema = null }, usati = []) {
  const feste = giorniSpeciali(iso), mese = iso.slice(5, 7);
  const tutti = [...(detti?.proverbi || []).map(x => ({ ...x, tipo: 'proverbio' })), ...(detti?.aforismi || []).map(x => ({ ...x, tipo: 'aforisma' }))];
  const adatti = tutti.filter(x => x && x.t && (!x.mo || x.mo === momento) && (!x.s || x.s.includes(stag)) && (!x.m || (cat && x.m.includes(cat)))
    && (!x.g || x.g.includes(nomeGiorno)) && (!x.mesi || x.mesi.includes(mese)) && (!x.d || x.d.some(k => feste.includes(k))));
  const rng = rngDa(iso + momento + 'detti'), chiave = t => t.slice(0, 48), riposo = riposi(usati, iso, momento);
  const peso = x => 1 + (x.mesi ? 2 : 0) + (x.s ? 1.5 : 0) + (x.m ? 2.5 : 0) + (x.g ? 2 : 0) + (x.mo ? 0.5 : 0);
  // gli aforismi del mestiere del personaggio del giorno (tm) passano davanti, se non sono usciti da poco; il detto della data di oggi (d) apre la prima
  // cartolina: se la mattina è già uscito, la sera no
  return adatti.map(x => { const caso = Math.pow(rng(), 1 / peso(x)), gia = riposo.get(chiave(x.t)); return [gia === undefined ? caso + (x.d ? 2 : tema && x.tm === tema ? 1.2 : 0) : gia - 1, x]; })
    .filter(o => !stona(o[1], cat, carta, mese)).sort((a, b) => b[0] - a[0]).map(o => o[1])
    .map(x => ({ testo: x.a ? `${x.t}\n— ${x.a}` : x.t, tipo: x.tipo, chiave: chiave(x.t) }));
}

/**
 * Che cosa apre la cartolina: 'rime' (rime dei treni), 'detti' (proverbi e aforismi) oppure 'misto'. Con 'misto' decide la foto:
 * rima dei treni quando la foto è un treno, proverbio o aforisma con paesaggi e scene; con il tema «solo treni» un giorno gli uni, un giorno le altre.
 */
export const STILI_TESTO = ['misto', 'detti', 'rime'];

/**
 * L'edizione fatta sul telefono. tema: 'vario' (di partenza), 'treni', 'paesaggi' o 'classico';
 * foto: funzione facoltativa che, data l'edizione senza frasi, dice quale foto aprirà la cartolina (serve ad accordare frase e foto);
 * salutoSera: 'auto' (il titolo segue la frase), oppure il saluto che papà vuole tutte le sere: allora sono le frasi a seguire lui.
 */
export async function edizioneLocale(riserva, { quando = new Date(), citta, momento, tema, remoto = '', testi = 'misto', foto = null, salutoSera = 'auto' } = {}) {
  const { iso, ora } = oraRoma(quando);
  momento = momento || momentoDi(ora);
  tema = tema === 'vignette' ? 'paesaggi' : ['classico', 'treni', 'paesaggi'].includes(tema) ? tema : 'vario';
  const classico = tema === 'classico';
  const d = giorno(iso), nomeGiorno = GIORNI[d.getUTCDay()], stag = stagione(iso), domani = isoDi(sposta(d, 1));
  const stile = STILI_TESTO.includes(testi) ? testi : 'misto', saluto = momento === 'sera' && ['Buonasera', 'Buonanotte'].includes(salutoSera) ? salutoSera : null;
  const [almanacco, rime, detti, met] = await Promise.all([aggiornabile('almanacco.json', remoto, iso), classico ? null : aggiornabile('rime.json', remoto, iso),
    !classico && stile !== 'rime' ? aggiornabile('detti.json', remoto, iso) : null,
    meteo(iso, citta || window.APP_CONFIG?.citta || { nome: 'Roma', lat: 41.8919, lon: 12.5113 })]);
  const santo = santoDi(iso, almanacco), santoDomani = santoDi(domani, almanacco), nato = natoDi(iso, almanacco, momento);
  const base = { autore: 'riserva', immagine: null, punteggio: null, voti: {}, commento: '' };
  let candidati = [];
  if (!classico) {
    const memoria = k => { try { const l = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(l) ? l.filter(u => u && u.k) : []; } catch { return []; } };
    const ricorda = (k, chiave, lista) => { try { localStorage.setItem(k, JSON.stringify([{ k: chiave, d: iso + momento }, ...lista.filter(u => u.d !== iso + momento)].slice(0, FRASI_RICORDATE))); } catch { /* ok */ } };
    // la foto che aprirà la cartolina: se è un treno apre una rima dei treni, altrimenti un proverbio o un aforisma
    let apre = null;
    try { apre = typeof foto === 'function' ? foto({ data: iso, momento, meteo: met, nato, candidati: [] }) : null; } catch { /* si decide col calendario */ }
    const conTreni = tema === 'treni' || (tema === 'vario' && (apre ? /^treni\//.test(apre) : giroDelGiorno(iso, momento) === 'treni'));
    // nel giorno delle scene (o quando la foto è una scena) la frase si lega al mestiere del personaggio di «Oggi nasceva»
    const temaScena = tema === 'vario' && !conTreni && (/-interno-/.test(apre || '') || giroDelGiorno(iso, momento) === 'scene') ? temaDelNato(nato && nato.professione) : null;
    const tempo = x => (x ? categoriaMeteo(x.codice) : null);
    const contesto = { iso, momento, stagione: stag, meteo: tempo(met?.oggi), carta: momento === 'sera' ? tempo(met?.domani) : null, giorno: nomeGiorno, tema: temaScena, saluto };
    const usate = memoria('buongiorno-rime-usate'), usati = memoria('buongiorno-detti-usati');
    const speciale = giorniSpeciali(iso).some(k => rime?.speciali?.[k]?.[momento]);
    const rimeDelGiorno = scegliRime(rime, contesto, usate).map(testo => ({ testo, tipo: 'rima', chiave: testo.slice(0, 48) }));
    const dettiDelGiorno = stile === 'rime' ? [] : scegliDetti(detti, contesto, usati);
    // l'ordine delle carte: la rima di un giorno speciale apre sempre; poi secondo la scelta nelle impostazioni
    const prima = speciale ? rimeDelGiorno.slice(0, 1) : [], altreRime = rimeDelGiorno.slice(prima.length);
    const alterna = (a, b) => a.flatMap((x, n) => (b[n] ? [x, b[n]] : [x])).concat(b.slice(a.length));
    const giornoPari = (Math.round(d.getTime() / 86400000) + (momento === 'sera' ? 1 : 0)) % 2 === 0;
    const resto = !dettiDelGiorno.length ? altreRime : stile === 'detti' ? [...dettiDelGiorno.slice(0, 4), ...altreRime]
      : tema === 'treni' ? (giornoPari ? alterna(dettiDelGiorno, altreRime) : alterna(altreRime, dettiDelGiorno))
        : conTreni ? alterna(altreRime, dettiDelGiorno) : [...dettiDelGiorno.slice(0, 5), ...altreRime];
    const scelti = [...prima, ...resto].slice(0, 6);
    candidati = scelti.map((x, i) => (x.tipo === 'rima'
      ? { ...base, id: `c${i + 1}`, nome_autore: 'Rime di Claude', modello: 'rime ferroviarie', tipo: 'rima',
        titolo: momento === 'mattina' ? 'In carrozza!' : 'Ultima fermata', testo: x.testo, stile: 'ferroviario', emoji: momento === 'mattina' ? '🚆' : '🌙' }
      : { ...base, id: `c${i + 1}`, nome_autore: 'Proverbi e aforismi', modello: 'raccolta di Claude', tipo: x.tipo,
        titolo: momento === 'mattina' ? 'Per oggi' : 'Prima di dormire', testo: x.testo, stile: 'detto', emoji: '📜' }))
      .map(c => ({ ...c, palette: momento === 'mattina' ? ['#F6C28B', '#E07A5F', '#3D405B', '#FDF4E3'] : ['#F2C14E', '#C9ADA7', '#1B2A49', '#F5F0E1'] }));
    if (scelti.length) {
      if (scelti[0].tipo === 'rima') ricorda('buongiorno-rime-usate', scelti[0].chiave, usate);
      else ricorda('buongiorno-detti-usati', scelti[0].chiave, usati);
    }
  }
  if (!candidati.length) {
    const testi = (riserva?.[momento] || []).filter(t => ['tutte', stag].includes(t.stagione || 'tutte') && ['tutti', nomeGiorno].includes(t.giorno || 'tutti') && !altroSaluto(t.testo || '', saluto));
    let usati = [];
    try { const l = JSON.parse(localStorage.getItem('buongiorno-riserva-usati') || '[]'); if (Array.isArray(l)) usati = l; } catch { /* memoria non disponibile */ }
    const rng = rngDa(iso + momento), mescolati = testi.map(t => [rng(), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const freschi = mescolati.filter(t => !usati.includes(t.titolo)), scelti = [...freschi, ...mescolati].filter((t, i, a) => a.indexOf(t) === i).slice(0, 4);
    try { localStorage.setItem('buongiorno-riserva-usati', JSON.stringify([...scelti.slice(0, 1).map(t => t.titolo), ...usati.filter(u => u !== scelti[0]?.titolo)].slice(0, 24))); } catch { /* ok */ }
    candidati = scelti.map((t, i) => ({ ...base, id: `c${i + 1}`, nome_autore: 'Riserva di Claude', modello: 'testi preparati', tipo: t.tipo || 'frase',
      titolo: t.titolo || '', testo: t.testo || '', stile: t.stile || '', emoji: t.emoji || '✨', palette: t.palette || ['#F6C28B', '#E07A5F', '#3D405B', '#FDF4E3'] }));
  }
  if (!candidati.length) throw Error('Nessun testo disponibile');
  return { versione: 2, generato_il: new Date().toISOString(), fonte_edizione: 'telefono', data: iso, momento, tema,
    saluto: momento === 'mattina' ? 'Buongiorno' : 'Buonanotte', etichetta_giorno: `${nomeGiorno[0].toUpperCase() + nomeGiorno.slice(1)} ${d.getUTCDate()} ${MESI[d.getUTCMonth()]}`,
    santo, santo_domani: { principale: santoDomani.principale, nomi: santoDomani.nomi }, nato, nati: natiDi(iso, almanacco, momento),
    ricorrenze: ricorrenze(iso), meteo: met, luna: luna(iso), stagione: stag, vincitore: 'c1', candidati,
    gara: { concorrenti: [], giudici: [], riassunto: '' }, archivio: [], costi_stimati_usd: 0 };
}
