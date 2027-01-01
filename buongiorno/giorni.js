// Le date con l'articolo giusto: «il 3 gennaio», ma «l’8 gennaio», «l’11 marzo» e «il 1° maggio». Una funzione sola, per il Buongiorno e per il plastico.
const ELISI={il:'l’',del:'dell’',dal:'dall’',al:'all’'};
/** data: una data a parole che comincia con il numero del giorno («8 gennaio 2027»). prima: «il», «del», «dal» oppure «al». */
export const conIl=(data,prima='il')=>/^(8|11)\b/.test(data)?ELISI[prima]+data:prima+' '+data.replace(/^1\b(?!°)/,'1°');
