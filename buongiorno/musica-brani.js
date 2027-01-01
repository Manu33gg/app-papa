// Le musichette del video della cartolina: venti melodie famose, libere da diritti, scritte come su uno spartito. Le suona musica.js, niente registrazioni.
// Le melodie vengono da partiture libere, non dalla memoria: fonte, autore e anno di morte di ognuno sono in crediti/LEGGIMI-musica.md, e
// tests/prova_musica.mjs le confronta nota per nota con tests/dati/musica-riferimenti.json. L'accompagnamento è nostro, sugli accordi dello spartito.
//
// Come si leggono le voci: un numero è la durata delle note che seguono, in sedicesimi (4 = un quarto, 2 = un ottavo, 2/3 = una terzina di sedicesimi);
// le note sono lettera, # o b, ottava (A4 = 440 Hz); + le mette insieme; - è una pausa; ~ sgrana l'accordo dal basso, come un'arpa; | è la fine della battuta.
// Una voce: [timbro, forza da 0 a 1, posizione da -1 (sinistra) a 1 (destra), note, semitoni da aggiungere]. La prima voce è il canto.
// battuta e levata sono in sedicesimi, tempo in quarti al minuto; rall: [da quale sedicesimo si rallenta, quanto alla fine]. accento: ogni quanti sedicesimi, se non è quello solito.
// quando: m = gira tutto l'anno la mattina, s = la sera, ms = tutte e due; vuoto = solo nelle feste (le date sono in musica.js).

export const BRANI={
 // ---- la mattina
 mattino:{titolo:'Il mattino',autore:'Edvard Grieg',quando:'m',battuta:12,levata:0,tempo:101,rall:[36,1.12],voci:[
  ['carillon',1,.08,'2 B5 G#5 F#5 E5 F#5 G#5 | B5 1/3 G#5 A5 4/3 G#5 2 F#5 E5 1 F#5 G#5 F#5 G#5 | 1/3 G#5 A5 4/3 B5 2 G#5 B5 C#6 G#5 C#6 | B5 G#5 F#5 6 E5'],
  ['chitarra',.5,-.22,'2 E3 B3 E4 B3 E4 G#4 | E3 B3 E4 B3 E4 G#4 | E3 B3 E4 C#4 E4 G#4 | E3 B3 E4 2/3 G#3 B3 E4 G#4 B4 4 E5'],
  ['archi',.42,.2,'36 E3+B3+G#4 | 16 E3+B3+G#4']]},
 mattinata:{titolo:'Mattinata',autore:'Ruggero Leoncavallo',quando:'m',battuta:12,levata:2,tempo:92,rall:[34,1.1],voci:[
  ['celesta',1,.1,'2 B4 | E5 F#5 G#5 2/3 E5 F#5 E5 2 D#5 C#5 | E5 6 F#4 2 - G#4 | A4 C#5 E5 2/3 D#5 E5 D#5 3 C#5 1 D#4 | 8 B4',5],
  ['chitarra',.62,-.2,'2 - | E3 B3 E4 E3 G#3 E4 | A2 E3 C#4 F#2 C#3 A3 | B2 A3 C#4 B2 A3 D#4 | 2/3 E2 B2 E3 G#3 B3 6 E4',5],
  ['archi',.3,.22,'2 - | 12 E3+B3+G#4 | 6 E3+C#4+A4 F#3+C#4+A4 | F#3+C#4+A4 F#3+B3+A4 | 10 E3+B3+G#4',5]]},
 primavera:{titolo:'La primavera',autore:'Antonio Vivaldi',quando:'m',battuta:16,levata:2,tempo:117,rall:[42,1.08],voci:[
  ['carillon',1,.1,'2 E5 | G#5 G#5 G#5 1 F#5 E5 6 B5 1 B5 A5 | 2 G#5 G#5 G#5 1 F#5 E5 6 B5 1 B5 A5 | 2 G#5 1 A5 B5 2 A5 G#5 F#5 D#5 B4 E5 | 6 G#5'],
  ['chitarra',.5,.24,'2 B4 | E5 E5 E5 E5 6 G#5 1 G#5 F#5 | 2 E5 E5 E5 E5 6 G#5 1 G#5 F#5 | 2 E5 1 F#5 G#5 2 F#5 E5 4 D#5 2 - B4 | 4 E5'],
  ['chitarra',.62,-.2,'2 - | 4 E3 B3+E4 E3 B3+E4 | E3 B3+E4 E3 B3+E4 | E3 2 A2 A#2 4 B2 2 B2 B3 | 2/3 E3 B3 E4 G#4 B4 4 E5']]},
 donna:{titolo:'La donna è mobile',autore:'Giuseppe Verdi',quando:'m',battuta:6,levata:0,tempo:105,rall:[38,1.08],voci:[
  ['mandolino',1,.12,'2 D5 D5 D5 | 1.5 F5 .5 Eb5 4 C5 | 2 C5 C5 C5 | 1.5 Eb5 .5 D5 4 Bb4 | 2 D5 C5 Bb4 | 1.5 Bb4 .5 A4 4 A4 | 2 C5 Bb4 G4 | 1.5 G4 .5 F4 4 F4'],
  ['chitarra',.5,-.2,'2 Bb2 F3+Bb3+D4 F3+Bb3+D4 | F2 F3+A3+Eb4 F3+A3+Eb4 | F2 F3+A3+Eb4 F3+A3+Eb4 | Bb2 F3+Bb3+D4 F3+Bb3+D4 | F2 F3+Bb3+D4 F3+Bb3+D4 | F2 A3+C4+Eb4 A3+C4+Eb4 | F2 A3+C4+Eb4 A3+C4+Eb4 | Bb2 2/3 F3 Bb3 D4 F4 6 Bb4']]},
 funiculi:{titolo:'Funiculì funiculà',autore:'Luigi Denza',quando:'m',battuta:12,levata:0,tempo:196,rall:null,voci:[
  ['mandolino',1,.12,'6 E5 2 D5 4 - | 6 E5 2 D5 4 - | 2 F5 - E5 D5 - F5 | 8 E5 4 - | 6 E5 2 D5 4 - | 6 E5 2 D5 4 - | 2 F5 - E5 D5 - F5 | 6 C5'],
  ['chitarra',.46,-.2,'4 C3 2 G3+Bb3+E4 4 G2 2 G3+Bb3+E4 | 4 C3 2 G3+Bb3+E4 4 G2 2 G3+Bb3+E4 | 4 C3 2 G3+Bb3+E4 4 G2 2 G3+Bb3+E4 | 4 C3 2 G3+Bb3+E4 4 G2 2 G3+Bb3+E4 | 4 C3 2 G3+Bb3+E4 4 G2 2 G3+Bb3+E4 | 4 C3 2 G3+Bb3+E4 4 G2 2 G3+Bb3+E4 | 4 C3 2 G3+Bb3+E4 4 G2 2 C3 | 6 ~F2+C3+F3+A3+C4 6 ~F2+C3+F3+A3+C4+F4']]},
 martino:{titolo:'Fra Martino campanaro',autore:'canto francese',quando:'m',battuta:16,levata:0,tempo:135,rall:[52,1.1],voci:[
  ['carillon',1,.14,'4 C5 D5 E5 C5 | E5 F5 8 G5 | 2 G5 A5 G5 F5 4 E5 C5 | C5 G4 8 C5'],
  ['campane',.5,-.16,'16 - | 4 C4 D4 E4 C4 | E4 F4 8 G4 | 2 G4 A4 G4 F4 4 E4 C4'],
  ['chitarra',.45,-.24,'8 C3 G3 | C3 G3 | C3 G3 | 4 C3 G3 2/3 C3 G3 C4 E4 G4 4 C5']]},
 gioia:{titolo:'Inno alla gioia',autore:'Ludwig van Beethoven',quando:'ms',battuta:16,levata:0,tempo:133,rall:[46,1.12],voci:[
  ['carillon',1,.1,'4 F#5 F#5 G5 A5 | A5 G5 F#5 E5 | D5 D5 E5 F#5 | 6 E5 2 D5 8 D5'],
  ['chitarra',.52,-.22,'4 D3 A3+D4+F#4 A2 A3+D4+F#4 | A2 G3+C#4+E4 E3 G3+C#4+E4 | D3 A3+D4+F#4 A2 A3+D4+F#4 | A2 G3+C#4+E4 2/3 D3 A3 D4 F#4 A4 4 D5'],
  ['archi',.34,.22,'16 D4+F#4+A4 | C#4+E4+A4 | D4+F#4+A4 | 8 C#4+G4 10 D4+F#4']]},
 libiamo:{titolo:'Libiamo ne’ lieti calici',autore:'Giuseppe Verdi',quando:'ms',battuta:6,levata:2,tempo:127,rall:[46,1.1],voci:[
  ['carillon',1,.1,'2 F4 8 D5 2 F4 D5 | D5 F4 D5 | D5 C#5 D5 | 8 F5 2 Eb5 D5 | C5 1 C5 B4 C5 D5 | 2 C5 1 C5 B4 C5 D5 | 4 C5 2 Bb4',12],
  ['chitarra',.46,-.2,'2 - | Bb2 F3+Bb3+D4 F3+Bb3+D4 | Bb2 F3+Bb3+D4 F3+Bb3+D4 | Bb2 F3+Bb3+D4 F3+Bb3+D4 | Bb2 F3+Bb3+D4 F3+Bb3+D4 | Bb2 F3+Bb3+D4 F3+Bb3+D4 | Bb2 F3+Bb3+D4 F3+Bb3+D4 | F2 F3+A3+Eb4 F3+A3+Eb4 | F2 F3+A3+Eb4 F3+A3+Eb4 | Bb2 F3+Bb3+D4 2/3 Bb2 F3 Bb3 | D4 F4 6 Bb4']]},

 // ---- la sera
 ninna:{titolo:'Ninna nanna',autore:'Johannes Brahms',quando:'s',battuta:12,accento:12,levata:4,tempo:106,rall:[36,1.12],voci:[
  ['carillon',1,.08,'2 G4 G4 | 6 Bb4 2 G4 4 G4 | Bb4 - 2 G4 Bb4 | 4 Eb5 6 D5 2 C5 | 4 C5 8 Bb4',12],
  ['carillon',.5,-.2,'4 - | Eb4 G4+Bb4 G4+Bb4 | Eb4 G4+Bb4 G4+Bb4 | Eb4 G4+Bb4 G4+Bb4 | Eb4 1 G4 Bb4 6 Eb5']]},
 chiaro:{titolo:'Chiaro di luna',autore:'Claude Debussy',quando:'s',battuta:18,levata:16,tempo:88,rall:[32,1.1],voci:[
  ['celesta',1,.08,'2 - 8 F5+Ab5 6 Db5+F5 | 2 - C5+Eb5 Db5+F5 12 C5+Eb5 | 2 - 8 Bb4+Db5'],
  ['archi',.42,-.15,'16 F4+Ab4 | 18 Gb4+A4 | 10 Db4+F4+Ab4'],
  ['chitarra',.4,-.2,'16 - | 4 - 2 C4 Eb4 F#4 A4 F#4 Eb4 C4 | 2 - 2/3 Db3 Ab3 Db4 F4 Ab4 6 Db5']]},
 sogno:{titolo:'Sogno',autore:'Robert Schumann',quando:'s',battuta:16,levata:4,tempo:115,rall:[38,1.14],voci:[
  ['celesta',1,.08,'4 C4 10 F4 2 E4 F4 A4 | C5 F5 8 F5 2 E5 D5 | C5 F5 G4 A4 Bb4 D5 8 F4',12],
  ['chitarra',.52,-.2,'4 - F2 12 ~F3+A3+C4 | 4 - 8 ~Bb2+F3+D4 2 C4 Bb3 | 4 C3+A3 C3+E4 G2+Bb3+D4 2/3 F2 C3 F3 A3 C4 6 F4'],
  ['archi',.36,.2,'8 - 12 F3+A3+C4 | 4 F3+A3+C4 8 F3+Bb3+D4 4 E3+Bb3+C4 | F3+A3+C4 E3+Bb3+C4 G3+Bb3+D4 9 F3+A3+C4']]},
 notturno:{titolo:'Notturno',autore:'Fryderyk Chopin',quando:'s',battuta:24,levata:2,tempo:90,rall:[30,1.12],voci:[
  ['celesta',1,.1,'2 Bb4 | 8 G5 2 F5 G5 6 F5 4 Eb5 2 Bb4 | Bb4 D6 C6 1 Bb5 Ab5 G5 Ab5 C5 D5 8 Eb5'],
  ['chitarra',.56,-.2,'2 - | Eb2 G3+Eb4 Bb3+Eb4+G4 Eb3 Ab3+D4 B3+D4+Ab4 Eb2 G3+Eb4 Bb3+Eb4+G4 G2 G3+Eb4 Bb3+Eb4+G4 | Bb2 F3+Eb4 Bb3+Eb4+Ab4 Bb2 F3+D4 Bb3+D4+Ab4 2/3 Eb2 Bb2 Eb3 G3 Bb3 6 Eb4']]},
 stellina:{titolo:'Brilla, brilla, stellina',autore:'canto francese',quando:'s',battuta:8,levata:0,tempo:132,rall:[46,1.12],voci:[
  ['carillon',1,.1,'4 C5 C5 | G5 G5 | A5 A5 | G5 G5 | F5 F5 | E5 E5 | D5 3 D5 1 E5 | 8 C5',5],
  ['carillon',.46,-.18,'4 C3 C4 | E4 C4 | F4 C4 | E4 C4 | D4 B3 | C4 A3 | F3 G3 | 2/3 C3 G3 C4 E4 G4 4 C5',5]]},
 lucia:{titolo:'Santa Lucia',autore:'Teodoro Cottrau',quando:'ms',battuta:12,accento:12,levata:0,tempo:100,rall:[34,1.08],voci:[
  ['mandolino',1,.12,'4 G4 6 G4 2 C5 | C5 B4 8 B4 | 4 F4 6 F4 2 A4 | A4 G4 8 G4',5],
  ['chitarra',.5,-.2,'4 C3 E3+G3+C4 E3+G3+C4 | G2 D3+F3+B3 D3+F3+B3 | G2 D3+F3+B3 D3+F3+B3 | C3 1 E3 G3 C4 E4 G4 4 C5',5]]},
 aria:{titolo:'Aria sulla quarta corda',autore:'Johann S. Bach',quando:'ms',battuta:16,levata:0,tempo:78,rall:[26,1.1],voci:[
  ['archi',1,.1,'18 F#5 1 B5 G5 E5 D5 C#5 D5 4 C#5 10 A4'],
  ['chitarra',.64,-.2,'2 D3 D4 C#4 C#3 B2 B3 A3 A2 | G2 G3 G#3 G#2 A2 A3 A3 A2 | 2/3 D3 A3 D4 F#4 A4 4 D5'],
  ['archi',.34,-.12,'8 A3+D4 B3+D4 | 4 B3+D4 E4+B3 8 C#4+E4 | 6 A3+D4+F#4']]},
 confetto:{titolo:'Danza della Fata Confetto',autore:'Pëtr Čajkovskij',quando:'s',battuta:8,levata:0,tempo:69,rall:[24,1.08],voci:[
  ['celesta',1,.1,'2 - 1 B5+G6 G5+E6 2 B5+G6 A5+F#6 | F#5+D#6 G5+E6 1 F5+G#5+D6 F5+G#5+D6 2 F5+G#5+D6 | 1 E5+G5+A#5+C#6 E5+G5+A#5+C#6 2 E5+G5+A#5+C#6 1 D#5+F#5+A5+C6 D#5+F#5+A5+C6 2 D#5+F#5+A5+C6 | 1 G5+B5 E6 A5+C6 E6 4 G5+B5'],
  ['chitarra',.66,-.18,'2 E2+E3 G3+B3 E3 A3+C4 | E3 A#3+C#4 E3 B3+D4 | E3 C#4+E4 E3 D#4+F#4 | E4+G4 E4+F#4+A4 1/2 E3 B3 E4 G4 B4 3 E5']]},

 // ---- le feste
 stelle:{titolo:'Tu scendi dalle stelle',autore:'Alfonso de’ Liguori',quando:'',battuta:12,levata:2,tempo:94,rall:[28,1.12],voci:[
  ['carillon',1,.1,'2 G5 | 4 G5 2 A5 4 G5 2 F5 | 6 F5 4 E5 2 G5 | 4 A5 2 G5 F5 E5 D5 | 8 C5'],
  ['celesta',.5,-.1,'2 E5 | 4 E5 2 F5 4 E5 2 D5 | 6 D5 4 C5 2 E5 | 4 F5 2 E5 D5 C5 B4 | 8 G4'],
  ['campane',.5,.2,'2 - | 12 C4 | 6 G4 C4 | F4 G4 | 1 C4 G4 10 C5'],
  ['archi',.4,-.2,'2 - | 24 C3+G3 | 6 C3+A3 G3+B3 | 9 C3+G3+E4']]},
 auguri:{titolo:'Tanti auguri a te',autore:'Mildred J. Hill',quando:'',battuta:12,accento:12,levata:4,tempo:206,rall:[76,1.1],voci:[
  ['carillon',1,.1,'2 G4 G4 | 4 A4 G4 C5 | 8 B4 2 G4 G4 | 4 A4 G4 D5 | 8 C5 2 G4 G4 | 4 G5 E5 C5 | B4 A4 2 F5 F5 | 4 E5 C5 D5 | 8 C5',5],
  ['chitarra',.62,-.2,'4 - | C3 E3+G3+C4 E3+G3+C4 | G2 F3+G3+B3 F3+G3+B3 | G2 F3+G3+B3 F3+G3+B3 | C3 E3+G3+C4 E3+G3+C4 | C3 E3+Bb3+C4 E3+Bb3+C4 | F2 F3+A3+C4 F3+A3+C4 | G2 E3+G3+C4 F3+G3+B3 | 1 C3 G3 C4 E4 G4 6 C5',5]]},
 candele:{titolo:'Il valzer delle candele',autore:'canto scozzese',quando:'',battuta:16,levata:4,tempo:124,rall:[40,1.14],voci:[
  ['celesta',1,.1,'4 A4 | 6 D5 2 D5 4 D5 F#5 | 6 E5 2 D5 4 E5 2 F#5 E5 | 6 D5 2 B4 4 B4 A4 | 8 D5',3],
  ['campane',.55,.2,'4 - | 16 D5 | A4 | 8 G4 A4 | 8 D4+D5',3],
  ['chitarra',.52,-.2,'4 - | 2 D3 A3 D4 F#4 A3 D4 F#4 D4 | A2 E3 A3 C#4 G3 A3 C#4 E4 | G2 D3 G3 B3 A2 E3 G3 C#4 | 1 D3 A3 D4 F#4 A4 5 D5',3],
  ['archi',.3,-.05,'4 - | 16 D4+F#4+A4 | C#4+E4+A4 | 8 D4+G4+B4 C#4+G4+A4 | 10 D4+F#4+A4',3]]},
 inno:{titolo:'Il canto degli Italiani',autore:'Michele Novaro',quando:'',battuta:16,levata:0,tempo:130,rall:[50,1.1],voci:[
  ['carillon',1,.1,'4 F5 3 F5 1 G5 8 F5 | 4 D6 3 D6 1 Eb6 8 D6 | 4 D6 3 F6 1 Eb6 8 D6 | 4 C6 3 D6 1 C6 8 Bb5'],
  ['chitarra',.5,-.2,'4 Bb2 F3+Bb3+D4 F2 F3+Bb3+D4 | Bb2 F3+Bb3+D4 F2 F3+Bb3+D4 | Bb2 F3+Bb3+D4 F2 F3+Bb3+D4 | F2 A3+C4+Eb4 2/3 Bb2 F3 Bb3 D4 F4 4 Bb4'],
  ['archi',.4,.2,'16 Bb3+D4+F4 | Bb3+F4+Bb4 | Bb3+F4+Bb4 | 8 A3+Eb4+F4 10 Bb3+D4+F4']]},
};
