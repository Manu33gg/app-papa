// Configurazione comune delle app di papà.
// Sul sito (GitHub Pages) resta vuota: i dati si leggono dalla stessa cartella.
// Nelle APK si può scrivere qui l'indirizzo dei dati pubblicati, per esempio
// datiBuongiorno: 'https://NOME.github.io/app-papa/'  e  datiArena: 'https://NOME.github.io/app-papa/'.
// Nessuna chiave API va mai scritta qui.
window.APP_CONFIG = Object.assign({
  datiBuongiorno: '',
  datiArena: '',
  citta: { nome: 'Roma', lat: 41.8919, lon: 12.5113 },
}, window.APP_CONFIG || {});
