export const pensieri = {
  mattina: [
    { nome: 'Il primo caffè', testo: 'Il caffè è per me.\nIl primo pensiero, invece,\nè per te. Buongiorno!' },
    { nome: 'La finestra aperta', testo: 'Ho aperto la finestra.\nPer strada è già cominciato il giorno.\nIl mio comincia qui,\ncon un buongiorno a te.' }
  ],
  sera: [
    { nome: 'La luce in cucina', testo: 'Ho spento la luce in cucina.\nMi restava una cosa da fare:\ndarti la buonanotte.' },
    { nome: 'A domani', testo: 'Ci sono giorni che finiscono\ncon mille cose ancora da fare.\nQuesta però la faccio volentieri:\nti auguro una notte serena.' }
  ]
};
export function augurio(occasione) {
  if (occasione === 'Buon compleanno') {
    return 'Oggi la fetta più bella è tua.\nQuella col fiore di zucchero\nche fa gola a tutti.\nBuon compleanno!';
  }
  if (occasione === 'Buon onomastico') {
    return 'Sul calendario c’è il tuo nome.\nA me basta leggerlo\nper sentire la tua voce.\nBuon onomastico!';
  }
  return 'Oggi sul calendario\nil tuo nome e il tuo compleanno\nsi sono dati appuntamento.\nTi abbraccio due volte!';
}