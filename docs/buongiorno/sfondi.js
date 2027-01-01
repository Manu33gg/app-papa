// Scelta della foto di sfondo: foto del giorno (se la squadra AI l'ha fatta), poi la libreria.
// Librerie: «treni» (foto di treni italiani, scelte secondo meteo e stagione), «classico» (le 32 foto di Grok)
// e «vignette» (nello stile della cartolina di ChatGPT, senza treni): paesaggi di Roma scelti come i treni, più scene d'interno
// legate al mestiere del personaggio di «Oggi nasceva» (campo «tema»: arte, musica, lettere, scienza, spettacolo).
// Con il tema «un po' di tutto» (quello di partenza) paesaggi, treni e scene vanno a turno: papà non vuole sempre i treni.
// Tutto è deterministico: stesso giorno, stesso meteo e stessa carta danno la stessa foto.
// Le foto uscite da poco passano in fondo al loro gruppo, così la stessa non torna due volte di fila.
import { giorniSpeciali } from './locale.js';
import { festaDelGiorno } from './fregi.js';

const VICINI = {
  sereno: ['velato'], velato: ['sereno', 'nuvoloso'], nuvoloso: ['velato'], pioggia: ['temporale', 'nuvoloso'],
  temporale: ['pioggia', 'nuvoloso'], nebbia: ['velato', 'nuvoloso'], neve: ['nuvoloso', 'nebbia'],
};

/** Categoria del meteo dal codice WMO di Open-Meteo. */
export function categoriaMeteo(codice) {
  const n = Number(codice);
  if (!Number.isFinite(n)) return null;
  if (n === 0) return 'sereno';
  if (n <= 2) return 'velato';
  if (n === 3) return 'nuvoloso';
  if (n <= 48) return 'nebbia';
  if ((n >= 71 && n <= 77) || n === 85 || n === 86) return 'neve';
  if (n >= 95) return 'temporale';
  return 'pioggia';
}

const giorni1970 = iso => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5);

/** Stagioni ammesse: quella astronomica e quella del calendario (a dicembre va bene anche la neve). */
export function stagioni(iso) {
  const m = +iso.slice(5, 7), md = iso.slice(5);
  const astro = md >= '12-21' || md < '03-20' ? 'inverno' : md < '06-21' ? 'primavera' : md < '09-22' ? 'estate' : 'autunno';
  const cal = [12, 1, 2].includes(m) ? 'inverno' : m <= 5 ? 'primavera' : m <= 8 ? 'estate' : 'autunno';
  return [...new Set([astro, cal])];
}

// Le foto delle feste (campo «speciale» nell'elenco): in quei giorni aprono la cartolina, qualunque sia il turno. I giorni sono le chiavi di
// giorniSpeciali. Quella di Natale, dall'8 dicembre alla Befana, può uscire anche come una foto qualsiasi (non dal 21 al 23, così alla vigilia
// è fresca); le altre fuori dalla loro festa non escono.
const FOTO_FESTE = {
  natale: ['12-24', '12-25', '12-26'], sansilvestro: ['12-31'], capodanno: ['01-01'], befana: ['01-06'], valentino: ['02-14'], carnevale: ['carnevale'],
  donna: ['03-08'], papa: ['03-19'], pasqua: ['pasqua'], pasquetta: ['pasquetta'], mamma: ['mamma'], ferragosto: ['08-15'], defunti: ['11-02'],
};
/** Una foto di festa quel giorno: 2 = apre la cartolina, 1 = può uscire come le altre, 0 = non esce. */
export function fotoDiFesta(speciale, iso) {
  if ((FOTO_FESTE[speciale] || []).some(k => giorniSpeciali(iso).includes(k))) return 2;
  const md = iso.slice(5);
  return speciale === 'natale' && ((md >= '12-08' && md <= '12-20') || md >= '12-27' || md <= '01-06') ? 1 : 0;
}

// Il giro del tema «un po' di tutto»: un giorno una scena del personaggio, un giorno un paesaggio, un giorno un treno (di sera si sfasa di uno).
const GIRO = ['treni', 'scene', 'paesaggi'];
// Due giorni in cui un treno allegro stonerebbe: il Giorno della Memoria e il 2 agosto (la stazione di Bologna). Al suo posto un paesaggio.
const SENZA_TRENI = ['01-27', '08-02'];
/** Vero nei due giorni senza treni: allora non si propone nemmeno il modello «Biglietto del treno». */
export const senzaTreni = iso => SENZA_TRENI.includes(iso.slice(5));
/** Che cosa tocca alla cartolina di quel giorno: 'treni', 'scene' oppure 'paesaggi'. La sera di San Silvestro niente interni: nel cielo ci sono i fuochi.
    Nei giorni di festa niente scene di mestieri: sotto il saluto c'è il disegno dorato (fregi.js), e un microfono o un telescopio proprio lì dietro stona. */
export function giroDelGiorno(iso, momento = 'mattina') {
  const tocca = GIRO[(((giorni1970(iso) + (momento === 'sera' ? 1 : 0)) % 3) + 3) % 3], md = iso.slice(5);
  const no = SENZA_TRENI.includes(md) ? 'treni' : festaDelGiorno(iso) ? 'scene' : '';
  return tocca === no ? 'paesaggi' : tocca;
}

const TEMI_NATO = [
  ['arte', /scultor|scultric|architett|pittor|pittric|incisor|orafo|mosaicist|ceramist|miniator|designer|stilist|fotograf|fumettist|progettist|artista(?! marzial)/],
  ['musica', /compositor|compositric|musicist|direttore d.orchestra|pianist|violinist|violoncellist|organist|liutaio|tenore|soprano|baritono|cantant|cantautor|cantautric|chitarrist|polistrumentist|batterist|bassist|sassofonist|trombettist|fisarmonicist|rapper|parolier|produttore discografic|disc jockey/],
  ['lettere', /scrittor|scrittric|poet|drammaturg|commediograf|romanzier|novellier|favolist|librettist|letterat|umanista|filosof|giornalist|\bstoric[oa]\b|linguist|pedagog|educator|educatric|saggist/],
  ['scienza', /fisic|matematic|astronom|astrofisic|scienziat|inventor|ingegner|medic|chimic|biolog|naturalist|neurolog|botanic|geolog|esplorator|esploratric|navigator|astronaut|cosmonaut|aviator|aviatric|paleontolog|archeolog|antropolog|divulgator|psicolog|psicoanalist|psichiatr/],
  ['spettacolo', /attor|attric|regista|comic|sceneggiator|ballerin|coreograf|(uomo|donna) di spettacolo|conduttor|conduttric|presentator|presentatric|cabarettist|illusionist|animator|costumist|doppiator|doppiatric|produttore cinematografic/],
  // dall'8 dicembre 2026 «Oggi nasceva» porta anche campioni, grandi della storia e religiosi: hanno le loro scene (lotto 3 delle vignette)
  ['sport', /calciator|calciatric|ciclist|pilota|tennist|pugile|cestist|sciator|sciatric|nuotator|nuotatric|atleta|allenator|motociclist|alpinist|schermidor|ginnast|velocist|maratonet|pallavolist|rugbist|marzial|lottator|scacchist/],
  ['storia', /imperator|imperatric|sovran|regina|condottier|general|statista|presidente|patriota|politic|magistrat|giurist|nobil|principe|principessa|duca |duchessa|banchier|signore di|cancellier|padre dell|militar|ammiragli|attivist|rivoluzionari|partigian|diplomatic|economist/],
  ['fede', /\bpapa\b|religios|presbiter|frate|mistic|monac|cardinal|teolog|sacerdot|mission|suora|gesuita|pastore|francescan|domenican|benedettin|predicator|vescov|eremita/],
];
// Temi in cui una scena generica non va bene: o c'è quella del mestiere esatto, o la cartolina prende un paesaggio o un treno.
const SOLO_SCENA_ESATTA = new Set(['sport']);
// Dentro il tema, la scena più vicina al mestiere: lo scultore trova la bottega col marmo, il pianista il pianoforte, l'astronomo il cannocchiale.
const AFFINI = [
  [/scultor|scultric/, /scultore|bottega/], [/architett/, /architetto|disegni/], [/pittor|pittric|incisor|miniator/, /pittore|arte-studio|colori|galleria/], [/stilist|designer/, /atelier/],
  [/fotograf/, /fotocamera|galleria|arte-studio/], [/fumettist|progettist/, /disegni|architetto|colori/], [/artista(?! marzial)/, /pittore|arte-studio|galleria|colori/],
  [/pianist|compositor|compositric/, /pianoforte/], [/violinist|liutaio/, /violino/], [/tenore|soprano|baritono|direttore d.orchestra|musicist/, /teatro/],
  // chi canta le canzoni ha il microfono, i dischi, la chitarra e la radio (foto del lotto 3)
  [/cantant|cantautor|cantautric|chitarrist/, /microfono|giradischi|chitarra|radio|fisarmonica/],
  [/polistrumentist|batterist|bassist|sassofonist|trombettist|rapper|parolier|produttore discografic|disc jockey/, /giradischi|microfono|chitarra|radio/], [/fisarmonicist/, /fisarmonica/],
  [/poet|scrittor|scrittric|romanzier|novellier|favolist|drammaturg|commediograf/, /scrittoio|libri|lampada|macchina|caffe/], [/filosof|letterat|umanista|giornalist|\bstoric[oa]\b|linguist|pedagog|educator|educatric|saggist/, /biblioteca|libri/],
  [/astronom|astrofisic|navigator|esplorator|esploratric|fisic|matematic/, /cannocchiale|stelle|scienza-studio/], [/chimic|medic|biolog|naturalist|botanic|neurolog/, /laboratorio/],
  [/astronaut|cosmonaut|aviator|aviatric/, /stelle|cannocchiale/], [/paleontolog|archeolog|antropolog|divulgator|psicolog|psicoanalist|psichiatr|scienziat|geolog/, /scienza-studio|laboratorio/],
  [/inventor|ingegner/, /officina|scienza-studio/], [/regista|sceneggiator|produttore cinematografic/, /cinepresa|sala|ciak|proiettore/],
  [/attor|attric|comic|ballerin|uomo di spettacolo|cabarettist/, /platea|camerino|palco|poltrone|costumi|riflettore|maschere|foyer|quinte|arena/],
  [/conduttor|conduttric|donna di spettacolo|presentator|presentatric/, /telecamera|riflettore|palco|quinte|poltrone/], [/illusionist|coreograf/, /palco|quinte|maschere/],
  [/animator|doppiator|doppiatric/, /ciak|proiettore|cinepresa|sala/], [/costumist/, /costumi/],
  [/calciator|calciatric|allenator/, /pallone|trofei/], [/ciclist/, /bicicletta/], [/pilota|motociclist/, /casco/], [/pugile|marzial|lottator/, /guantoni/], [/tennist/, /racchetta/],
  [/cestist/, /canestro|trofei/], [/alpinist/, /montagna/], [/sciator|sciatric/, /montagna|trofei/], [/nuotator|nuotatric|atleta|schermidor|ginnast|velocist|maratonet|pallavolist|rugbist|scacchist/, /trofei/],
  [/general|condottier|militar|ammiragli/, /storia-mappa/], [/imperator|imperatric|sovran|regina|principe|principessa|nobil|duca |duchessa|signore di/, /storia-sala/],
  [/presidente|statista|politic|patriota|cancellier|padre dell|banchier|attivist|rivoluzionari|partigian|diplomatic|economist/, /storia-studio/], [/magistrat|giurist/, /bilancia/],
  [/\bpapa\b|cardinal|vescov/, /navata|cappella/], [/frate|monac|religios|suora|gesuita|francescan|domenican|benedettin/, /chiostro|cella/], [/presbiter|sacerdot|mission|pastore/, /cappella|candele/],
  // mistici, predicatori e teologi di ogni fede: le scene più semplici (la cella, le candele), senza chiostri né altari
  [/mistic|predicator|eremita/, /fede-cella|fede-candele/], [/teolog/, /fede-cella|navata/],
];
/** Quale scena cercare per quel mestiere (un'espressione da provare sul nome del file), oppure null. Conta il primo mestiere. */
export function scenaAffine(professione) {
  const p = String(professione || '').toLowerCase();
  let scelta = null, dove = Infinity;
  for (const [mestiere, scena] of AFFINI) { const m = p.search(mestiere); if (m >= 0 && m < dove) { dove = m; scelta = scena; } }
  return scelta;
}

/** Il tema delle scene d'interno adatto al mestiere del personaggio («scultore e architetto italiano» → arte): conta il primo mestiere. */
export function temaDelNato(professione) {
  const p = String(professione || '').toLowerCase();
  let scelto = null, dove = Infinity;
  for (const [tema, re] of TEMI_NATO) { const m = p.search(re); if (m >= 0 && m < dove) { dove = m; scelto = tema; } }
  return scelto;
}

/** Meteo che conta per la carta: di mattina quello di oggi, di sera quello di domani. */
export function meteoDellaCarta(d) {
  const m = d && d.meteo;
  return m ? (d.momento === 'sera' ? m.domani || m.oggi : m.oggi) || null : null;
}

// Dopo tante uscite una foto è «riposata» quanto una mai uscita (così accorciare la memoria non cambia l'ordine).
const RIPOSO = 90;
// Le uscite di sei giorni, tra mattine e sere: una foto di questa settimana torna solo se non c'è altro di adatto.
const SETTIMANA = 13;
const diQuestaSettimana = (foto, recenti) => recenti.slice(0, SETTIMANA).includes(foto);

/**
 * Mette a turno un gruppo di foto: prima quelle mai uscite, poi quelle uscite da più tempo; il peso fa tornare più spesso le più adatte.
 * Senza memoria (recenti vuoto) il gruppo ruota di un posto al giorno, così due giorni di fila non danno la stessa foto.
 */
function aTurno(lista, percorso, d, recenti, peso = () => 1) {
  const n = lista.length, g = giorni1970(d.data);
  const riposo = x => { const i = recenti.indexOf(percorso(x)); return (i < 0 || i > RIPOSO ? RIPOSO : i) * peso(x) - (i >= 0 && i < SETTIMANA ? RIPOSO : 0); };
  return lista.map((x, k) => ({ x, e: riposo(x), r: (((k - g) % n) + n) % n })).sort((a, b) => b.e - a.e || a.r - b.r).map(o => o.x);
}

/** Senza previsioni vanno bene le foto «neutre»: niente neve, nebbia o temporali a caso. */
const SENZA_METEO = { sereno: 0, velato: 0, nuvoloso: 1 };

/**
 * Foto di treni per la carta: {lista, scelte}. Le prime «scelte» sono quelle adatte a meteo e stagione, messe a turno.
 * Se le foto giuste sono meno di tre entrano nel giro quelle del meteo vicino (stessa stagione) e, di sera, quelle del meteo giusto
 * in un'altra stagione: di notte la stagione si vede poco, tranne nelle foto segnate «solo_stagione» (il viale con le foglie gialle, la baita
 * nella neve, il gelsomino fiorito), che restano nella loro. Le stagioni qui sopra si toccano per qualche settimana: le foto in cui la natura dice
 * il mese (gli alberi in fiore, il glicine, i girasoli, le foglie rosse) hanno anche un «periodo» [dal, al] in MM-GG, e fuori di lì non escono
 * (il 15 giugno 2027 uscivano gli alberi in fiore, il 1° settembre con trenta gradi la vigna rossa). Seguono tutte le altre, dalla più adatta.
 * La foto di Natale apre la carta solo il 24, 25 e 26 dicembre; negli altri giorni delle feste è una foto come le altre.
 */
function ordinaTreni(treni, d, recenti = [], cartella = 'treni') {
  const giorno = meteoDellaCarta(d), cat = giorno ? categoriaMeteo(giorno.codice) : null, st = stagioni(d.data), md = d.data.slice(5);
  const adatti = treni.filter(t => t && t.file && t.momento === d.momento && (!t.speciale || fotoDiFesta(t.speciale, d.data)));
  const voto = t => {
    if (t.speciale && fotoDiFesta(t.speciale, d.data) === 2) return -1;
    // le scene d'interno («interno») vanno bene con qualsiasi tempo
    const meteo = t.meteo === 'interno' ? 0 : cat ? (t.meteo === cat ? 0 : (VICINI[cat] || []).includes(t.meteo) ? 2 : 5) : (SENZA_METEO[t.meteo] ?? 4);
    const fuori = t.periodo && (md < t.periodo[0] || md > t.periodo[1]);
    const stagione = fuori ? 6 : !(t.stagioni || []).length || t.stagioni.some(s => st.includes(s)) ? 0 : t.solo_stagione ? 6 : 3;
    return meteo + stagione;
  };
  const votati = adatti.map(t => ({ t, v: voto(t) }));
  if (!votati.length) return { lista: [], scelte: 0, minimo: Infinity };
  const minimo = Math.min(...votati.map(x => x.v)), entro = s => votati.filter(x => x.v <= s).length;
  let soglia = minimo;
  // il giro si allarga solo se c'è la memoria delle foto uscite: senza memoria conta di più che la foto sia quella del tempo che fa
  if (minimo >= 0 && recenti.length) for (const s of d.momento === 'sera' ? [2, 3] : [2]) { if (entro(soglia) >= 3) break; soglia = Math.max(soglia, s); }
  const percorso = x => cartella + '/' + x.t.file, peso = x => (x.v <= minimo ? 1 : x.v <= 2 ? 0.6 : 0.4);
  // senza memoria il peso non serve: il gruppo ruota e basta
  const prime = aTurno(votati.filter(x => x.v <= soglia), percorso, d, recenti, recenti.length ? peso : undefined);
  const altre = [...new Set(votati.filter(x => x.v > soglia).map(x => x.v))].sort((a, b) => a - b)
    .flatMap(v => aTurno(votati.filter(x => x.v === v), percorso, d, recenti));
  return { lista: [...prime, ...altre].map(percorso), scelte: prime.length, minimo };
}

function ordinaClassico(sfondi, d, recenti = []) {
  const st = stagioni(d.data);
  const adatti = sfondi.filter(s => s && s.file && s.momento === d.momento && (!(s.stagioni || []).length || s.stagioni.some(x => st.includes(x))))
    .map(s => 'sfondi/' + s.file).sort();
  return aTurno(adatti, x => x, d, recenti);
}

/** I temi delle foto: 'vario' (un po' di tutto, quello di partenza), 'treni', 'paesaggi' (se la libreria c'è) e 'classico'. */
export const TEMI = ['vario', 'treni', 'paesaggi', 'classico'];
export const temaValido = t => (t === 'vignette' ? 'paesaggi' : TEMI.includes(t) ? t : 'vario');

/**
 * Elenco ordinato degli sfondi possibili per la carta numero i dell'edizione d (percorsi relativi alla cartella dei dati).
 * librerie = {treni: [...], sfondi: [...], vignette: [...]} come nei file treni/treni.json, sfondi/sfondi.json e vignette/vignette.json.
 * prefs.tema: 'vario' (predefinito: a turno una scena del personaggio, un paesaggio, un treno), 'treni', 'paesaggi' oppure 'classico';
 * prefs.libreria === false spegne le foto di libreria.
 * recenti: percorsi delle foto uscite nei giorni scorsi, dalla più recente (facoltativo: serve a non ripeterle).
 * Il primo elemento è la scelta automatica; «Cambia foto» scorre gli altri.
 * Con gli stessi dati (giorno, meteo, carta, recenti) l'elenco è sempre lo stesso.
 */
export function opzioniSfondo(d, i, librerie, prefs = {}, recenti = []) {
  const propria = d.candidati[i] && d.candidati[i].immagine;
  const delGiorno = propria && !/^(sfondi|treni|vignette)\//.test(propria) ? propria : null;
  if (prefs.libreria === false) return delGiorno ? [delGiorno] : [];
  const nuove = librerie.vignette || [], vuoto = { lista: [], scelte: 0, minimo: Infinity };
  const temaNato = temaDelNato(d.nato && d.nato.professione);
  const treni = ordinaTreni(librerie.treni || [], d, recenti);
  const paesaggi = ordinaTreni(nuove.filter(v => !v.tema), d, recenti, 'vignette');
  const affine = scenaAffine(d.nato && d.nato.professione);
  // nello sport una scena qualsiasi stonerebbe (un pilota col pallone): vale solo quella del mestiere, altrimenti quel giorno niente scena
  const delTema = temaNato ? nuove.filter(v => v.tema === temaNato && (!SOLO_SCENA_ESATTA.has(temaNato) || (affine && affine.test(v.file)))) : [];
  const scene = delTema.length ? ordinaTreni(delTema, d, recenti, 'vignette') : vuoto;
  // tra le scene del tema passa davanti quella del mestiere esatto, se non è uscita nelle ultime due settimane
  if (affine) {
    const k = scene.lista.slice(0, scene.scelte).findIndex(x => affine.test(x) && !recenti.slice(0, 28).includes(x));
    if (k > 0) scene.lista.unshift(...scene.lista.splice(k, 1));
  }
  const classiche = ordinaClassico(librerie.sfondi || [], d, recenti);
  const classici = { lista: classiche, scelte: Math.min(6, classiche.length), minimo: classiche.length ? 0 : Infinity };
  let tema = temaValido(prefs.tema);
  if (tema === 'paesaggi' && !paesaggi.lista.length) tema = 'vario';
  let ordine;
  if (tema === 'classico') ordine = [classici, treni];
  else if (tema === 'treni') ordine = [treni, classici];
  else if (tema === 'paesaggi') ordine = [paesaggi, classici, treni];
  else {
    // le foto «classiche» non hanno il meteo: fanno da paesaggio solo se il cielo è sereno o velato (o non si sa), finché mancano i paesaggi veri
    const giorno = meteoDellaCarta(d), cat = giorno ? categoriaMeteo(giorno.codice) : null;
    const riserva = !paesaggi.lista.length && [null, 'sereno', 'velato'].includes(cat) ? classici : vuoto;
    const vedute = paesaggi.lista.length ? paesaggi : riserva;
    const giro = giroDelGiorno(d.data, d.momento);
    const turno = giro === 'treni' ? [treni, vedute, scene] : giro === 'scene' ? [scene, vedute, treni] : SENZA_TRENI.includes(d.data.slice(5)) ? [vedute, scene, treni] : [vedute, treni, scene];
    // tocca al primo gruppo che ha una foto adatta al tempo di oggi (o del tempo vicino); se nessuno ce l'ha, al primo che ha foto.
    // Un gruppo che oggi ha una sola foto adatta, già uscita nell'ultima settimana, cede il turno: meglio cambiare soggetto che ripetersi.
    // (vale due settimane: 28 uscite tra mattine e sere; piuttosto si accetta la foto del tempo giusto in un'altra stagione)
    // Lo stesso se la sua foto migliore è di questa settimana (31 dicembre 2026: provando tutto il 2027 una foto tornava dopo sei giorni 33 volte).
    const appenaUscita = g => (g.scelte <= 1 && recenti.slice(0, 28).includes(g.lista[0])) || diQuestaSettimana(g.lista[0], recenti);
    // Nei giorni di festa apre il gruppo che ha la foto della festa, qualunque sia il turno; mai la stessa foto della volta prima
    const ultima = g => { const i = recenti.indexOf(g.lista[0]); return i < 0 ? RIPOSO : i; };
    const diFesta = turno.filter(g => g.minimo < 0 && ultima(g) > 2).sort((a, b) => ultima(b) - ultima(a))[0];
    const adatto = diFesta || turno.find(g => g.minimo <= 2 && !appenaUscita(g)) || turno.find(g => g.minimo <= 3 && !appenaUscita(g))
      || turno.find(g => g.minimo <= 2) || turno.find(g => g.lista.length) || vuoto;
    ordine = [adatto, ...turno.filter(g => g !== adatto), ...(vedute === classici ? [] : [classici])];
  }
  const ruota = (lista, passo) => lista.length ? lista.map((_, k) => lista[(k + passo) % lista.length]) : [];
  // Le foto giuste per il meteo restano in testa; ogni carta parte da una foto diversa. Poi qualche foto degli altri gruppi, per «Cambia foto».
  const [primo, ...altri] = ordine;
  const testa = primo.lista.slice(0, Math.max(1, Math.min(6, primo.scelte)));
  const lista = [...ruota(testa, i % Math.max(1, testa.length)), ...primo.lista.slice(testa.length), ...altri.flatMap(g => ruota(g.lista.slice(0, Math.max(1, Math.min(4, g.scelte))), i))];
  return [...new Set([delGiorno, ...lista].filter(Boolean))];
}

/** Dalla memoria delle foto uscite (la più recente per prima) i percorsi dei giorni scorsi: quelli della carta di oggi non contano. */
export const fotoRecenti = (usate, chiaveDiOggi) => usate.filter(u => u.d !== chiaveDiOggi).map(u => u.f);

/** Aggiunge alla memoria una foto di libreria uscita oggi (una volta sola per giorno); restano le ultime 200. */
export function ricordaFoto(usate, percorso, chiaveDiOggi) {
  if (!/^(sfondi|treni|vignette)\//.test(percorso) || usate.some(u => u.f === percorso && u.d === chiaveDiOggi)) return usate;
  return [{ f: percorso, d: chiaveDiOggi }, ...usate].slice(0, 200);
}

/** Nome leggibile di uno sfondo, per gli avvisi («Foto: …»). */
export function nomeSfondo(percorso, librerie) {
  if (!percorso) return 'il disegno';
  const f = percorso.replace(/^(sfondi|treni|vignette)\//, '');
  const voce = [...(librerie.treni || []), ...(librerie.sfondi || []), ...(librerie.vignette || [])].find(x => x.file === f);
  if (voce) return voce.soggetto || (TEMI_NATO.some(([t]) => t === voce.tema) ? '' : voce.tema) || 'una foto della libreria';
  return /^(sfondi|treni|vignette)\//.test(percorso) ? 'una foto della libreria' : 'la foto del giorno';
}

/**
 * Carica le due librerie: quelle dentro l'app e, se c'è un collegamento, quelle pubblicate in rete.
 * Le foto nuove del collegamento si aggiungono a quelle dell'app (così arrivano senza reinstallare); senza rete restano quelle dell'app.
 */
export async function caricaLibrerie(radici) {
  const leggi = async file => {
    const tutte = [], viste = new Set();
    for (const [n, r] of [...new Set(radici.map(String))].entries()) {
      const ctrl = new AbortController(), fermo = setTimeout(() => ctrl.abort(), n ? 5000 : 15000);
      try {
        const risposta = await fetch(new URL(file, r), { signal: ctrl.signal });
        const lista = risposta.ok ? await risposta.json() : null;
        for (const x of Array.isArray(lista) ? lista : []) if (x && x.file && !viste.has(x.file)) { viste.add(x.file); tutte.push(x); }
      } catch { /* si prova la radice successiva */ } finally { clearTimeout(fermo); }
    }
    return tutte;
  };
  const [treni, sfondi, vignette] = await Promise.all([leggi('treni/treni.json'), leggi('sfondi/sfondi.json'), leggi('vignette/vignette.json')]);
  return { treni, sfondi, vignette };
}
