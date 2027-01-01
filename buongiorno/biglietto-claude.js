// Il biglietto del treno disegnato da Claude (primo nella gara del 31 dicembre 2026), 1080×1350, corretto con le osservazioni delle due giurie.
// Che cosa c'è scritto lo decide biglietto.js: qui arriva v, già pronto, con la funzione v.testo per scrivere.
// La linea di strappo è il binario: le traversine sono i fori della perforazione. Il foro del controllore è il sole:
// di giorno ci si vede il legno del bancone; di sera sotto c'è il marmo, e diventa la luna.
// Il santo e il personaggio sono le fermate del viaggio; la macchina porta il numero del giorno.
import { aRighe, spezza } from './biglietto.js';

const W = 1080, H = 1350, TAU = Math.PI * 2;
const L = 32, T = 28, R = 1048, B = 1312, RAGGIO = 13;                 // il cartoncino: bordi e angoli
const GIORNO = {
  sera: false,
  carta: '#f1e3bf', chiara: '#f8eed3', bordo: '#dec893', anima: '#cdb988', taglio: '#8f7546', retino: '#b7bd8f', tinta: '#c7ae74',
  nero: '#14302a', filo: '#14302a', rosso: '#a3271c', etichetta: '#a3271c', saluto: '#a3271c', ombraSaluto: '#dcb878', timbro: '#4b3a94', penna: '#1c3a7a',
  fascia: '#14302a', onde: '#33604f', bianco: '#f6ebcd', quadrante: '#f8eed3', segno: '#14302a',
  luce: '#efe0ba', vuoto: '#d9c594', ombra: '#66735d', castano: '#7a3d22', acciaio: '#efe0ba', finestra: '#f6ebcd', interno: null, lume: '#f6ebcd',
  fumo: '#f9f1da', fumoOmbra: '#d8c08a', alba: '#e3a06a', lontano: '#e0cc9c', vicino: '#d3bd88', pini: '#b3a06c',
};
const NOTTE = {
  sera: true,
  carta: '#1a2748', chiara: '#233360', bordo: '#111b36', anima: '#53618c', taglio: '#070c1c', retino: '#2f4176', tinta: '#4a5e98',
  nero: '#0b142c', filo: '#e9d9b0', rosso: '#c4503c', etichetta: '#ff9d86', saluto: '#f7c968', ombraSaluto: '#0d1630', timbro: '#ff9d7d', penna: '#f4e8c6',
  fascia: '#0b142c', onde: '#33457d', bianco: '#e9d9b0', quadrante: '#f6e8c0', segno: '#14203f',
  luce: '#e9d9b0', vuoto: '#26376a', ombra: '#0f1936', castano: '#96532f', acciaio: '#efe0ba', finestra: '#f6bf55', interno: '#c98a35', lume: '#ffe08a',
  fumo: '#4d60a0', fumoOmbra: '#2f3f75', alba: null, lontano: '#24346a', vicino: '#1e2c5a', pini: '#3b4d86',
};
// contrasto alto: carta più chiara (o più scura di sera), inchiostri pieni, niente retino e niente puntini consumati
const GIORNO_FORTE = { ...GIORNO, forte: true, carta: '#fdf6e2', chiara: '#fffcf2', bordo: '#f1e4c2', nero: '#04140f', filo: '#04140f', etichetta: '#7d0f08', saluto: '#8d120b', penna: '#0b2560' };
const NOTTE_FORTE = { ...NOTTE, forte: true, carta: '#0c1630', chiara: '#101d3f', bordo: '#080f22', filo: '#fff7e0', bianco: '#fff7e0', luce: '#fff7e0', etichetta: '#ffc4b0', saluto: '#ffdc8a', timbro: '#ffc4b0' };
const caso = seme => () => ((seme = Math.imul(seme, 1664525) + 1013904223 >>> 0) / 4294967296);   // numeri a caso, ma sempre gli stessi
const tela = (w, h) => typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
const memoria = new Map();                                             // mattonelle di grana e retino: si fanno una volta sola
const stringi = (z, a, b) => z < a ? a : z > b ? b : z;

// ───────────── testi: prima si misurano, poi si dà a v.testo un riquadro già giusto
const FAMIGLIE = { Lora: '"Lora", Georgia, serif', Playball: '"Playball", Georgia, serif' };
const tipo = (n, o) => (o.corsivo ? 'italic ' : '') + (o.peso || 400) + ' ' + n + 'px ' + FAMIGLIE[o.font || 'Lora'];
const GRASSO = { peso: 700 }, MEZZO = { peso: 600 }, CORSIVO = { peso: 600, corsivo: true }, NORMALE = {}, MANO = { font: 'Playball' };
let metro = new Map();                                                 // larghezze delle parole a 100 punti, rifatte a ogni cartolina
function parole(g, s, o) {
  const st = tipo(100, o), chiave = st + s;
  let r = metro.get(chiave);
  if (!r) {
    g.font = st;
    r = s.split('\n').map(par => par.trim().split(/\s+/).map(p => [p, g.measureText(p).width / 100]));
    r.spazio = (g.measureText('a a').width - g.measureText('aa').width) / 100;
    metro.set(chiave, r);
  }
  return r;
}
// Il corpo più grande (da max a min) che sta in w × alto. intere: le righe già divise non si spezzano.
function componi(g, s, o, w, max, min, alto = 1e5, intere = false) {
  const par = parole(g, s, o);
  for (let n = max; ;) {
    const righe = par.flatMap(ps => intere ? [ps.map(p => p[0]).join(' ')] : aRighe(ps, par.spazio, w / n).righe), h = righe.length * n * 1.3;
    if (h > alto && n > min) { n = stringi(Math.ceil(n * Math.sqrt(alto / h)), min, n - 1); continue; }
    g.font = tipo(n, o);
    const largo = Math.max(...righe.map(r => g.measureText(r).width));   // misura vera al corpo scelto
    if (largo > w && n > min) { n = stringi(Math.ceil(n * w / largo), min, n - 1); continue; }
    return { s: righe.join('\n'), n, o, righe: righe.length, largo, h };
  }
}
const inRiga = (g, s, o, w, max, min) => componi(g, s, o, w, max, min, 1e5, true);
// x, w: lo spazio in cui allineare; y: il bordo alto, oppure la mezzeria se mezzo è vero
function scrivi(v, c, x, y, w, colore, allinea = 'left', mezzo = false) {
  const largo = c.largo + 4, dx = allinea === 'center' ? (w - largo) / 2 : allinea === 'right' ? w - largo : 0;
  v.testo(c.s, { x: x + dx, y: mezzo ? y - c.h / 2 : y, w: largo, h: c.h + 1 }, c.n,
    { font: c.o.font || 'Lora', peso: c.o.peso || 400, corsivo: !!c.o.corsivo, colore, allinea, minimo: Math.min(c.n, 12) });
}

// ───────────── il piano d'appoggio: bancone di legno (giorno), marmo (sera). Solo dove si vede: attorno al biglietto o dentro i fori
function piano(g, sera, foro = null, luna = false) {
  const [x0, y0, x1, y1] = foro || [0, 0, W, H], r = caso(sera ? 41 : 17), l = g.createLinearGradient(0, 0, W, H);
  (luna ? ['#d8d2c4', '#e9e4d8', '#cfc8b8'] : sera ? ['#6f6d6a', '#7d7a75', '#66645f'] : ['#bf7831', '#d49145', '#b56d2c']).forEach((c, i) => l.addColorStop(i / 2, c));
  g.fillStyle = l; g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); if (!foro) g.rect(60, 60, W - 120, H - 120); g.fill('evenodd');
  g.lineCap = 'butt';
  if (sera) {
    for (let i = 0; i < 30; i++) {                                     // le vene del marmo
      const fine = i % 3 > 0, a = .5 + r() * .5; let x = r() * W * 1.3 - 150, y = r() * H;
      g.lineWidth = fine ? .8 + r() * 1.6 : 10 + r() * 18; g.strokeStyle = fine ? (luna ? 'rgba(112,108,106,.34)' : 'rgba(38,37,38,.42)') : 'rgba(40,38,38,.14)';
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 9; j++) { x += Math.cos(a) * 50 + r() * 34 - 17; y += Math.sin(a) * 50 + r() * 34 - 17; g.lineTo(x, y); }
      g.stroke();
    }
    return;
  }
  for (const [n, c, w] of [[84, 'rgba(104,52,12,.34)', 1.6], [48, 'rgba(88,42,10,.35)', 2.8], [54, 'rgba(244,192,118,.38)', 1.7]]) {   // le venature del legno
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const y = r() * (H + 20) - 10, a = 3 + r() * 9, f = r() * TAU;
      const vena = (p, z) => { for (let x = p; ; x = Math.min(x + 44, z)) { g[x === p ? 'moveTo' : 'lineTo'](x, y + a * Math.sin(x / 190 + f)); if (x >= z) break; } };
      if (foro) { if (y > y0 - 14 && y < y1 + 14) vena(x0, x1); } else if (y < 46 || y > H - 54) vena(0, W); else { vena(0, 40); vena(W - 40, W); }
    }
    g.strokeStyle = c; g.lineWidth = w; g.stroke();
  }
}

// ───────────── la carta: in una mattonella grana, fibre e retino di fondo; a parte, sfumate, le macchie d'età
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function carta(C, sera) {
  if (memoria.has(C)) return memoria.get(C);
  const r = caso(5), t = tela(360, 360), q = t.getContext('2d'), d = q.createImageData(360, 360), px = new Uint32Array(d.data.buffer), forza = sera ? 15 : 25;
  for (let i = 0, k = 77; i < 14400; i++) { k = Math.imul(k, 1664525) + 1013904223 | 0; px[i] = ((k >>> 16 & 255) * forza >> 8) << 24 | ((k >>> 24) > 132 ? 0xE6FAFF : 0x143046); }
  for (let y = 40; y < 360; y++) { const o = y % 40 * 360, z = (y / 40 | 0) * 131 % 360; px.copyWithin(y * 360, o + z, o + 360); px.copyWithin(y * 360 + 360 - z, o, o + z); }   // 40 righe di puntini, ripetute spostate
  q.putImageData(d, 0, 0);
  q.lineWidth = 1;
  for (const c of sera ? ['rgba(255,255,255,.07)', 'rgba(0,0,0,.16)'] : ['rgba(110,74,30,.18)', 'rgba(255,255,255,.4)']) {   // fibre
    q.beginPath();
    for (let i = 0; i < 16; i++) { const x = 20 + r() * 320, y = 20 + r() * 320, a = r() * TAU; q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + .7) * 17, y + Math.sin(a + .7) * 17); }
    q.strokeStyle = c; q.stroke();
  }
  const o = tela(60, 36), oq = o.getContext('2d'); oq.strokeStyle = C.retino; oq.lineWidth = .9;   // retino: sei onde sfasate, come nelle carte valori
  for (let f = 0; f < 6; f++) for (const y of [-18, 18, 54]) { oq.beginPath(); for (let x = -4; x <= 64; x += 4) oq.lineTo(x, y + 13 * Math.sin((x / 60 + f / 6) * TAU)); oq.stroke(); }
  q.globalAlpha = C.forte ? .12 : sera ? .5 : .44; q.fillStyle = q.createPattern(o, 'repeat'); q.fillRect(0, 0, 360, 360);
  const m = tela(32, 40), s = m.getContext('2d'), e = s.createImageData(32, 40), toni = [C.chiara, C.carta, C.bordo].map(rgb);
  for (let y = 0, i = 0; y < 40; y++) for (let x = 0; x < 32; x++) {
    const orlo = Math.max(0, 1 - Math.min(x, 31 - x, y, 39 - y) / 1.8) * .35, centro = Math.max(0, Math.hypot((x - 15.5) / 20.8, (y - 19.5) / 25.6) - .12) * .95;
    const k = 2 * Math.min(.999, centro + orlo + r() * .16), a = toni[k | 0], b = toni[(k | 0) + 1], f = k % 1;
    for (let j = 0; j < 3; j++) e.data[i++] = a[j] + (b[j] - a[j]) * f;
    e.data[i++] = 255;
  }
  s.putImageData(e, 0, 0);
  const fatta = { t, m }; memoria.set(C, fatta); return fatta;
}
function sagoma(g, yS, dx = 0, dy = 0) {                               // il contorno, con le due tacche dove si strappa
  const l = L + dx, r = R + dx, a = T + dy, b = B + dy, y = yS + dy;
  g.beginPath(); g.moveTo(l + RAGGIO, a); g.arcTo(r, a, r, b, RAGGIO); g.lineTo(r, y - 11); g.arc(r, y, 11, -TAU / 4, TAU / 4, true); g.arcTo(r, b, l, b, RAGGIO);
  g.arcTo(l, b, l, a, RAGGIO); g.lineTo(l, y + 11); g.arc(l, y, 11, TAU / 4, -TAU / 4, true); g.arcTo(l, a, r, a, RAGGIO); g.closePath();
}
function cartoncino(g, C, sera, yS) {
  // l'ombra sul piano: quattro lati e quattro angoli sfumati
  const om = 26, l = L + 5, a = T + 10, r = R + 5, b = B + 8, scuro = sera ? 'rgba(30,24,14,' : 'rgba(50,20,0,';
  const sfuma = q => { for (let i = 0; i <= 6; i++) q.addColorStop(i / 6, scuro + (.5 * Math.pow(1 - i / 6, 2)).toFixed(3) + ')'); g.fillStyle = q; };
  g.fillStyle = scuro + '.5)'; g.fillRect(l, B - 20, r - l, b - B + 20); g.fillRect(R - 20, a, r - R + 20, B - 20 - a);
  for (const [x, y, w, h, x0, y0, x1, y1] of [[l, a - om, r - l, om, 0, a, 0, a - om], [l, b, r - l, om, 0, b, 0, b + om], [l - om, a, om, b - a, l, 0, l - om, 0], [r, a, om, b - a, r, 0, r + om, 0]]) { sfuma(g.createLinearGradient(x0, y0, x1, y1)); g.fillRect(x, y, w, h); }
  for (const [x, y, dx, dy] of [[l, a, om, om], [r, a, 0, om], [l, b, om, 0], [r, b, 0, 0]]) { sfuma(g.createRadialGradient(x, y, 0, x, y, om)); g.fillRect(x - dx, y - dy, om, om); }
  g.lineWidth = 2.4;                                                   // lo spessore: strati di pasta di carta
  for (let i = 5; i > 0; i--) { sagoma(g, yS, i * .7 - .6, i - .6); g.strokeStyle = i === 5 ? C.taglio : i % 2 ? C.anima : C.bordo; g.stroke(); }
  const { t, m } = carta(C, sera);
  g.save(); sagoma(g, yS); g.clip(); g.drawImage(m, L, T, R - L, B - T); g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(L, T, R - L, B - T); g.restore();
  g.strokeStyle = sera ? 'rgba(190,205,245,.28)' : 'rgba(255,252,238,.85)'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(L + 1, B - RAGGIO); g.lineTo(L + 1, T + RAGGIO); g.arcTo(L + 1, T + 1, L + RAGGIO, T + 1, RAGGIO); g.lineTo(R - RAGGIO, T + 1); g.stroke();
}
// Gli anni: l'inchiostro ha saltato qualche puntino e un angolo è stato piegato.
function usura(g, C, sera, zone) {
  const chiave = 'usura' + sera;
  if (C.forte) return;
  if (!memoria.has(chiave)) {
    const t = tela(200, 200), q = t.getContext('2d'), d = q.createImageData(200, 200), px = new Uint32Array(d.data.buffer), [a, b, c] = rgb(C.carta), tinta = c << 16 | b << 8 | a;
    for (let i = 0, k = 61; i < 390; i++) {
      k = Math.imul(k, 1664525) + 1013904223 | 0; const p = (k >>> 8) % 39400, lato = (k >>> 28) > 13 ? 3 : (k >>> 28) > 7 ? 2 : 1, forza = 60 + (k >>> 20 & 127);
      for (let j = 0; j < lato * lato; j++) px[p + (j / lato | 0) * 200 + j % lato] = (j % 3 ? forza * .6 : forza) << 24 | tinta;
    }
    q.putImageData(d, 0, 0); memoria.set(chiave, t);
  }
  g.fillStyle = g.createPattern(memoria.get(chiave), 'repeat'); for (const z of zone) g.fillRect(...z);
  for (const [d, c] of [[0, sera ? 'rgba(0,0,0,.34)' : 'rgba(96,62,20,.30)'], [1.6, sera ? 'rgba(170,190,240,.22)' : 'rgba(255,252,236,.62)']]) {
    g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L + d, B - 104); g.quadraticCurveTo(L + 46 + d, B - 58, L + 118 + d, B - 1); g.stroke();
  }
  const l = g.createLinearGradient(L + 62, B - 58, L + 38, B - 28); l.addColorStop(0, sera ? 'rgba(0,0,0,.22)' : 'rgba(110,74,26,.20)'); l.addColorStop(1, 'rgba(110,74,26,0)');
  g.fillStyle = l; g.beginPath(); g.moveTo(L, B - 104); g.quadraticCurveTo(L + 46, B - 58, L + 118, B); g.lineTo(L + 14, B); g.lineTo(L, B - 14); g.fill();
}

// ───────────── ornamenti della stampa
function nastro(g, colore, x0, x1, yc, amp, giri, n) {                 // guilloche: onde intrecciate in un nastro dall'orlo smerlato
  g.strokeStyle = colore; g.lineWidth = 1.1;
  for (let f = 0; f < n; f++) {
    g.beginPath();
    for (let x = x0; x <= x1 + 9; x += 9) { const u = (x - x0) / (x1 - x0) * TAU * giri; g.lineTo(x, yc + amp * (.84 + .16 * Math.cos(u * 4)) * Math.sin(u + f / n * TAU + .5 * Math.sin(u * 2))); }
    g.stroke();
  }
}
function cornice(g, C, d, spessa, r, vuoto) {                          // angoli rientranti; in basso si interrompe per l'avvertenza
  const x0 = L + d, y0 = T + d, x1 = R - d, y1 = B - d;
  g.beginPath(); g.moveTo(W / 2 - vuoto / 2, y1); g.lineTo(x0 + r, y1); g.arc(x0, y1, r, 0, -TAU / 4, true); g.lineTo(x0, y0 + r); g.arc(x0, y0, r, TAU / 4, 0, true);
  g.lineTo(x1 - r, y0); g.arc(x1, y0, r, Math.PI, TAU / 4, true); g.lineTo(x1, y1 - r); g.arc(x1, y1, r, -TAU / 4, Math.PI, true); g.lineTo(W / 2 + vuoto / 2, y1);
  g.strokeStyle = C.filo; g.lineWidth = spessa; g.stroke();
}
function disco(g, x, y, r, colore) { g.fillStyle = colore; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function stemma(g, C, x, y, r) {                                       // una ruota motrice: il contrappeso è un sorriso
  g.save(); g.translate(x, y);
  disco(g, 0, 0, r, C.filo); disco(g, 0, 0, r * .93, C.chiara); disco(g, 0, 0, r * .87, C.filo); disco(g, 0, 0, r * .71, C.chiara);
  g.strokeStyle = C.filo; g.lineWidth = r * .07; g.beginPath();
  for (let i = 0; i < 12; i++) { const a = (i + .5) * TAU / 12; g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * .74, Math.sin(a) * r * .74); }
  g.stroke();
  const a = TAU * .035, q = r * .72;
  g.fillStyle = C.rosso; g.beginPath(); g.arc(0, 0, q, a, TAU / 2 - a); g.quadraticCurveTo(0, r * .5, Math.cos(a) * q, Math.sin(a) * q); g.fill(); g.strokeStyle = C.chiara; g.lineWidth = r * .05; g.stroke();
  for (const s of [-.3, .3]) { disco(g, s * r, -r * .3, r * .17, C.chiara); disco(g, s * r, -r * .3, r * .115, C.filo); }
  disco(g, 0, 0, r * .17, C.filo); disco(g, 0, 0, r * .08, C.chiara);
  g.restore();
}
function orologio(g, C, x, y, r, ora) {                                // l'orologio della stazione segna l'ora del treno
  const [, h = 7, m = 30] = /(\d+)\D+(\d+)/.exec(ora) || [];
  g.save(); g.translate(x, y); disco(g, 0, 0, r, C.filo); disco(g, 0, 0, r * .87, C.quadrante);
  const raggio = (a, da, al, w) => { g.lineWidth = r * w; g.beginPath(); g.moveTo(Math.sin(a) * r * da, -Math.cos(a) * r * da); g.lineTo(Math.sin(a) * r * al, -Math.cos(a) * r * al); g.stroke(); };
  g.strokeStyle = C.segno; g.lineCap = 'butt';
  for (let i = 0; i < 12; i++) raggio(i * TAU / 12, .63, .8, i % 3 ? .05 : .1);
  raggio((h % 12 + m / 60) / 12 * TAU, -.14, .47, .13); raggio(m / 60 * TAU, -.14, .7, .085); disco(g, 0, 0, r * .1, C.rosso);
  g.restore();
}
function martelletti(g, x, y, r, colore) {                             // il segno dell'orario: «si effettua nei giorni feriali»
  g.save(); g.translate(x, y); g.scale(r, r); g.fillStyle = colore;
  for (const d of [-1, 1]) { g.save(); g.rotate(d * TAU / 8); g.fill(new Path2D('M-.1 -1h.2V1h-.2z M-.55 -1.12H.3L.62 -.9L.3 -.68H-.55z')); g.restore(); }
  g.restore();
}

// ───────────── il treno, in centimetri veri (y = 0 è il piano del ferro): locomotiva 1-3-0 a due cilindri esterni con distribuzione
// Walschaerts, tender a tre assi, carrozza centoporte. x, y: dove poggia la coda del tender; k: punti per centimetro
function treno(g, v, C, x, y, k, sinistra, cielo) {
  g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round';
  const sera = C.sera, sottile = .9 / k;                          // nessun tratto sotto 0,9 punti
  const P = d => typeof d === 'string' ? new Path2D(d) : d;
  const F = (d, c) => { g.fillStyle = c; g.fill(P(d)); };
  const S = (d, c, w) => { g.strokeStyle = c; g.lineWidth = Math.max(w, sottile); g.stroke(P(d)); };
  const FS = (d, c, filo = C.filo, w = 2) => { const p = P(d); F(p, c); S(p, filo, w); };
  const tondi = (...cerchi) => { const p = new Path2D(); for (const [cx, cy, r] of cerchi) { p.moveTo(cx + r, cy); p.arc(cx, cy, r, 0, TAU); } return p; };
  const punti = (d, passo, w) => { g.setLineDash([.1, passo]); S(d, C.luce, w); g.setLineDash([]); };   // chiodature
  const scritta = (t, X, Y, w, h) => { if (t) v.testo(t, { x: X, y: Y, w, h }, Math.round(h * .74), { font: 'Lora', colore: C.luce, allinea: 'center', peso: 700, corsivo: false, minimo: 8, decoro: true }); };
  const ruota = (cx, r, razze, giro, peso) => {                        // cerchione, razze, mozzo; il contrappeso sta dalla parte opposta alla manovella
    const cy = -r, q = r * .85, p = new Path2D();
    FS(tondi([cx, cy, r]), C.nero, C.filo, 1.2); F(tondi([cx, cy, r * .84]), C.vuoto);
    for (let i = 0; i < razze; i++) {
      const a = giro + i * TAU / razze, c = Math.cos(a), s = Math.sin(a), w0 = r * .055, w1 = r * .036;
      p.moveTo(cx - s * w0, cy + c * w0); p.lineTo(cx + c * q - s * w1, cy + s * q + c * w1); p.lineTo(cx + c * q + s * w1, cy + s * q - c * w1); p.lineTo(cx + s * w0, cy - c * w0); p.closePath();
    }
    F(p, C.rosso);
    if (peso) { const a = giro + Math.PI, z = new Path2D(); z.arc(cx, cy, q, a - .62, a + .62); z.quadraticCurveTo(cx + Math.cos(a) * r * .4, cy + Math.sin(a) * r * .4, cx + Math.cos(a - .62) * q, cy + Math.sin(a - .62) * q); F(z, C.rosso); }
    S(tondi([cx, cy, q]), C.rosso, r * .05); S(tondi([cx, cy, r * .925]), C.luce, 1.4); F(tondi([cx, cy, r * .19]), C.rosso); F(tondi([cx, cy, r * .09]), C.nero);
  };
  const biella = (x0, y0, x1, y1, h0, h1, r0, r1) => {                 // fusto scanalato con le due teste
    const a = Math.atan2(y1 - y0, x1 - x0), s = Math.sin(a), c = Math.cos(a), p = tondi([x0, y0, r0], [x1, y1, r1]), z = new Path2D();
    p.moveTo(x0 - s * h0, y0 + c * h0); p.lineTo(x0 + s * h0, y0 - c * h0); p.lineTo(x1 + s * h1, y1 - c * h1); p.lineTo(x1 - s * h1, y1 + c * h1); p.closePath();
    z.moveTo(x0 + c * r0 * 1.5, y0 + s * r0 * 1.5); z.lineTo(x1 - c * r1 * 1.5, y1 - s * r1 * 1.5);
    S(p, C.nero, 4.4); F(p, C.acciaio); S(z, C.nero, 1.8); F(tondi([x0, y0, r0 * .4], [x1, y1, r1 * .4]), C.nero);
  };
  fumata();
  if (sinistra < -80) carrozza();
  // tender: ruote, telaio con parasale e balestre, carbone, cassa
  F('M84 -118H626V-60H84z', C.ombra); for (const cx of [158, 335, 512]) ruota(cx, 55, 10, .2);
  FS('M70 -126H632V-92H584L560 -46H540L536 -74H488L484 -46H464L440 -92H407L383 -46H363L359 -74H311L307 -46H287L263 -92H230L206 -46H186L182 -74H134L130 -46H110L86 -92H70z', C.nero, C.filo, 1.2);
  for (const cx of [158, 335, 512]) { g.save(); g.translate(cx, 0); FS('M-13 -68h26v26h-26z', C.nero, C.luce, 1.8); S('M-38 -98Q0 -76 38 -98M-30 -102Q0 -85 30 -102M-6 -55h12', C.luce, 1.7); g.restore(); }
  FS('M330 -284Q336 -306 352 -308Q362 -326 382 -320Q396 -336 414 -327Q428 -344 448 -333Q466 -348 484 -335Q504 -344 516 -331Q536 -336 548 -322Q572 -326 584 -312Q604 -308 612 -284z', C.nero);
  S('M366 -314q8 -6 14 -2M408 -322q10 -7 16 0M462 -334q10 -5 14 2M520 -322q8 -6 14 0M568 -312q8 -4 12 2M438 -314q8 -6 14 0M494 -316q10 -5 14 1', C.luce, 1.6);
  FS('M72 -128V-276Q72 -286 82 -286H328L350 -304H604L622 -286Q628 -284 628 -276V-128z', C.nero); S('M78 -274H622M78 -140H622', C.luce, 1.4);
  punti('M86 -266H620M86 -148H620M250 -262V-150M440 -262V-150', 7, 2.4); scritta('F. B. U.', 262, -236, 166, 62);
  FS('M112 -286v-12h56v12z M122 -298v-8h36v8z', C.nero); S('M66 -272V-126M72 -240H66M72 -210H66M72 -180H66', C.filo, 2.4);
  FS('M58 -136h14v56h-14z', C.rosso); FS('M58 -118L30 -114V-96L58 -92z M30 -111h-26v12h26z M4 -130q-17 24 0 48h4v-48z', C.nero, C.filo, 1.2);
  // telaio, ceneraio, tubi della sabbia, cacciapietre, ruote e ceppi dei freni
  F('M628 -152H676V-144H628z M640 -112H700V-100H640z', C.nero); F('M690 -132H1552V-92H1470L1446 -78H700z M862 -160H1010V-70L990 -54H892L862 -76z', C.ombra);
  S('M1268 -166Q1254 -120 1270 -10M1090 -160Q1070 -110 1082 -10', C.filo, 3); FS('M1494 -96H1514L1508 -14L1492 -10z', C.nero, C.filo, 1.2);
  const giro = 55 * Math.PI / 180, mx = 35 * Math.cos(giro), my = -75.5 + 35 * Math.sin(giro);   // manovella da 35 cm, ferma in basso avanti
  ruota(1432, 43, 9, .5); for (const cx of [805, 995, 1185]) { ruota(cx, 75.5, 15, giro, true); FS('M' + (cx - 84) + ' -112q-8 34 4 70h7q-10 -36 -4 -70z', C.nero, C.filo, 1); }
  // caldaia, focolaio, camera a fumo; i tratti di luce sempre più fini fanno il tondo, come in un'incisione
  FS('M1370 -194H1504L1492 -120H1384z', C.nero, C.filo, 1.2); FS('M1010 -196H1352V-340H1010z', C.nero); FS('M866 -160V-338Q866 -344 874 -344H1002Q1012 -344 1012 -336V-160z', C.nero);
  FS('M1538 -338Q1564 -268 1538 -198z M1549 -275h13v14h-13z M1350 -190V-346H1528V-190z M1526 -188V-348H1538V-188z', C.nero);
  for (const [q, w] of [[-327, 5.5], [-317, 3.6], [-308, 2.4], [-300, 1.6]]) S('M876 ' + q + 'H1002M1018 ' + q + 'H1342M1358 ' + (q - 3) + 'H1520', C.luce, w);
  S('M1010 -340V-196M1092 -340V-196M1206 -340V-196M1322 -340V-196M1350 -346V-190M1526 -346V-190M1541 -300Q1552 -268 1541 -236', C.luce, 1.8);
  punti('M1360 -198H1520M1340 -330V-200M880 -240H1000M880 -200H1000', 9, 2.8);
  // fumaiolo, sabbiera, duomo, valvole di sicurezza, fischio
  FS('M1400 -344Q1418 -350 1420 -366L1416 -412H1410V-425H1474V-412H1468L1464 -366Q1466 -350 1484 -344z M1218 -339Q1228 -346 1228 -358V-374C1228 -393 1246 -398 1268 -398C1290 -398 1308 -393 1308 -374V-358Q1308 -346 1318 -339z', C.nero);
  FS('M1074 -339Q1086 -346 1086 -362V-384C1086 -406 1100 -416 1120 -416C1140 -416 1154 -406 1154 -384V-362Q1154 -346 1166 -339z M936 -343v-9h48v9z M942 -352v-24h12v24z M966 -352v-24h12v24z M898 -343v-26h8v26z M895 -369q7 -14 14 0z', C.nero);
  S('M1429 -404L1431 -362M1238 -384V-354M1096 -394V-358', C.luce, 4.2); S('M1438 -404V-362M1414 -412H1470M1248 -388V-352M1228 -360H1308M1106 -402V-354M1086 -364H1154', C.luce, 1.6); S('M940 -376h16M964 -376h16', C.filo, 4);
  // passerella, corrimano, asta dell'inversione, tubi, valvola di ritegno, pompa dell'aria
  FS('M866 -168H1478Q1500 -168 1510 -146L1556 -140V-133H1506Q1494 -160 1476 -160H866z', C.nero, C.filo, 1); S('M884 -284H1512Q1530 -284 1532 -270M868 -182L1118 -178L1128 -146', C.luce, 2.5);
  F(tondi(...[884, 960, 1050, 1150, 1250, 1340, 1440, 1510].map(a => [a, -284, 4]), [1300, -268, 7]), C.luce);
  S('M1236 -340Q1222 -280 1226 -196M1300 -340Q1310 -300 1302 -286M1300 -262Q1300 -226 1270 -196M1056 -240Q1030 -244 1022 -300', C.luce, 1.9);
  FS('M1056 -252h38v36h-38z M1064 -216h22v10h-22z M1058 -206h34v38h-34z', C.nero, C.luce, 1.8); S('M1060 -198h30M1060 -190h30M1060 -182h30M1060 -174h30', C.luce, 1.4);
  // cabina: il macchinista si affaccia e saluta; sulla fiancata il numero del giorno
  if (C.interno) F('M676 -372H868V-262H676z', C.interno);
  F('M690 -262V-296Q690 -308 702 -308H716Q726 -306 726 -296V-262z M696 -324h26l5 3h-6v-4q-1 -11 -13 -11t-12 11z M692 -300L672 -322L678 -328L700 -308z', C.nero); F(tondi([710, -320, 11]), C.nero);
  FS('M868 -118H704Q672 -118 672 -150V-264H684Q716 -266 726 -290Q732 -304 732 -326V-372H868z M632 -371H890V-380Q888 -398 872 -400H652Q634 -398 632 -380z M716 -400v-8h80v8z', C.nero); S('M660 -371V-264', C.filo, 3);
  FS('M770 -334V-274Q770 -268 776 -268H836Q842 -268 842 -274V-334Q842 -340 836 -340H776Q770 -340 770 -334z', C.finestra); S('M806 -340V-268', C.filo, 3); S('M640 -388H882M680 -130H860V-252H734', C.luce, 1.4);
  FS('M684 -118h5v72h-5z M724 -118h5v72h-5z M680 -86h54v6h-54z M680 -52h54v6h-54z', C.nero, C.filo, 1); scritta(String(v.serie || '').trim().split(/\s+/).reverse().join('.'), 706, -226, 150, 54);
  // cilindro, cassetto cilindrico, guide e testa a croce
  F('M1346 -196H1398L1380 -152H1322z', C.nero); S('M1356 -192L1336 -156', C.luce, 2);
  FS('M1410 -148h8v22h-8z M1264 -146h12v18h-12z M1276 -158H1410V-116H1276z M1394 -108h9v52h-9z M1279 -108h9v52h-9z M1403 -88h34v12h-34z M1288 -116H1394V-48H1288z', C.nero, C.luce, 1.7);
  S('M1300 -108H1382M1300 -101H1382M1288 -150H1398', C.luce, 1.8); S('M1300 -48v12M1384 -48v12', C.filo, 4);
  const xc = 995 + mx + Math.sqrt(222 * 222 - (my + 82) * (my + 82));   // la testa a croce sta dove la porta davvero una biella di 222 cm
  FS('M1166 -106H1282V-99H1166z M1166 -65H1282V-58H1166z', C.acciaio, C.nero, 1.6); FS('M1158 -162H1172V-54H1158z', C.nero, C.luce, 1.2); S('M' + xc + ' -82H1282', C.nero, 9); S('M' + xc + ' -82H1282', C.acciaio, 5);
  // bielle accoppiate, biella motrice, contromanovella, glifo, leva d'avanzo
  biella(805 + mx, my, 995 + mx, my, 4.6, 4.6, 9, 10); biella(995 + mx, my, 1185 + mx, my, 4.6, 4.6, 10, 9); biella(995 + mx, my, xc, -82, 7, 5, 12, 7);
  FS('M' + (xc - 18) + ' -98h36v32h-36z', C.acciaio, C.nero, 2); F(tondi([xc, -82, 5]), C.nero);
  const ex = 995 + 14 * Math.sin(giro), ey = -75.5 - 14 * Math.cos(giro);
  biella(995 + mx, my, ex, ey, 5, 4, 8, 6); biella(ex, ey, 1138, -100, 3, 3, 6, 5); FS('M1134 -162h22v36h-22z', C.nero, C.luce, 1.2);
  S('M1140 -160Q1152 -128 1140 -98', C.nero, 12); S('M1140 -158Q1152 -128 1140 -100', C.acciaio, 7); S('M1141 -152Q1150 -128 1141 -106', C.nero, 2);
  const leve = new Path2D('M1144 -142L1258 -138L1264 -137M1257 -144L1252 -60L' + xc + ' -62'); S(leve, C.nero, 7); S(leve, C.acciaio, 4);
  // testata: traversa rossa, respingente, tubi del freno, fanali
  FS('M1552 -140h16v58h-16z', C.rosso); FS('M1568 -120L1596 -115V-97L1568 -92z M1596 -111h16v10h-16z M1611 -131q12 25 0 50h-4v-50z', C.nero, C.filo, 1.2); S('M1572 -88q10 6 8 22t6 20M1566 -84q-2 26 6 40', C.filo, 4);
  FS('M1542 -146v-8h26v8z M1540 -154h26v-26q0 -4 -4 -4h-18q-4 0 -4 4z M1546 -184h14v-7h-14z M1510 -346h22v-6h-22z M1508 -352h24v-24q0 -4 -4 -4h-16q-4 0 -4 4z M1514 -380h12v-6h-12z', C.nero, C.filo, 1.4);
  FS('M1566 -178q10 9 0 20z M1532 -374q10 9 0 19z', C.lume, C.filo, 1.4);
  if (sera) for (const [a, b] of [[1572, -168], [1537, -364]]) {
    const l = g.createLinearGradient(a, 0, a + 300, 0); l.addColorStop(0, 'rgba(255,224,138,.6)'); l.addColorStop(1, 'rgba(255,224,138,0)');
    F('M' + a + ' ' + (b - 6) + 'l300 -34v110l-300 -64z', l);
  }
  g.restore();

  function carrozza() {
    const f = sinistra - 40, vetri = new Path2D(), porte = new Path2D(), maniglie = [];
    F('M-64 -128H' + f + 'V-104H-64z', C.nero); for (const cx of [-190, -440]) ruota(cx, 48, 9, .3);
    FS('M-140 -92H-490V-78H-470L-452 -40H-428L-412 -72H-218L-202 -40H-178L-160 -78H-140z', C.nero, C.filo, 1.2);
    FS('M-62 -126V-338Q-62 -348 -74 -348H' + f + 'V-126z', C.castano); FS('M-54 -348H' + f + 'V-384H-86Q-58 -380 -54 -352z', C.nero); S('M-62 -226H' + f + 'M-62 -218H' + f, C.luce, 1.4);
    for (let cx = -112, i = 0; cx > sinistra - 80; cx -= 66, i++) {
      vetri.roundRect(cx - 22, -312, 44, 74, [8, 8, 0, 0]);
      if (i % 3 === 1) { porte.moveTo(cx - 29, -132); porte.lineTo(cx - 29, -322); porte.lineTo(cx + 29, -322); porte.lineTo(cx + 29, -132); maniglie.push([cx + 20, -206, 3.4]); if (cx - 60 > sinistra) scritta(String(v.classe || '').replace(/\D/g, ''), cx - 62, -204, 60, 62); }
    }
    FS(vetri, C.finestra); S(porte, C.filo, 2); F(tondi(...maniglie), C.luce); FS('M-70 -66H' + f + 'V-58H-70z M-70 -96H' + f + 'V-90H-70z', C.nero, C.filo, 1);
    FS('M-62 -118h22v24h-22z M-40 -113h22v14h-22z M-18 -130q17 24 0 48h-4v-48z', C.nero, C.filo, 1.2);
  }
  function fumata() {                                                  // esce stretto, si gonfia dietro la cabina, in coda si sfalda
    const r = caso(3), su = stringi((cielo / k - 432) * .85 - 12, 24, 96), ombre = [], luci = [], ricci = new Path2D();
    for (let i = 0; i < 46; i++) {
      const t = Math.pow(i / 45, 1.18), X = 1444 - 1500 * t, giu = 430 - 92 * stringi((660 - X) / 200, 0, 1) * (1 - .5 * t);
      const cima = 432 + su * Math.min(1, .3 + t * 5) * (.86 + .14 * Math.sin(t * 17 + 1)), alto = cima - giu, h = alto * (t > .62 ? 1 - (t - .62) * 1.7 : 1);
      if (t > .8 && r() < (t - .8) * 3.4) continue;
      for (const lato of i < 3 ? [0] : [1, -1, .1]) {
        const q = h * (i < 3 ? .44 : .19 + r() * .15), Y = -giu - (lato > .5 ? alto - q - r() * h * .1 : lato < 0 ? q * .8 : alto * (.3 + r() * .4)), x0 = X + (r() - .5) * 34;
        ombre.push([x0, Y, q]); luci.push([x0 + q * .12, Y - q * .15, q * .86]);
        if (q > 13 && r() < .7) { ricci.moveTo(x0 - q * .62, Y + q * .08); ricci.arc(x0, Y - q * .1, q * .66, 2.85, 1.35, true); }
      }
    }
    const p = tondi(...ombre); S(p, C.filo, 3.2 / k); F(p, C.fumoOmbra); F(tondi(...luci), C.fumo);
    g.globalAlpha = .55; S(ricci, C.filo, 1.2 / k); g.globalAlpha = 1;
  }
}
// La campagna romana in lontananza, nella sola tinta di fondo: colline e pini a ombrello; al mattino l'alba a retino, di sera luna e stelle.
function paesaggio(g, C, xF, yF, y, h) {
  const alto = stringi((h - 150) * .72, 26, 92), cima = y - h;
  if (C.alba) {
    const raggio = Math.min(250, h * 1.05), passo = 4.5;
    g.fillStyle = C.alba; g.beginPath();
    for (let j = Math.floor((cima - yF) / passo); yF + j * passo < y; j++) for (let x = xF - raggio + (j & 1) * passo; x < 1019; x += passo * 2) {
      const z = yF + j * passo, d = Math.hypot(x - xF, z - yF), q = 2.9 * (1 - d / raggio) * Math.min(1, (z - cima) / 46);
      if (d > 41 && q > .5) { g.moveTo(x + q, z); g.arc(x, z, q, 0, 7); }
    }
    g.fill();
  } else {
    const l = g.createLinearGradient(0, cima, 0, y); l.addColorStop(0, 'rgba(88,112,186,0)'); l.addColorStop(.45, 'rgba(88,112,186,.34)'); l.addColorStop(1, 'rgba(120,146,214,.6)');
    g.fillStyle = l; g.fillRect(L + 29, cima, R - L - 58, h);          // chiaro di luna: la macchina scura si stacca dal cielo
  }
  for (const [colore, a, b, f, q] of [[C.lontano, .42, .16, 118, 2.2], [C.vicino, .2, .1, 74, .4]]) {
    g.fillStyle = colore; g.beginPath(); g.moveTo(60, y);
    for (let x = 60; x <= 1024; x += 12) g.lineTo(x, y - alto * (a + b * Math.sin(x / f + q) + b * .5 * Math.sin(x / f * 2.3 + q * 2)));
    g.lineTo(1024, y); g.fill();
  }
  for (const [x, k] of [[922, .74], [958, 1.04], [1004, .84]]) {
    g.save(); g.translate(x, y - alto * .1); g.scale(alto * k / 60, alto * k / 60); g.fillStyle = g.strokeStyle = C.pini; g.lineWidth = 3;
    g.stroke(new Path2D('M0 0Q2.5 -22 -1 -44M1 -28L10 -46M1 -30L-11 -46')); g.fill(new Path2D('M-27 -43C-31 -53 -18 -58 -11 -57C-6 -65 9 -65 13 -57C23 -58 31 -51 26 -43C12 -38 -14 -38 -27 -43z')); g.restore();
  }
  if (!C.alba) {
    const r = caso(9); g.fillStyle = C.filo; g.beginPath();
    for (let i = 0; i < 34; i++) { const x = 70 + r() * 940, z = cima + 6 + r() * h * .5, q = .8 + r() * 1.5; if (Math.hypot(x - xF, z - yF) > 84) { g.moveTo(x + q, z); g.arc(x, z, q, 0, TAU); } }
    g.fill();
  }
}

// ───────────── la foto del giorno a due inchiostri: retino scuro per le ombre, retino aranciato dove la foto è calda
const stampate = new WeakMap();                                         // l'ultima stampa di ogni foto: ridisegnando la cartolina non si rifà
const lato = (foto, x) => foto ? foto['natural' + x] || foto['video' + x] || foto[x.toLowerCase()] || 0 : 0;
function dueInchiostri(foto, w, h, sera) {
  const vecchia = stampate.get(foto), nome = foto.currentSrc || foto.src, segno = [w, h, sera, nome].join();
  if (nome && vecchia && vecchia.segno === segno) return vecchia.t;                 // non per le tele: la foto di papà cambia mentre la sposta
  const fw = lato(foto, 'Width'), fh = lato(foto, 'Height'), k = Math.max(w / fw, h / fh), sw = w / k, sh = h / k, t = tela(w, h), q = t.getContext('2d', { willReadFrequently: true });
  q.imageSmoothingQuality = 'medium'; q.drawImage(foto, (fw - sw) / 2, (fh - sh) * (fh / fw > 1.6 ? .49 : .59), sw, sh, 0, 0, w, h);
  let im;
  try { im = q.getImageData(0, 0, w, h); } catch {                     // foto di un altro sito, che non si può leggere: solo viraggio
    for (const [come, c] of [['saturation', '#777'], ['multiply', '#f0d9a8']]) { q.globalCompositeOperation = come; q.fillStyle = c; q.fillRect(0, 0, w, h); }
    return t;
  }
  const p = new Uint32Array(im.data.buffer), n = p.length, conta = new Uint32Array(256), scuri = new Uint16Array(256), luma = c => ((c & 255) * 77 + (c >>> 8 & 255) * 151 + (c >>> 16 & 255) * 28) >> 8;
  for (let i = 0; i < n; i += 3) conta[luma(p[i])]++;
  const quota = z => { let s = 0, i = 0; while (i < 255 && (s += conta[i]) < n / 3 * z) i++; return i; };
  const a = quota(.015), b = Math.max(a + 24, quota(.98)), gamma = stringi(Math.log(sera ? .42 : .56) / Math.log(stringi((quota(.5) - a) / (b - a), .05, .95)), .5, 1.6);   // le ombre si aprono: il treno della foto si deve riconoscere
  for (let i = 0; i < 256; i++) scuri[i] = Math.min(50, Math.pow(1 - Math.pow(stringi((i - a) / (b - a), 0, 1), gamma), 1.25) * 63);
  // due retini con angoli diversi: per ogni livello di tono (64) e punto della trama (P × P), quanto inchiostro (0-15)
  const trama = (P, u) => Uint8Array.from({ length: 64 * P * P }, (_, i) => {
    const t = (i / (P * P) | 0) / 63, x = i % P, y = (i / P | 0) % P, soglia = .5 + (Math.cos((u * x + y) / P * TAU) + Math.cos((x - u * y) / P * TAU)) / 4;
    return 15.4 * (t * .32 + .68 * stringi((t - soglia) * 3.4 + .5, 0, 1));
  });
  const scura = trama(5, 1), calda = trama(9, 2), tinte = new Uint32Array(256);
  for (let i = 0; i < 256; i++) { const S = (i >> 4) / 15, Z = (i & 15) / 15, c = (carta, aranci, nero) => (carta - Z * aranci) * (1 - S) + nero * S | 0; tinte[i] = 255 << 24 | c(207, 150, 46) << 16 | c(235, 122, 44) << 8 | c(246, 34, 20); }
  for (let y = 0, i = 0; y < h; y++) for (let x = 0, ya = y % 5 * 5, yb = y % 9 * 9, xa = 0, xb = 0; x < w; x++, i++) {
    const c = p[i], s = scuri[luma(c)]; let o = ((c & 255) - (c >>> 16 & 255)) * .42 + s * .2 | 0; o = o < 0 ? 0 : o > 63 ? 63 : o;
    p[i] = tinte[scura[s * 25 + ya + xa] << 4 | calda[o * 81 + yb + xb]]; if (++xa === 5) xa = 0; if (++xb === 9) xb = 0;
  }
  q.putImageData(im, 0, 0); stampate.set(foto, { segno, t }); return t;
}
function francobollo(g, v, x, y, w, h) {
  const nx = Math.round(w / 15), ny = Math.round(h / 15), px = w / nx, py = h / ny, d = 4.7, b = new Path2D();
  b.moveTo(0, 0);                                                      // la dentellatura
  for (let i = 0; i < nx; i++) b.arc((i + .5) * px, 0, d, Math.PI, 0, true);
  b.lineTo(w, 0); for (let i = 0; i < ny; i++) b.arc(w, (i + .5) * py, d, -TAU / 4, TAU / 4, true);
  b.lineTo(w, h); for (let i = nx - 1; i >= 0; i--) b.arc((i + .5) * px, h, d, 0, Math.PI, true);
  b.lineTo(0, h); for (let i = ny - 1; i >= 0; i--) b.arc(0, (i + .5) * py, d, TAU / 4, -TAU / 4, true);
  b.closePath();
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(.02); g.translate(-w / 2 + 2.5, -h / 2 + 4); g.fillStyle = 'rgba(30,14,0,.34)'; g.fill(b); g.translate(-2.5, -4); g.fillStyle = '#f8efd8'; g.fill(b);
  const m = 15, targa = 62, cw = w - m * 2, ch = h - m * 2 - targa;
  g.fillStyle = '#14302a'; g.fillRect(m - 2, m - 2, cw + 4, h - m * 2 + 4); g.drawImage(dueInchiostri(v.foto, Math.round(cw), Math.round(ch), !!v.sera), m, m, cw, ch);
  scrivi(v, componi(g, 'È PERICOLOSO\nNON SORRIDERE', GRASSO, cw - 16, 28, 12, targa * 1.2), m, m + ch + targa / 2, cw, '#f8efd8', 'center', true);   // la targhetta che tutti ricordano sotto il finestrino
  g.restore();
}

// ───────────── timbro a data, a ponte: da una parte ha preso meno inchiostro
function timbro(g, v, C, x, y, r, colore) {
  const forza = a => .74 + .2 * Math.sin(a + 2.6) + .05 * Math.sin(a * 5), alto = r * .3;
  g.save(); g.translate(x, y); g.rotate(-.24); if (!C.sera) g.globalCompositeOperation = 'multiply'; g.strokeStyle = colore;
  for (const [q, w] of [[r, 5], [r * .66, 2.6]]) {
    const m = Math.asin(alto / q), p = (Math.PI - 2 * m) / 14; g.lineWidth = w;
    for (const da of [Math.PI + m, m]) for (let i = 0; i < 14; i++) { g.globalAlpha = forza(da + i * p); g.beginPath(); g.arc(0, 0, q, da + i * p, da + (i + 1) * p + .004); g.stroke(); }
  }
  g.globalAlpha = .86; g.lineWidth = 3.4; g.beginPath(); for (const s of [-alto, alto]) { g.moveTo(-r * 1.08, s); g.lineTo(r * 1.08, s); } g.stroke();
  const arco = (s, sotto) => {                                         // lettere in tondo, una per una
    const q = r * .83, lettere = [...s], [ps] = parole(g, lettere.map(l => l.trim() || '-').join(' '), GRASSO), giro = n => ps.reduce((t, l) => t + (l[1] + .1) * n, 0) / q;
    const n = Math.floor(Math.min(r * .23, r * .23 * 2.3 / giro(r * .23))); let a = -giro(n) / 2;
    lettere.forEach((l, i) => {
      const m = (ps[i][1] + .1) * n / q, c = a + m / 2; a += m; if (!l.trim()) return;
      g.save(); g.rotate(sotto ? -c : c); g.globalAlpha = forza(sotto ? Math.PI / 2 - c : c - Math.PI / 2);
      v.testo(l, { x: -n, y: (sotto ? q : -q) - n * .65, w: n * 2, h: n * 1.3 }, n, { font: 'Lora', peso: 700, corsivo: false, colore, allinea: 'center', minimo: 8, decoro: true }); g.restore();
    });
  };
  const da = String(v.da || '').trim().toUpperCase(); arco(da.length > 13 ? da : 'STAZIONE' + (da && ' DI ' + da)); arco('BUON VIAGGIO', true);
  scrivi(v, inRiga(g, [v.giorno, v.mese, v.anno].filter(Boolean).join(' ') || String(v.data || 'OGGI'), GRASSO, r * 1.98, Math.round(r * .42), 12), -r, 0, r * 2, colore, 'center', true);
  if (v.ora) scrivi(v, inRiga(g, String(v.ora), GRASSO, r * .8, Math.max(24, Math.round(r * .26)), 24), -r * .4, -r * .48, r * .8, colore, 'center', true);
  const k = caso(77); g.globalCompositeOperation = 'source-over'; g.globalAlpha = .75; g.fillStyle = C.carta; g.beginPath();   // i puntini dove l'inchiostro non ha preso
  for (let i = 0; i < 230; i++) {
    const a = k() * TAU, q = i % 3 ? r + (k() - .5) * 6 : r * Math.sqrt(k()), s = .6 + k() * k() * 2.8;
    g.rect(Math.cos(a) * q, Math.sin(a) * q, s, s * (.5 + k() * .8));
  }
  g.fill(); g.restore();
}

// Sul francobollo il timbro è più piccolo e porta solo la data, grande, su due righe; sotto, la foto si vela perché si legga.
function timbrino(g, v, C, x, y, r) {
  const colore = C.sera ? C.filo : C.timbro, k = caso(77);
  g.save(); g.translate(x, y); g.rotate(-.2); g.globalAlpha = .74; disco(g, 0, 0, r, C.sera ? '#14302a' : '#f8efd8');
  g.globalAlpha = .92; g.strokeStyle = colore; for (const [q, w] of [[r, 4.4], [r * .88, 1.8]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); }
  const sopra = inRiga(g, [v.giorno, v.mese].filter(Boolean).join(' ') || 'OGGI', GRASSO, r * 1.56, Math.round(r * .52), 24), sotto = v.anno ? inRiga(g, String(v.anno), GRASSO, r * 1.2, Math.round(r * .42), 24) : null;
  scrivi(v, sopra, -r, sotto ? -r * .2 : 0, r * 2, colore, 'center', true); if (sotto) scrivi(v, sotto, -r, r * .32, r * 2, colore, 'center', true);
  g.lineWidth = 2.4; g.beginPath(); for (const [q, w] of [[-.55, .5], [.64, .42]]) { g.moveTo(-r * w, r * q); g.lineTo(r * w, r * q); } g.stroke();
  g.globalAlpha = .7; g.fillStyle = C.sera ? '#14302a' : '#f8efd8'; g.beginPath();
  for (let i = 0; i < 90; i++) { const a = k() * TAU, q = r + (k() - .5) * 5, s = .6 + k() * k() * 2.4; g.rect(Math.cos(a) * q, Math.sin(a) * q, s, s); }
  g.fill(); g.restore();
}

// ───────────── i fori: quello tondo della pinza, quelli della perforazione (che sono le traversine) e le due tacche
function fori(g, sera, cx, cy, r, yS, tondo = true) {
  const buchi = (q = 0) => {
    for (let x = L + 20; x < R - 24; x += 26) g.rect(x + q * .7, yS - 4 + q, 13, 8);
    for (const x of [L, R]) { g.moveTo(x, yS - 11 + q); g.arc(x + q * .7, yS + q, 11, -TAU / 4, TAU / 4, x === R); g.closePath(); }
  };
  g.save(); g.beginPath(); if (tondo) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } buchi(); g.clip();
  if (tondo) piano(g, sera, [cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2], sera);   // di sera il marmo sotto il foro prende la luce del lume, e fa da luna
  piano(g, sera, [L, yS - 12, R, yS + 12]);
  g.fillStyle = sera ? 'rgba(24,16,6,.13)' : 'rgba(36,12,0,.15)';      // l'ombra dello spessore cade sul piano, più scura in alto a sinistra
  for (let q = 1.5; q < 13; q += 1.9) {
    g.beginPath(); g.rect(0, 0, W, H); g.moveTo(cx + r + q * .7, cy + q); g.arc(cx + q * .7, cy + q, r, 0, TAU);
    if (q < 7) buchi(q * .55); else g.rect(L, yS - 12, R - L, 24);
    g.fill('evenodd');
  }
  g.restore(); if (!tondo) return;
  for (const [c, w, a, b] of [[sera ? 'rgba(134,150,200,.9)' : 'rgba(255,249,228,.95)', 2.4, -.25, TAU * .32], [sera ? 'rgba(4,8,20,.9)' : 'rgba(96,66,24,.75)', 1.6, TAU * .42, TAU * .92]]) {   // il taglio in luce e quello in ombra
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r + .6, a, b); g.stroke();
  }
}

// ───────────── misure: tutti i testi al corpo q (1 = normale) e l'altezza che resta per il treno
const X = 84, D = 996, XN = 128, CIMA = 202, FONDO = 1270;             // margini dei testi, colonna delle fermate, inizio e fine del contenuto
function misura(g, v, s, foto, q) {
  const col = foto ? q < .9 ? 266 : 306 : 284, WN = D - col - 26 - XN, sera = !!v.sera, detto = s('frase') || 'Buon viaggio!';
  const di = (t, o, max, min, alto, w = WN) => {                       // meglio una riga sola un po' più piccola che due
    const basso = min - (q < .8 ? 4 : 0), n = Math.max(basso, Math.round(max * q)), una = inRiga(g, t, o, w, n, Math.max(basso, Math.round(n * .84)));
    return una.largo <= w ? una : componi(g, t, o, w, n, basso, alto);
  };
  const m = { col, WN, sal: inRiga(g, s('saluto') || 'Buongiorno', MANO, 896, Math.round(200 * q), 60) };
  m.hSal = Math.max(140, m.sal.n);
  const posto = { w: D - X, h: 330 * Math.min(1, q), max: Math.round(62 * q), min: 34 }, frase = spezza(g, detto, posto);
  m.fr = componi(g, frase, MEZZO, D - X, posto.max, 30, posto.h, true);
  m.au = s('autore') ? componi(g, '— ' + s('autore'), CORSIVO, D - X, Math.round(36 * q), 30, 84) : null; if (m.au) m.fr.sotto = m.au.h - 4;
  m.hFr = m.fr.h + (m.fr.sotto || 0);
  m.da = di(s('da') || 'CASA', GRASSO, 43, 30, 1e5, 310);
  const solito = /^buon(giorno|asera|anotte)/i.test(s('saluto')); m.feriale = solito && v.feriale !== false;
  const resta = WN - inRiga(g, 'Da', CORSIVO, 90, m.da.n, 20).largo - m.da.largo - (m.feriale ? 76 : 32);   // accanto alla partenza: martelletti e ora
  if (s('ora')) for (const t of [solito ? 'treno delle ' : 'speciale delle ', 'ore ']) { m.ora = inRiga(g, t + s('ora'), CORSIVO, Math.min(290, resta), Math.round(34 * q), 26); if (m.ora.largo <= resta) break; }
  // etichetta e valore sulla stessa riga se ci stanno (stringendo un poco), se no uno sopra l'altro
  const fermate = m.fermate = [{ h: m.da.h }];
  const poco = q < .9 ? 2 : 0, voce = (te, tc, o, mc, td) => {
    const e = di(te, CORSIVO, 30, 30 - poco), d = td ? di(td, NORMALE, 32, 30 - poco, 84) : null, posto = WN - 12 - e.largo; let c = di(tc, o, mc, o === GRASSO ? 30 : 30 - poco, 98);
    const insieme = c.righe === 1 && c.n * Math.min(1, posto / c.largo) >= 30 - poco;
    if (insieme && c.largo > posto) c = inRiga(g, tc, o, posto, c.n, 20);
    fermate.push({ e, c, d, insieme, h: (insieme ? 0 : e.h - 2) + c.h + (d ? d.h - 4 : 0) });
  };
  // un testo che manca lascia il posto a una voce di servizio, finché c'è spazio
  const tempo = s('tempo'), riempi = (te, tc) => { if (q >= 1) voce(te, tc, MEZZO, 34); };
  if (tempo) voce(/^domani:/i.test(tempo) ? 'Domani in linea' : 'Tempo in linea', tempo.replace(/^(oggi|domani):\s*/i, ''), MEZZO, 33); else riempi('Posto', sera ? 'in cuccetta, vicino ai sogni' : 'al finestrino, lato sole');
  if (s('santo')) { const c = di(s('santo'), GRASSO, 36, 30, 98); fermate.push({ c, h: c.h }); } else riempi('Prezzo', 'un sorriso, anche piccolo');
  if (s('nato') || s('natoRiga')) voce('Compleanno a bordo', s('nato') || s('natoRiga'), GRASSO, 36, s('nato') && s('natoRiga')); else riempi('Bagaglio', 'solo buoni pensieri');
  const c = di(s('a') || 'UN BEL SORRISO', GRASSO, 43, 32, 112, WN - 40); fermate.push({ arrivo: true, c, h: c.h });
  m.hFermate = fermate.reduce((t, f) => t + f.h, 0); m.hTallone = Math.max(foto ? 364 : 322, m.hFermate + fermate.length * 9 * q);
  m.avanzo = FONDO - CIMA - m.hSal - m.hFr - m.hTallone - 56;
  return m;
}

// ───────────── la cartolina
function disegna(g, v) {
  metro = new Map();
  const sera = !!v.sera, C = v.contrasto ? (sera ? NOTTE_FORTE : GIORNO_FORTE) : sera ? NOTTE : GIORNO, foto = lato(v.foto, 'Width') && lato(v.foto, 'Height') ? v.foto : null, s = k => String(v[k] ?? '').trim();
  // se c'è posto i testi si allargano, se non ci stanno si stringono; quello che avanza va al treno
  let m = misura(g, v, s, foto, 1); const comodo = foto ? 215 : 250;
  if (m.avanzo > comodo + 40) { for (const q of [1.12, 1.06]) { const t = misura(g, v, s, foto, q); if (t.avanzo >= comodo) { m = t; break; } } } else for (const q of [.95, .9, .85, .8, .75, .7]) { if (m.avanzo >= (q < .9 ? 150 : 172)) break; m = misura(g, v, s, foto, q); }
  const { col, WN, sal, hSal, fr, au, hFr, fermate } = m, hTreno = stringi(m.avanzo, 150, foto ? 236 : 330); let resto = Math.max(0, m.avanzo - hTreno), hTallone = m.hTallone;
  if (foto) { const q = Math.min(60, resto * .4); hTallone += q; resto -= q; }
  const aria = resto / 4, mSal = CIMA + aria * .8 + hSal / 2, yFr = mSal + hSal / 2 + 10 + aria * 1.2, yS = yFr + hFr + 22 + aria + hTreno, yT = yS + 24 + aria * .5, basso = yT + hTallone;

  piano(g, sera); cartoncino(g, C, sera, yS);
  const quando = 'da conservare fino a ' + (sera ? 'domattina' : 'sera'), avviso = inRiga(g, [quando[0].toUpperCase() + quando.slice(1) + ' · cedibile a chi si vuol bene', 'Prezzo: un sorriso, anche piccolo · ' + quando, 'Bagaglio: solo buoni pensieri · ' + quando][(parseInt(s('serie')) || 0) % 3], CORSIVO, 800, 26, 18);
  scrivi(v, avviso, 0, B - 25, W, C.filo, 'center', true); cornice(g, C, 20, 3.6, 24, avviso.largo + 34); cornice(g, C, 28, 1.2, 20, avviso.largo + 34);

  // testata: compagnia, stemma e orologio; sotto, classe, validità e numero
  const yM = 106;
  g.fillStyle = C.fascia; g.beginPath(); g.roundRect(120, yM - 41, 840, 82, 8); g.fill(); g.save(); g.clip(); g.globalAlpha = .8; nastro(g, C.onde, 100, 980, yM, 48, 3, 14); g.restore();
  g.strokeStyle = C.luce; g.lineWidth = 1.4; g.beginPath(); g.roundRect(127, yM - 34, 826, 68, 4); g.stroke();
  scrivi(v, inRiga(g, 'FERROVIA DEL BUON UMORE', GRASSO, 690, 41, 20), 0, yM - 15, W, C.bianco, 'center', true); scrivi(v, inRiga(g, 'Biglietto di andata e sorriso', CORSIVO, 600, 28, 18), 0, yM + 15, W, C.bianco, 'center', true);
  stemma(g, C, 122, yM, 56); orologio(g, C, 958, yM, 56, s('ora'));
  let a = X, b = D;
  if (s('classe')) { const c = inRiga(g, 'Classe ' + s('classe'), CORSIVO, 150, 33, 20); scrivi(v, c, X, 189, 150, C.etichetta, 'left', true); a += c.largo + 20; }
  if (s('serie')) { const c = inRiga(g, 'N. ' + s('serie'), GRASSO, 170, 34, 20); scrivi(v, c, D - 170, 189, 170, C.etichetta, 'right', true); b -= c.largo + 20; }
  if (s('data')) {
    const w = Math.min(W / 2 - a, b - W / 2) * 2; let n = 34, e, d;
    do { e = inRiga(g, 'Valido il', CORSIVO, 300, n, 20); d = inRiga(g, s('data'), GRASSO, 700, n, 20); } while (e.largo + d.largo + 12 > w && --n > 20);
    const x = (W - e.largo - d.largo - 12) / 2; scrivi(v, e, x, 189, e.largo + 4, C.etichetta, 'left', true); scrivi(v, d, x + e.largo + 12, 189, d.largo + 4, C.filo, 'left', true);
  }

  // saluto (due passate, come una stampa a due colori) e frase
  nastro(g, C.retino, L + 28, R - 28, mSal, hSal * .36, 2, 22);
  scrivi(v, sal, 5, mSal + 5, W, C.ombraSaluto, 'center', true); scrivi(v, sal, 0, mSal, W, C.saluto, 'center', true); scrivi(v, fr, X, yFr, D - X, C.filo, 'center'); if (au) scrivi(v, au, X, yFr + fr.h - 4, D - X, C.etichetta, 'center');

  // il treno: cielo rigato, campagna, raggi del sole (o aloni di luna) attorno al foro, convoglio, rotaia
  const xF = 940, yF = yS - hTreno + 74, ferro = yS - 13, ampia = Math.min(.5, (hTreno - 20) / 470), k = ampia > .462 ? Math.max(ampia, .493) : Math.min(ampia, .44), coda = 884 - 1622 * k;   // la carrozza o si vede bene o resta fuori
  g.save(); g.beginPath(); g.rect(L + 29, yS - hTreno - 30, R - L - 58, hTreno + 40); g.clip();
  g.strokeStyle = C.tinta; g.lineWidth = 1.3; g.beginPath();
  for (let y = yS - 34, i = 0; y > yS - hTreno; y -= 6 + i++ * .35) { const q = Math.sqrt(Math.max(0, 92 * 92 - (y - yF) ** 2)); g.moveTo(60 + i * 2.8, y); g.lineTo(xF - q, y); g.moveTo(xF + q, y); g.lineTo(Math.max(xF + q, 1020), y); }
  g.stroke(); paesaggio(g, C, xF, yF, ferro, hTreno);
  g.strokeStyle = sera ? C.filo : C.rosso; g.lineCap = 'round'; g.lineWidth = sera ? 1.4 : 3; g.beginPath();
  if (sera) for (const q of [50, 60, 72]) { g.moveTo(xF + q, yF); g.arc(xF, yF, q, 0, TAU); }
  else for (let i = 0; i < 32; i++) { const a = i * TAU / 32, q = i % 2 ? 60 : 72; g.moveTo(xF + 2 + Math.cos(a) * 50, yF + 1 + Math.sin(a) * 50); g.lineTo(xF + 2 + Math.cos(a) * q, yF + 1 + Math.sin(a) * q); }
  g.stroke(); treno(g, v, C, coda, ferro, k, (60 - coda) / k, hTreno); g.restore();
  g.fillStyle = C.filo; g.fillRect(L, yS - 14, R - L, 3.4); g.fillRect(L, yS - 7.6, R - L, 1.8); g.globalAlpha = .4; g.fillRect(L, yS - 11, R - L, 3.6); g.globalAlpha = 1;

  // tallone: le fermate del viaggio, lungo la linea
  const passo = (hTallone - m.hFermate) / fermate.length, nodi = []; let y = yT;
  for (const f of fermate) {
    y += passo / 2;
    if (!f.c) {                                                        // Da … treno delle …
      const e = inRiga(g, 'Da', CORSIVO, 90, m.da.n, 20), my = y + m.da.h / 2; nodi.push(my);
      scrivi(v, e, XN, my, 90, C.etichetta, 'left', true); scrivi(v, m.da, XN + e.largo + 14, my, m.da.largo + 4, C.filo, 'left', true);
      if (m.ora) {
        const da = XN + e.largo + m.da.largo + 32, fine = XN + WN - m.ora.largo - 14 - (m.feriale ? 48 : 0); scrivi(v, m.ora, XN, my + 3, WN, C.filo, 'right', true);
        if (fine - da > 24) { g.fillStyle = C.filo; g.beginPath(); for (let x = fine; x > da; x -= 12) { g.moveTo(x + 2, my + 12); g.arc(x, my + 12, 2, 0, TAU); } g.fill(); }
        if (m.feriale && fine > da - 20) martelletti(g, fine + 31, my + 2, 13, C.etichetta);
      }
    } else {
      const e = f.arrivo ? inRiga(g, 'A', CORSIVO, 60, f.c.n, 20) : f.e, dx = f.arrivo ? e.largo + 14 : f.insieme ? e.largo + 12 : 0; let z = y;
      if (f.arrivo) scrivi(v, e, XN, y, 60, C.etichetta); else if (f.insieme) scrivi(v, e, XN, y + f.c.h / 2 + 1, WN, C.etichetta, 'left', true); else if (e) { scrivi(v, e, XN, y, WN, C.etichetta); z += e.h - 2; }
      scrivi(v, f.c, XN + dx, z, WN - dx, C.filo); if (f.d) scrivi(v, f.d, XN, z + f.c.h - 4, WN, C.filo);
      nodi.push(y + (e && !dx ? e : f.c).n * .65);
    }
    y += f.h + passo / 2;
  }
  g.strokeStyle = C.filo; g.lineWidth = 9; g.lineCap = 'butt'; g.beginPath(); g.moveTo(94, nodi[0]); g.lineTo(94, nodi[nodi.length - 1]); g.stroke(); g.strokeStyle = C.carta; g.lineWidth = 4.6; g.setLineDash([11, 11]); g.stroke(); g.setLineDash([]);
  nodi.forEach((z, i) => { const capo = !i || i === nodi.length - 1; disco(g, 94, z, capo ? 15 : 11.5, C.filo); disco(g, 94, z, capo ? 11 : 7.5, capo ? C.rosso : C.chiara); });

  // colonna di destra: francobollo, timbro, firma del capotreno
  let hFirma = 8;
  if (s('firma')) {
    const chi = inRiga(g, 'Il capotreno', CORSIVO, col, foto ? 26 : 28, 18); let firma = componi(g, s('firma'), MANO, col - 8, foto ? 74 : 92, 27, foto ? 100 : 124); const vicini = foto && firma.righe === 1 && chi.largo + firma.largo + 10 <= col;
    if (foto && !vicini) firma = componi(g, s('firma'), MANO, col - 8, 54, 27, 90);
    const mezzo = basso - 46 - (firma.righe - 1) * firma.n * .5, cima = mezzo - firma.righe * firma.n * .62;
    if (vicini) scrivi(v, chi, D - col + 2, basso - 66, col, C.etichetta, 'left', true); else scrivi(v, chi, D - col, cima - (firma.righe > 1 ? 12 : 2), col, C.etichetta, 'right', true);
    scrivi(v, firma, D - col, mezzo, col, C.penna, 'right', true); hFirma = vicini ? 92 : basso - cima + 22;
  }
  if (foto) { francobollo(g, v, D - col + 2, yT - 2, col, hTallone - hFirma); timbrino(g, v, C, D - 68, yT + 70, 76); }
  else { const r = Math.min(118, (hTallone - (hFirma > 8 ? hFirma + 14 : 0)) / 2 + 2); timbro(g, v, C, D - col / 2 - (hFirma > 8 ? 12 : 0), hFirma > 8 ? yT + r : yT + hTallone / 2, r, C.timbro); }

  usura(g, C, sera, [[L + 20, T + 20, R - L - 40, yFr - T - 20], [L + 28, yS - hTreno - 6, R - L - 56, hTreno]]); fori(g, sera, xF + 1, yF + 2, 36, yS, v.foro !== false);
  return { foro: { x: xF + 1, y: yF + 2, r: 36, forma: 'tondo' }, fumaiolo: { x: coda + 1442 * k, y: ferro - 428 * k, k: k / .5 }, fumo: C.fumo, filo: C.filo };
}
export function drawBiglietto(g, v) {
  g.save();
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.shadowColor = 'transparent'; g.setLineDash([]); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  try { return disegna(g, v); } finally { g.restore(); }
}
