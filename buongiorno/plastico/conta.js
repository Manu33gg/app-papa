// Il conto dei giorni del «plastico di papà»: un pezzo per ogni giorno di calendario (ora di Roma) in cui si apre il Buongiorno.
// Non è un modulo: index.html lo legge prima di disegnare la pagina, così la riga del plastico nasce già giusta e niente salta.
// Tutto lo stato è l'elenco dei giorni in cui è arrivato un pezzo: quanti giorni, tanti pezzi. Un giorno non può starci due volte e nessuno esce mai.
(function (tutto) {
  'use strict';
  const CHIAVE = 'papa-plastico-v1', PEZZI = 120, MONDI = 3, TOTALE = PEZZI * MONDI;
  const NASCITA = '2026-12-31';                       // prima di questo giorno il plastico non c'era: un telefono che lo dice ha l'orologio indietro
  const GIORNO = 864e5, ISO = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  const numero = iso => Math.round(Date.parse(iso + 'T12:00:00Z') / GIORNO), piu = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * GIORNO).toISOString().slice(0, 10);
  const valido = d => typeof d === 'string' && ISO.test(d) && piu(d, 0) === d, ordinati = l => [...new Set(l.filter(valido))].sort().slice(0, TOTALE);

  /** Che giorno è a Roma, qualunque fuso abbia il telefono. */
  function oggi(quando = new Date()) {
    try { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(quando); }
    catch { return new Date(quando.getTime() - quando.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  }

  /**
   * I giorni dopo aver aperto l'app oggi. Se oggi c'è già non cambia niente; se è un giorno nuovo si aggiunge: è il pezzo di oggi.
   * L'orologio sbagliato: se nell'elenco ci sono giorni ancora da venire, il telefono era avanti (e quei pezzi li aveva già dati). Non si toglie niente,
   * ma quei giorni si riportano a oggi e ai giorni prima, finché ce ne stanno dopo l'ultimo giorno buono: oggi non arriva un pezzo in più, domani si riparte.
   */
  function avanza(giorni, adesso) {
    if (!valido(adesso) || adesso < NASCITA || giorni.includes(adesso)) return giorni;
    const prima = giorni.filter(d => d < adesso), dopo = giorni.filter(d => d > adesso);
    if (!dopo.length) return giorni.length < TOTALE ? [...giorni, adesso] : giorni;
    const liberi = numero(adesso) - numero(prima.at(-1) || piu(NASCITA, -1)), quanti = Math.min(liberi, dopo.length);
    return [...prima, ...Array.from({ length: quanti }, (_, i) => piu(adesso, i + 1 - quanti)), ...dopo.slice(quanti)];
  }

  /** Quello che c'è scritto nel telefono, ripulito. Se il testo è rovinato si salvano almeno i giorni che si leggono ancora. */
  function interpreta(testo) {
    let x = null; try { x = JSON.parse(testo); } catch { x = { giorni: String(testo).match(/20\d\d-\d\d-\d\d/g) || [], visto: NaN }; }
    const giorni = ordinati(Array.isArray(x?.giorni) ? x.giorni : []), visto = Number(x?.visto);
    return { giorni, visto: Number.isInteger(visto) ? Math.max(0, Math.min(giorni.length, visto)) : Math.max(0, giorni.length - 1) };
  }

  let scorta = null;                                  // se il telefono non lascia scrivere, il conto vale finché la pagina è aperta
  const deposito = () => { try { return tutto.localStorage || null; } catch { return null; } };
  function leggi(memoria = deposito()) {
    let testo = null; try { testo = memoria ? memoria.getItem(CHIAVE) : null; } catch { /* memoria vietata */ }
    const scritto = testo ? interpreta(testo) : { giorni: [], visto: 0 };
    return scorta && scorta.giorni.length >= scritto.giorni.length ? { giorni: scorta.giorni, visto: Math.max(scorta.visto, scritto.visto) } : scritto;
  }
  function scrivi(stato, memoria = deposito()) {
    try { if (!memoria) throw Error('memoria vietata'); memoria.setItem(CHIAVE, JSON.stringify({ v: 1, giorni: stato.giorni, visto: stato.visto })); scorta = null; return true; }
    catch { scorta = { giorni: stato.giorni, visto: stato.visto }; return false; }
  }

  /** In quale plastico siamo e a che pezzo: il pezzo 121 è il primo del secondo. mondo: 0, 1, 2; pezzo: da 1 a 120 (0 se non è arrivato ancora niente). */
  const doveSiamo = n => (n > 0 ? { mondo: Math.min(MONDI - 1, Math.floor((n - 1) / PEZZI)), pezzo: (n - 1) % PEZZI + 1 } : { mondo: 0, pezzo: 0 });

  /**
   * Quello che si può far vedere con i mondi già pubblicati. I giorni si contano comunque: se papà è arrivato oltre l'ultimo mondo che c'è, si resta al
   * plastico finito e «attesa» dice quanti pezzi stanno già aspettando il prossimo. Quando il mondo nuovo arriva, li trova tutti.
   */
  function siVede(stato, pubblicati = MONDI) {
    const n = Math.min(stato.n, pubblicati * PEZZI);
    return { ...stato, n, visto: Math.min(stato.visto, n), attesa: stato.n - n, ...(n < stato.n || stato.mondo >= pubblicati ? doveSiamo(n) : {}) };
  }

  /** Da chiamare quando si apre l'app: segna il giorno di oggi e dice a che punto siamo. */
  function apri({ quando = new Date(), memoria = deposito() } = {}) {
    const prima = leggi(memoria), giorni = avanza(prima.giorni, oggi(quando)), cambia = giorni !== prima.giorni, stato = { giorni, visto: Math.min(prima.visto, giorni.length) };
    const salvato = cambia ? scrivi(stato, memoria) : !!memoria;
    return { ...stato, n: giorni.length, nuovo: giorni.length > prima.giorni.length, salvato, ...doveSiamo(giorni.length) };
  }
  /** Papà ha visto arrivare i pezzi fino al numero n. */
  function visto(n, memoria = deposito()) { const s = leggi(memoria), v = Math.max(s.visto, Math.min(s.giorni.length, n)); return v === s.visto || scrivi({ giorni: s.giorni, visto: v }, memoria); }
  /** Quando è arrivato il pezzo numero n (di tutti, da 1): mai un giorno che deve ancora venire. */
  const arrivato = (giorni, n, adesso = oggi()) => { const d = giorni[n - 1]; return d ? (d > adesso ? adesso : d) : ''; };

  /** La copia di sicurezza: si mettono insieme i giorni di qui e quelli del file. Un giorno vale un pezzo solo, quindi non si guadagna e non si perde niente. */
  function unisci(qui, altri) {
    const a = ordinati(qui?.giorni || []), giorni = ordinati([...a, ...(altri?.giorni || [])]), daVedere = Math.max(0, a.length - (qui?.visto ?? a.length));
    return { giorni, visto: Math.max(0, giorni.length - daVedere) };
  }
  /** Quello che va nel file della copia, oppure null se il plastico non è ancora cominciato. */
  function daCopiare(stato = leggi()) { const g = ordinati(stato?.giorni || []); return g.length ? { giorni: g } : null; }
  /** Rilegge il plastico da un file: solo giorni veri e non più in là di oggi. */
  function dalFile(x, adesso = oggi()) { const g = ordinati(Array.isArray(x?.giorni) ? x.giorni.slice(0, TOTALE * 2) : []).filter(d => d >= NASCITA && d <= adesso); return g.length ? { giorni: g } : null; }

  const ORDINE = ['', 'secondo ', 'terzo '], pezzi = n => (n === 1 ? 'un pezzo' : n + ' pezzi');
  /** La riga sotto la cartolina. nomi: gli elenchi di nomi.js. novita: c'è qualcosa che non ha ancora visto? */
  function invito(stato, nomi) {
    const { n, visto: v, mondo, pezzo, salvato = true, attesa: prossimo } = siVede(stato, nomi?.length || MONDI);
    const attesa = n - v, nome = nomi?.[mondo]?.nomi?.[pezzo - 1] || '', suo = 'il tuo ' + ORDINE[mondo] + 'plastico';
    if (!n || (n < 2 && !salvato)) return { testo: 'Il plastico di papà', novita: false };      // la memoria è vietata: ogni giorno sarebbe il primo
    if (attesa === 1 && nome) {
      if (pezzo === 1 && mondo) return { testo: 'Comincia un plastico tutto nuovo: ' + nome, novita: true };
      return { testo: (pezzo === PEZZI ? 'È arrivato l’ultimo pezzo per ' : 'È arrivato un pezzo per ') + suo + ': ' + nome, novita: true };
    }
    if (attesa > 0) return { testo: (attesa === 1 ? 'È arrivato un pezzo' : 'Sono arrivati ' + attesa + ' pezzi') + ' per ' + suo, novita: true };
    if (prossimo) return { testo: 'Il prossimo plastico sta arrivando', novita: false };
    return { testo: 'Il tuo ' + ORDINE[mondo] + 'plastico' + (pezzo === PEZZI ? ' è finito: ' : ': ') + pezzi(pezzo), novita: false };
  }

  /**
   * L'anteprima: plastico.html?prova=120&ora=21&stagione=inverno&tempo=neve&neve=0.45&mondo=1 fa vedere qualunque stato senza salvare niente. Senza «mondo» i pezzi
   * si contano dall'inizio (121 è il primo del secondo mondo). Con «visto» l'ultimo pezzo c'è già. null se nell'indirizzo non c'è «prova».
   */
  function prova(q) {
    if (!q.has('prova')) return null;
    const cifra = (k, a, b) => { const t = q.get(k), v = Number(String(t).replace(',', '.')); return t === null || t.trim() === '' || !Number.isFinite(v) ? null : Math.max(a, Math.min(b, v)); }, uno = (k, lista) => (lista.includes(q.get(k)) ? q.get(k) : null);
    const scelto = Math.floor(cifra('mondo', 1, MONDI) ?? 0), quanti = Math.floor(cifra('prova', 0, TOTALE) ?? PEZZI), n = scelto ? (scelto - 1) * PEZZI + Math.min(PEZZI, quanti) : quanti, adesso = oggi();
    return {
      stato: { giorni: Array.from({ length: n }, (_, i) => piu(adesso, i + 1 - n)), n, visto: q.has('visto') ? n : Math.max(0, n - 1), ...(scelto && !quanti ? { mondo: scelto - 1, pezzo: 0 } : doveSiamo(n)) },
      ora: cifra('ora', 0, 24), stagione: uno('stagione', ['inverno', 'primavera', 'estate', 'autunno']), tempo: uno('tempo', ['sereno', 'pioggia', 'neve', 'nebbia']), neve: cifra('neve', 0, 1),
    };
  }

  tutto.ContaPlastico = { CHIAVE, PEZZI, MONDI, TOTALE, NASCITA, oggi, avanza, interpreta, leggi, scrivi, apri, visto, arrivato, doveSiamo, siVede, unisci, daCopiare, dalFile, invito, prova, piu };
})(globalThis);
