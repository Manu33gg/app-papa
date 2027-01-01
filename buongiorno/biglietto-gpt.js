// Il biglietto del treno disegnato da GPT (secondo nella gara del 31 dicembre 2026), 1080×1350, corretto con le osservazioni delle due giurie.
// Che cosa c'è scritto lo decide biglietto.js: qui arriva v, già pronto, con la funzione v.testo per scrivere.
import {aRighe,spezza} from './biglietto.js';

export function drawBiglietto(g, v) {
  g.save();
  const posti={fumo:v.sera?'#93b7b6':'#fff4d9',filo:v.sera?'#a4d5cc':'#37685d'}, base=g.getTransform().inverse();
  const dove=(x,y)=>{ const p=base.multiply(g.getTransform()).transformPoint({x,y}); return {x:p.x,y:p.y}; };
  try {
    const sera = !!v.sera;
    const PI = Math.PI, TAU = 2 * PI;
    const forte = !!v.contrasto;       // contrasto alto: carta più chiara (di sera più scura), inchiostri pieni, fondini quasi spenti
    const carta = sera ? (forte ? '#0b2031' : '#153248') : forte ? '#fff8e4' : '#f5e2b9';
    const chiaro = sera ? (forte ? '#122c40' : '#24465b') : forte ? '#fffdf5' : '#ffedca';
    const inchiostro = sera ? (forte ? '#fffaf0' : '#fff0cc') : forte ? '#061c1b' : '#183a39';
    const rosso = sera ? (forte ? '#ffd0ae' : '#ffb78b') : forte ? '#7a160e' : '#912f26';
    const verde = sera ? (forte ? '#cdf0e8' : '#a4d5cc') : forte ? '#1c463d' : '#37685d';
    const oro = sera ? '#f5cd80' : '#b47b32';
    const scuro = sera ? '#091c2a' : '#173331';
    const avorio = '#ffedbf';
    const panno = sera ? '#08191e' : '#173b34';
    const stub = v.nato || v.natoRiga ? 1093 : 1144;
    const nato = !!(v.nato || v.natoRiga);
    const extra = !!(v.tempo || v.santo);
    const entrambi = !!(v.tempo && v.santo);
    const informazioni = extra ? (entrambi ? 121 : 102) : 0;
    const fineFrase = stub - informazioni;
    const S = 'sans-serif', L = 'Lora', M = 'monospace';
    const P = 'Playball';

    let seme = 19370417;
    for (const c of String(v.serie || v.data || '')) {
      seme = (Math.imul(seme, 31) + c.charCodeAt(0)) >>> 0;
    }
    function caso() {
      seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0;
      return seme / 4294967296;
    }
    function salva(fn) {
      g.save();
      try { fn(); } finally { g.restore(); }
    }
    function opacita(a, fn) {
      salva(() => { g.globalAlpha *= a; fn(); });
    }
    function fondino(a, fn) {          // onde e rosette sotto le scritte
      opacita(forte ? a * .3 : a, fn);
    }
    function rett(x, y, w, h, c) {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    }
    function bordo(x, y, w, h, c, sp = 1) {
      g.strokeStyle = c;
      g.lineWidth = sp;
      g.strokeRect(x, y, w, h);
    }
    // Le coppie sono punti, gli array sono curve.
    function tr(a, f, s, sp = 1) {
      g.beginPath();
      g.moveTo(a[0], a[1]);
      for (let i = 2; i < a.length;) {
        const q = a[i++];
        if (Array.isArray(q)) {
          if (q.length === 4) g.quadraticCurveTo(...q);
          else g.bezierCurveTo(...q);
        } else g.lineTo(q, a[i++]);
      }
      if (f) {
        g.closePath();
        g.fillStyle = f;
        g.fill();
      }
      if (s) {
        g.strokeStyle = s;
        g.lineWidth = sp;
        g.stroke();
      }
    }
    function linea(x, y, X, Y, c, sp = 1) {
      tr([x, y, X, Y], null, c, sp);
    }
    function disco(x, y, r, f, s, sp = 1) {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      if (f) { g.fillStyle = f; g.fill(); }
      if (s) { g.strokeStyle = s; g.lineWidth = sp; g.stroke(); }
    }
    function ovale(x, y, rx, ry, f, s, sp = 1) {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, TAU);
      if (f) { g.fillStyle = f; g.fill(); }
      if (s) { g.strokeStyle = s; g.lineWidth = sp; g.stroke(); }
    }
    function rombo(x, y, r, c) {
      tr([x-r,y,x,y-r,x+r,y,x,y+r], c);
    }
    function stella(x, y, r, c, n = 5, interno = .45) {
      const a = [];
      for (let i = 0; i < 2*n; i++) {
        const t = i*PI/n - PI/2;
        const d = i%2 ? r*interno : r;
        a.push(x+d*Math.cos(t), y+d*Math.sin(t));
      }
      tr(a, c);
    }
    function superficie(w, h) {
      if (typeof OffscreenCanvas !== 'undefined')
        return new OffscreenCanvas(w, h);
      if (typeof document !== 'undefined') {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        return c;
      }
      return null;
    }

    // Composizione tipografica con righe equilibrate.
    function testo(str, x, y, w, h, max, font = L, colore = inchiostro,
                   peso = 700, corsivo = false, min = 30, limite = 1) {
      if (str == null || !String(str).trim()) return;
      str = String(str).trim();
      salva(() => {
        g.font = `${corsivo ? 'italic ' : ''}${peso} 100px ${font}`;
        const cache = new Map();
        function misura(s) {
          if (!cache.has(s)) cache.set(s, g.measureText(s).width / 100);
          return cache.get(s);
        }
        const fisse = str.includes('\n');
        const parole = str.split(/\s+/);
        function dividi(cap) {
          if (fisse) return str.split('\n').map(s => s.trim());
          if (limite === 1) return [str];
          return aRighe(parole.map(p => [p, misura(p)]), misura('a a')-misura('aa'), cap).righe;
        }
        let sz = Math.max(min, Math.floor(Math.min(max, h/1.16)));
        let righe;
        for (; sz >= min; sz--) {
          righe = dividi(w/(sz*1.025));
          if (righe.length <= limite && righe.length*sz*1.23 <= h &&
              righe.every(s => misura(s)*sz <= w*.98)) break;
        }
        sz = Math.max(min, sz);
        const passo = Math.min(sz*1.27, h/righe.length);
        righe.forEach((s,i) => {
          if (!s) return;
          const bw = Math.ceil(misura(s)*sz*1.045)+5;
          const cy = y+h/2+(i-(righe.length-1)/2)*passo;
          salva(() => {
            g.translate(x+w/2,cy);
            g.scale(Math.min(1,w/bw),1);
            v.testo(s, {x:-bw/2,y:-sz*.63,w:bw,h:sz*1.26}, sz,
              {font, colore, allinea:'center', peso, corsivo, minimo:sz});
          });
        });
      });
    }
    function etichetta(s,x,y,w,h,sz=26,c=verde) {
      testo(s,x,y,w,h,sz,S,c,700,false,24);
    }

    // Fondini tipografici e incisioni di sicurezza.
    function onde(x,y,w,h,c,passo=8) {
      salva(() => {
        g.beginPath(); g.rect(x,y,w,h); g.clip();
        g.strokeStyle=c; g.lineWidth=1;
        g.beginPath();
        for (let j=-12;j<h+15;j+=passo) {
          g.moveTo(x-25,y+j);
          for (let i=-25;i<w+50;i+=48) {
            g.bezierCurveTo(x+i+12,y+j-8,x+i+36,y+j+8,x+i+48,y+j);
          }
        }
        g.stroke();
      });
    }
    function rosetta(x,y,rx,ry,c,n=18) {
      salva(() => {
        g.translate(x,y);
        g.scale(rx,ry);
        g.strokeStyle=c;
        g.lineWidth=1/Math.max(rx,ry);
        g.beginPath();
        for (let i=0;i<n;i++) {
          g.moveTo(.98,0);
          g.bezierCurveTo(.8,.33,.15,.23,0,0);
          g.bezierCurveTo(.15,-.23,.8,-.33,.98,0);
          g.rotate(TAU/n);
        }
        g.stroke();
      });
    }
    function fregio(x,y,w,c) {
      const a=w/2;
      for (const d of [-1,1]) {
        linea(x+d*20,y,x+d*a,y,c,1.5);
        linea(x+d*32,y+4,x+d*(a-14),y+4,c,.8);
        rombo(x+d*18,y,3.8,c);
        rombo(x+d*a,y,3,c);
      }
      rombo(x,y,8,c);
      rombo(x,y,3,carta);
    }
    function ruotaAlata(x,y,d) {
      salva(() => {
        g.translate(x,y); g.scale(d,1);
        for (let i=0;i<4;i++) {
          const a=-18+i*9, b=107-i*16;
          tr([13,a, b,a-3, b-10,a+3, 15,a+6],verde);
        }
        disco(0,0,22,carta,inchiostro,3);
        disco(0,0,17,null,verde,1.7);
        for (let i=0;i<8;i++) {
          const a=i*PI/4;
          linea(0,0,16*Math.cos(a),16*Math.sin(a),verde,2.4);
        }
        disco(0,0,6,rosso);
        disco(0,0,2.3,carta);
      });
    }

    g.lineJoin='round';
    g.lineCap='round';

    // Panno della biglietteria.
    rett(0,0,1080,1350,panno);
    opacita(.12,()=>{
      g.beginPath();
      for(let i=-1350;i<1100;i+=7) {
        g.moveTo(i,0); g.lineTo(i+1350,1350);
      }
      g.strokeStyle='#a5bba0'; g.lineWidth=1; g.stroke();
    });
    g.translate(540,675);
    g.rotate(-.009);
    g.translate(-540,-675);

    function sagoma() {
      g.beginPath();
      g.moveTo(46,27);
      g.lineTo(1034,27); g.quadraticCurveTo(1046,27,1046,39);
      g.lineTo(1046,stub-19);
      g.arc(1046,stub,19,-PI/2,-3*PI/2,true);
      g.lineTo(1046,1311); g.quadraticCurveTo(1046,1323,1034,1323);
      g.lineTo(46,1323); g.quadraticCurveTo(34,1323,34,1311);
      g.lineTo(34,stub+19);
      g.arc(34,stub,19,PI/2,-PI/2,true);
      g.lineTo(34,39); g.quadraticCurveTo(34,27,46,27);
      g.closePath();
    }
    for (let i=4;i>=1;i--) salva(()=>{
      g.translate(i*2,i*3);
      sagoma(); g.fillStyle='rgba(0,0,0,.14)'; g.fill();
    });
    sagoma(); g.fillStyle=carta; g.fill();
    g.clip();

    const sfondo=g.createLinearGradient(34,0,1046,0);
    sfondo.addColorStop(0,sera?'#102536':'#d8b784');
    sfondo.addColorStop(.045,carta);
    sfondo.addColorStop(.43,chiaro);
    sfondo.addColorStop(.94,carta);
    sfondo.addColorStop(1,sera?'#0c2232':'#dfc190');
    rett(34,27,1012,1296,sfondo);

    fondino(.15,()=>{
      onde(39,31,1002,1290,verde,7);
    });
    rett(63,57,954,1236,carta);
    opacita(.45,()=>{
      const luce=g.createLinearGradient(0,70,0,1290);
      luce.addColorStop(0,chiaro);
      luce.addColorStop(.5,carta);
      luce.addColorStop(1,chiaro);
      rett(63,57,954,1236,luce);
    });

    // Testata della compagnia.
    fondino(.16,()=>{
      rosetta(540,178,455,103,oro,44);
      rosetta(540,178,422,92,oro,42);
    });
    ruotaAlata(189,84,-1);
    ruotaAlata(891,84,1);
    testo('FERROVIA DEL BUON UMORE',220,57,640,52,36,L,inchiostro);
    linea(222,110,858,110,verde,1.4);
    rombo(212,110,4,rosso);
    rombo(868,110,4,rosso);

    // Paesaggio inciso.
    salva(()=>{
      g.beginPath(); g.rect(62,222,956,261); g.clip();
      // Il cielo nasce trasparente: nessuna giunta sotto la testata.
      const cielo=g.createLinearGradient(0,222,0,473);
      cielo.addColorStop(0,sera?'rgba(52,94,112,0)':'rgba(235,206,152,0)');
      cielo.addColorStop(.25,sera?'rgba(52,94,112,.16)':'rgba(235,206,152,.16)');
      cielo.addColorStop(1,sera?'#345e70':'#ebce98');
      rett(62,222,956,261,cielo);

      if (sera) {
        for(let i=0;i<38;i++) {
          const x=75+caso()*926, y=261+caso()*105;
          stella(x,y,1.5+caso()*2.9,avorio,4,.26);
        }
        disco(148,305,31,avorio);
        disco(160,295,29,carta);
      } else {
        opacita(.65,()=>disco(151,321,42,'#e1a34b'));
        opacita(.4,()=>{
          for(let i=0;i<21;i++) {
            const a=i*TAU/21;
            linea(151+48*Math.cos(a),321+48*Math.sin(a),
                  151+59*Math.cos(a),321+59*Math.sin(a),oro,1.5);
          }
        });
      }

      const monti=[62,362,113,347,158,357,223,323,255,339,
        330,310,388,336,451,316,518,349,610,321,671,341,
        734,312,821,351,920,328,1020,354,1020,481,62,481];
      opacita(.23,()=>tr(monti,verde,verde,2));
      opacita(.56,()=>{
        tr([62,376,121,362,169,375,232,348,285,359,368,328,
          432,352,521,336,636,365,731,334,862,366,1020,339],
          null,verde,2);
        for(let i=0;i<45;i++) {
          const x=65+i*22;
          const y=368+12*Math.sin(i*.54);
          linea(x,y,x+14,y-7,verde,1);
        }
      });
      opacita(.46,()=>{
        tr([62,393,[181,348,322,391],[477,420,643,371],
          [751,351,1020,395],1020,465,62,465],verde);
      });
      function cipresso(x,y,h) {
        linea(x,y,x,y-h*.5,scuro,2.5);
        tr([x,y-h,[x-h*.14,y-h*.6,x-h*.11,y-h*.2],
          [x,y-h*.06,x+h*.1,y-h*.2],[x+h*.14,y-h*.6,x,y-h]],verde);
      }
      for(const [x,h] of [[85,48],[102,65],[202,40],[227,57],
                           [687,48],[722,67],[755,44],[997,53]]) {
        cipresso(x,400,h);
      }
      // Rotaia dritta, traverse viste di testa e massicciata.
      rett(62,464,956,19,sera?'#1d3f4e':'#c9ab74');
      for(let x=70;x<1012;x+=25) {
        rett(x,467,14,10,scuro);
        linea(x+1.5,468.5,x+12.5,468.5,sera?'#4d7f86':'#5d7a62',1.4);
      }
      for(let i=0;i<150;i++) disco(64+caso()*952,478+caso()*4,.8+caso()*1.3,sera?'#4d7f86':'#8f7546');
      rett(62,459,956,6,scuro);
      rett(62,459,956,1.8,avorio);
      rett(62,465,956,1.4,oro);

      // Locomotiva 2'C, tender a carrelli.
      salva(()=>{
        g.translate(v.foto?155:83,459);
        const scala=v.foto?.89:1;
        g.scale(scala,scala);
        const ferro=sera?'#0b202b':'#173736';
        const lamiera=sera?'#245063':'#315c52';
        const riflesso=sera?'#b4d1c6':'#b9c9a2';
        const rame=sera?'#e89b63':'#a4492e';
        const acciaio=sera?'#d8e0cb':'#d9d3ad';

        posti.fumaiolo={...dove(549,-162),k:scala};

        // Pennacchio di vapore.
        opacita(sera?.45:.76,()=>{
          tr([548,-151,[545,-176,524,-168,511,-175],
            [489,-206,463,-186,449,-193],
            [422,-215,396,-196,386,-198],
            [351,-221,316,-207,309,-199],
            [284,-205,272,-196,247,-195],
            [273,-183,306,-187,330,-180],
            [361,-164,370,-184,395,-173],
            [425,-155,445,-169,461,-157],
            [493,-142,509,-157,531,-143],
            548,-134],sera?'#93b7b6':'#fff4d9',verde,1.3);
          tr([533,-158,[498,-179,470,-160,441,-179],
            [414,-195,382,-175,355,-192],
            [337,-201,307,-188,289,-195]],null,verde,1.5);
        });

        function ruota(x,y,r,raggi) {
          disco(x,y,r,ferro,acciaio,2);
          disco(x,y,r-4,null,lamiera,2.5);
          for(let i=0;i<raggi;i++) {
            const a=i*TAU/raggi;
            linea(x,y,x+(r-6)*Math.cos(a),
              y+(r-6)*Math.sin(a),riflesso,r>25?2.5:1.6);
          }
          disco(x,y,r*.24,rame,ferro,1.7);
          disco(x,y,r*.105,acciaio);
        }
        // Tender con carbone e portelli (con la foto no: al suo posto c'è il francobollo).
        if(!v.foto) {
        rett(6,-47,163,13,ferro);
        for(const x of [25,58,112,145]) ruota(x,-17,16,9);
        for(const x of [14,101]) {
          rett(x,-29,55,8,lamiera);
          linea(x+3,-25,x+52,-25,acciaio,1.5);
          for(const d of [11,44]) disco(x+d,-22,4,ferro,riflesso,1);
        }
        tr([13,-96,36,-102,50,-111,69,-105,85,-112,
          100,-106,121,-108,145,-97,159,-88,13,-88],ferro);
        for(let i=0;i<30;i++) {
          disco(25+caso()*119,-96-caso()*7,1+caso()*2,lamiera);
        }
        rett(9,-96,153,51,lamiera);
        bordo(9,-96,153,51,ferro,3);
        rett(6,-99,159,5,ferro);
        bordo(18,-88,135,34,riflesso,1.4);
        for(let x=22;x<157;x+=12) {
          disco(x,-91,1.2,acciaio); disco(x,-50,1.2,acciaio);
        }
        for(const x of [42,126]) rett(x,-95,3,47,ferro);
        linea(62,-71,109,-71,oro,1.5);
        rombo(85,-71,8,oro); rombo(85,-71,4,ferro);
        rett(160,-48,32,8,ferro);
        for(let i=0;i<5;i++) linea(164,-83+i*10,175,-83+i*10,ferro,2);
        linea(164,-90,164,-36,ferro,2);
        linea(175,-90,175,-36,ferro,2);
        }

        // Chassis e ruote motrici.
        rett(183,-66,446,26,ferro);
        rett(192,-47,276,12,rame);
        for(const x of [266,349,432]) ruota(x,-40,39,16);
        for(const x of [526,581]) ruota(x,-22,21,11);
        rett(508,-35,92,9,lamiera);
        linea(510,-31,598,-31,acciaio,1.5);
        disco(526,-30,4,rame); disco(581,-30,4,rame);
        for(const x of [266,349,432]) {
          g.beginPath(); g.arc(x,-40,43,PI*1.1,PI*1.9);
          g.strokeStyle=ferro; g.lineWidth=8; g.stroke();
          g.strokeStyle=riflesso; g.lineWidth=1.5; g.stroke();
        }

        // Cabina rivettata.
        tr([185,-133,279,-133,293,-112,293,-71,
          242,-71,222,-55,185,-55],lamiera,ferro,3);
        tr([176,-135,[222,-150,286,-137],295,-130,
          178,-130],ferro,riflesso,1.3);
        for(const x of [196,237]) {
          tr([x,-90,x,-115,[x+1,-125,x+14,-125],
            [x+28,-125,x+28,-115],x+28,-90],
            sera?'#ffd180':'#e7d6a5',ferro,3);
          linea(x+14,-124,x+14,-90,ferro,2);
        }
        disco(212,-106,6,ferro);
        tr([203,-91,[203,-102,215,-105,221,-91]],ferro);
        rett(191,-84,81,4,ferro);
        bordo(193,-79,38,19,riflesso,1.2);
        for(let i=0;i<7;i++) disco(190+i*13,-128,1.2,acciaio);
        linea(182,-117,182,-66,acciaio,2);
        for(let i=0;i<3;i++) linea(182,-55+i*9,205,-55+i*9,ferro,4);

        // Caldaia, cerchiature e camera a fumo.
        tr([277,-112,[299,-121,323,-120],565,-120,
          [591,-118,599,-104],599,-78,278,-78],lamiera,ferro,3);
        rett(292,-110,271,6,riflesso);
        rett(292,-92,273,10,ferro);
        for(const x of [313,365,421,475,525]) {
          rett(x,-120,6,43,ferro);
          linea(x+1,-118,x+1,-81,acciaio,1.2);
        }
        rett(531,-120,55,44,ferro);
        ovale(585,-98,13,23,ferro,riflesso,2);
        ovale(589,-98,9,17,lamiera,acciaio,1.3);
        disco(592,-98,3,oro);
        linea(584,-98,599,-98,acciaio,2);
        for(let i=0;i<8;i++) disco(535+i*6,-115,1,riflesso);

        // Duomi, valvole di sicurezza e fischio.
        for(const [x,h,w] of [[336,20,29],[407,29,39],[474,19,27]]) {
          tr([x-w/2,-120,x-w/2,-120-h+9,
            [x-w/2,-120-h,x,-120-h],
            [x+w/2,-120-h,x+w/2,-120-h+9],
            x+w/2,-120],ferro,riflesso,1.4);
          rett(x-w/2-3,-124,w+6,5,rame);
          linea(x-w/2+5,-126,x-w/2+5,-120-h+8,oro,2);
        }
        for(const x of [302,310]) {
          rett(x,-137,4,18,oro); rett(x-2,-139,8,4,ferro);
        }
        linea(286,-119,286,-149,oro,3);
        rett(283,-151,6,11,oro);
        tr([535,-119,539,-145,533,-155,565,-155,
          559,-145,564,-119],ferro,riflesso,1.5);
        rett(530,-158,38,6,ferro);
        rett(532,-154,34,2,rame);
        linea(543,-145,541,-123,riflesso,2);
        // Tubazioni e corrimano.
        tr([284,-101,503,-101,[517,-101,517,-89],517,-69],
           null,oro,2.5);
        for(let x=298;x<524;x+=33) linea(x,-105,x,-97,acciaio,1.8);
        tr([290,-84,463,-84,[479,-84,479,-69],504,-69],
           null,acciaio,2);
        rett(178,-75,449,7,ferro);
        rett(180,-75,446,2.5,rame);
        rett(600,-79,28,5,ferro);

        // Cilindri, distribuzione e bielle accoppiate.
        rett(493,-59,51,31,lamiera);
        bordo(493,-59,51,31,ferro,3);
        rett(490,-59,7,32,acciaio);
        rett(541,-59,6,32,acciaio);
        linea(498,-51,540,-51,riflesso,2);
        linea(458,-44,494,-44,acciaio,5);
        rett(451,-51,16,15,ferro);
        bordo(451,-51,16,15,acciaio,2);
        for(const y of [-54,-35]) linea(438,y,491,y,ferro,3);
        function biella(x,y,X,Y,sp) {
          linea(x,y,X,Y,ferro,sp+3);
          linea(x,y,X,Y,acciaio,sp);
          linea(x,y-1,X,Y-1,riflesso,1.3);
          for(const [a,b] of [[x,y],[X,Y]]) {
            disco(a,b,sp*.72,acciaio,ferro,1.5);
            disco(a,b,sp*.31,rame);
          }
        }
        biella(253,-26,336,-26,7);
        biella(336,-26,419,-26,7);
        biella(336,-26,458,-44,9);
        // Contromanovella sfasata di 90°, asta, glifo, leva d'avanzo.
        rett(492,-75,49,14,lamiera);
        bordo(492,-75,49,14,ferro,2.4);
        linea(497,-70,536,-70,riflesso,1.4);
        linea(484,-68,492,-68,acciaio,4);
        linea(336,-26,354,-33,ferro,6);
        linea(336,-26,354,-33,acciaio,3.2);
        biella(354,-33,417,-49,3);
        tr([417,-69,[422,-58,417,-46]],null,ferro,8);
        tr([417,-68,[422,-58,417,-47]],null,acciaio,3.6);
        linea(420,-61,465,-66,ferro,5);
        linea(420,-61,484,-67,acciaio,2.6);
        linea(465,-68,460,-38,ferro,5);
        linea(465,-68,460,-38,acciaio,2.6);

        // Pancone, respingenti, gancio e fanali.
        rett(611,-72,17,42,rame);
        rett(625,-57,21,9,ferro);
        rett(646,-63,6,21,ferro);
        linea(647,-62,647,-44,acciaio,1.7);
        rett(625,-40,12,5,ferro);
        tr([628,-44,[641,-45,641,-35],[638,-31,634,-35]],null,ferro,3.6);
        tr([620,-31,[619,-15,628,-13],[634,-12,633,-18]],null,ferro,3.4);
        disco(633,-18,2.4,rame);
        for(const [x,y,r] of [[612,-89,10],[596,-125,7]]) {
          if(sera) opacita(.18,()=>disco(x,y,r*2.2,'#ffdb85'));
          rett(x-5,y+r,10,7,ferro);
          disco(x,y,r,ferro,acciaio,1.5);
          disco(x+2,y,r*.63,sera?'#ffe5a0':'#f3d795');
          disco(x+3,y-2,r*.24,'#fff6d7');
        }
      });
    });

    testo(v.saluto||'Buongiorno',78,96,924,151,134,P,rosso,400,false,58);

    // Francobollo fotografico a due inchiostri.
    function fotografia(im) {
      const iw=im.naturalWidth||im.videoWidth||im.width;
      const ih=im.naturalHeight||im.videoHeight||im.height;
      if(!iw || !ih) return;
      const w=224,h=160;
      const c=superficie(w,h), F=superficie(270,206);
      if(!c || !F) return;
      const k=c.getContext('2d',{willReadFrequently:true}), f=F.getContext('2d');
      const q=Math.max(w/iw,h/ih);
      try {
        k.imageSmoothingQuality='medium';
        k.drawImage(im,(w-iw*q)/2,(h-ih*q)*(ih/iw>1.6?.49:.58),iw*q,ih*q);
        const img=k.getImageData(0,0,w,h), d=img.data, conta=new Uint32Array(256);
        for(let i=0;i<d.length;i+=4) conta[(d[i]*77+d[i+1]*151+d[i+2]*28)>>8]++;
        const quota=p=>{ let t=0,i=0; while(i<255&&(t+=conta[i])<w*h*p) i++; return i; };
        // Si aprono i toni: dal 2% al 98% tutta la scala, e le ombre un poco più chiare.
        const lo=quota(.02), hi=Math.max(lo+24,quota(.98));
        const medio=Math.min(.95,Math.max(.05,(quota(.5)-lo)/(hi-lo)));
        const gamma=Math.min(1.5,Math.max(.5,Math.log(sera?.42:.55)/Math.log(medio)));
        const a=sera?[16,36,48]:[24,56,52];
        const b=sera?[250,226,172]:[250,229,186];
        for(let i=0;i<d.length;i+=4) {
          const j=i>>2, x=j%w, y=(j/w)|0;
          let l=(((d[i]*77+d[i+1]*151+d[i+2]*28)>>8)-lo)/(hi-lo);
          l=Math.pow(Math.max(0,Math.min(1,l)),gamma);
          l=Math.max(0,Math.min(1,.09+.86*l+((x+y*3)%5-2)*.025));
          for(let m=0;m<3;m++) d[i+m]=a[m]+l*(b[m]-a[m]);
        }
        k.putImageData(img,0,0);
      } catch {
        k.globalCompositeOperation='color';
        k.fillStyle='#777777'; k.fillRect(0,0,w,h);
        k.globalCompositeOperation='multiply';
        k.fillStyle='#f6daa5'; k.fillRect(0,0,w,h);
      }
      // La carta del francobollo su una tela sua: i dentelli sono fori veri, dentro si vede il paesaggio.
      f.fillStyle=sera?'#eadcb4':chiaro;
      f.fillRect(8,8,254,190);
      f.globalCompositeOperation='destination-out';
      f.beginPath();
      for(let i=0;i<=18;i++) for(const y of [8,198]) {
        f.moveTo(8+i*254/18+4.6,y); f.arc(8+i*254/18,y,4.6,0,TAU);
      }
      for(let i=1;i<14;i++) for(const x of [8,262]) {
        f.moveTo(x+4.6,8+i*190/14); f.arc(x,8+i*190/14,4.6,0,TAU);
      }
      f.fill();
      f.globalCompositeOperation='source-over';
      f.strokeStyle=sera?'#a4532f':rosso; f.lineWidth=2; f.strokeRect(17,17,236,172);
      f.drawImage(c,23,23,224,160);
      f.strokeStyle='#183a39'; f.lineWidth=1.5; f.strokeRect(23,23,224,160);
      salva(()=>{
        g.translate(195,360); g.rotate(-.052);
        g.shadowColor='rgba(0,0,0,.38)'; g.shadowBlur=7; g.shadowOffsetX=3; g.shadowOffsetY=5;
        g.drawImage(F,-135,-103);
      });
    }
    if(v.foto) fotografia(v.foto);

    // Timbro datario a tampone.
    salva(()=>{
      g.translate(880,365); g.rotate(.117);
      opacita(.94,()=>disco(0,0,111,carta));
      opacita(.91,()=>{
        disco(0,0,108,null,rosso,5);
        disco(0,0,100,null,rosso,1.8);
        disco(0,0,95,null,rosso,1.2);
        for(let i=0;i<60;i++) {
          const a=i*TAU/60;
          const r=i%5?97:93;
          linea(r*Math.cos(a),r*Math.sin(a),
                101*Math.cos(a),101*Math.sin(a),rosso,1.3);
        }
        etichetta('VALIDO IL',-80,-80,160,36,26,rosso);
        linea(-85,-40,85,-40,rosso,2.7);
        linea(-85,43,85,43,rosso,2.7);
        testo(`${v.giorno} ${v.mese}`,-94,-41,188,51,43,L,rosso,700);
        testo(v.anno,-81,4,162,39,34,M,rosso,700);
        stella(0,68,12,rosso);
        stella(-32,62,6,rosso);
        stella(32,62,6,rosso);
      });
      opacita(.52,()=>{
        for(let i=0;i<95;i++) {
          const t=caso()*TAU,r=93+caso()*18;
          disco(r*Math.cos(t),r*Math.sin(t),.4+caso()*1.5,carta);
        }
      });
    });

    // Quadro delle percorrenze.
    rett(62,483,956,115,carta);
    fondino(.13,()=>{
      onde(895,485,121,111,verde,5);
      onde(64,485,180,111,verde,7);
    });
    linea(62,483,1018,483,inchiostro,3);
    linea(62,489,1018,489,verde,1);
    for(const x of [240,719,899]) {
      linea(x,490,x,598,verde,1.8);
      rombo(x,495,3.5,verde);
    }
    etichetta('DA',70,492,162,31);
    etichetta('DIRETTO A',256,492,449,31);
    etichetta('TRENO DELLE',724,492,171,31);
    etichetta('CLASSE',903,492,111,31);
    testo(v.da||'CASA',70,522,162,72,38,L,inchiostro,700,false,25,2);
    testo(v.a||'UN BEL SORRISO',257,521,448,74,39,L,inchiostro,700,false,28,2);
    testo(v.ora,725,522,169,70,42,M,rosso,700);
    testo(v.classe,906,516,107,76,50,L,rosso,700);
    disco(240,554,13,carta,verde,1.5);
    linea(232,554,247,554,verde,2);
    tr([242,549,248,554,242,559],null,verde,2);

    // Fascia della data.
    const fascia=sera?'#b9d6c5':'#214b45';
    const dataInk=sera?'#102b3b':'#fff1cf';
    rett(62,598,956,68,fascia);
    opacita(.14,()=>onde(63,600,954,64,dataInk,6));
    linea(68,604,1012,604,dataInk,1);
    linea(68,660,1012,660,dataInk,1);
    for(const x of [101,979]) {
      rombo(x,632,10,dataInk); rombo(x,632,5,fascia);
      disco(x-19,632,2.6,dataInk); disco(x+19,632,2.6,dataInk);
    }
    testo(v.data,132,603,816,57,41,L,dataInk,700);

    // Il messaggio occupa tutto lo spazio disponibile.
    const altezza=fineFrase-666;
    fondino(.095,()=>{
      rosetta(540,666+altezza/2,395,altezza*.45,oro,48);
      rosetta(540,666+altezza/2,358,altezza*.40,verde,46);
    });
    const margine=altezza>375?43:28;
    fregio(540,666+margine*.56,249,rosso);
    fregio(540,fineFrase-margine*.65,249,rosso);
    const detto=String(v.frase||'Buon viaggio!'), lunghezza=detto.length;
    const maxFrase=lunghezza<58?72:lunghezza<110?56:47;
    const firmaDetto=v.autore?46:0, spazio=altezza-2*margine-firmaDetto;
    testo(spezza(g,detto,{w:900,h:spazio,max:maxFrase,min:34,passo:1.27}),81,666+margine,918,spazio,maxFrase,L,inchiostro,600,false,34,9);
    if(v.autore) testo(`— ${v.autore}`,98,666+margine+spazio-4,884,firmaDetto+4,34,L,rosso,600,true,28);

    // Notizie lungo la linea.
    if(extra) {
      const y=fineFrase;
      opacita(.09,()=>rett(62,y,956,informazioni,verde));
      linea(64,y,1016,y,verde,2);
      linea(64,y+5,1016,y+5,verde,.9);
      if(entrambi) linea(452,y+14,452,stub-13,verde,1.6);
      const senza=t=>String(t).replace(/^(oggi|domani):\s*/i,''), domani=t=>/^domani:/i.test(t);
      if(v.tempo) {
        const w=entrambi?366:915;
        etichetta(domani(v.tempo)?'DOMANI IN LINEA':'TEMPO IN LINEA',76,y+9,w,31,26,rosso);
        testo(senza(v.tempo),76,y+41,w,informazioni-48,34,
          L,inchiostro,600,false,30,2);
      }
      // Il santo è solo il nome, senza scritte sopra: papà non le vuole. Di sera «Domani: …» è già nella riga.
      if(v.santo) testo(v.santo,entrambi?465:77,y+14,entrambi?539:926,informazioni-24,40,
        L,inchiostro,700,false,30,2);
    }

    // Cedola staccabile.
    const fondo=1293, sh=fondo-stub;
    fondino(.13,()=>{
      onde(690,stub+5,326,sh-5,verde,6);
      rosetta(866,stub+sh/2,143,sh*.46,rosso,32);
    });
    if(nato) {
      const insieme=!!(v.nato&&v.natoRiga);
      etichetta('OGGI NASCEVA  •  VIAGGIA CON NOI',
        77,stub+13,582,36,26,rosso);
      if(v.nato) testo(v.nato,75,stub+49,586,insieme?65:117,
        40,L,inchiostro,700,false,30,2);
      if(v.natoRiga) testo(v.natoRiga,75,stub+(insieme?113:50),
        586,insieme?73:119,32,L,inchiostro,400,false,30,2);
    } else {
      etichetta(v.firma?'IL CAPOTRENO':'BIGLIETTO DI ANDATA E RITORNO',
        79,stub+13,580,36,26,verde);
      testo(v.firma||'Buon viaggio!',80,stub+47,575,88,
        69,P,rosso,400,false,28,String(v.firma||'').length>26?2:1);
    }
    const cx=706, cy=stub+sh/2;
    linea(cx,stub+15,cx,cy-36,verde,1.5);
    linea(cx,cy+36,cx,1287,verde,1.5);
    disco(cx,cy,30,null,verde,1.5);
    disco(cx,cy,25,null,verde,1);
    // Punzone a cuore, con il bordo delle fibre (nel video arriva dopo un secondo).
    function cuore(x,y,r,c) {
      tr([x,y+r,[x-r*1.62,y-r*.02,x-r*.9,y-r*1.25,x,y-r*.38],
        [x+r*.9,y-r*1.25,x+r*1.62,y-r*.02,x,y+r]],c);
    }
    posti.foro={...dove(cx,cy+3),r:21,forma:'cuore'};
    if(v.foro!==false) {
      cuore(cx+1.5,cy+4,22,chiaro);
      cuore(cx,cy+2,21.5,'#06120f');
      cuore(cx+1.4,cy+5,17.5,sera?'#1c5046':panno);
    }

    if(nato && v.firma) {
      testo(v.firma,750,stub+14,257,97,65,P,rosso,400,false,28,v.firma.length>18?2:1);
    }
    const sy=nato&&v.firma?stub+115:stub+sh/2-35;
    rett(753,sy,249,69,carta);
    bordo(753,sy,249,69,rosso,2);
    bordo(757,sy+4,241,61,rosso,.9);
    testo(`Nº ${v.serie}`,763,sy+7,229,55,35,M,rosso,700,false,30);

    // Cornice a filetti e angoli a gradino.
    for(const [x,y,w,h,c,sp] of [
      [47,40,986,1270,verde,1.4],
      [53,46,974,1258,inchiostro,3.5],
      [60,53,960,1244,verde,1.4]
    ]) bordo(x,y,w,h,c,sp);
    for(const x of [60,1020]) for(const y of [53,1297]) {
      salva(()=>{
        g.translate(x,y);
        g.scale(x===60?1:-1,y===53?1:-1);
        tr([0,31,10,31,10,11,31,11,31,0],null,verde,2.5);
        rombo(10,11,5,rosso);
      });
    }

    // Dentellatura e ombra dei piccoli fori.
    linea(56,stub-6,1024,stub-6,verde,1);
    linea(56,stub+6,1024,stub+6,verde,1);
    for(let x=68;x<=1015;x+=22) {
      disco(x,stub+1.5,4.7,chiaro);
      disco(x,stub,4.2,'#0b2824');
      disco(x,stub+1,3.4,panno);
    }

    // Grana deterministica della stampa.
    const tile=forte?null:superficie(192,192);
    if(tile) {
      const k=tile.getContext('2d');
      const im=k.createImageData(192,192), a=im.data;
      for(let i=0;i<a.length;i+=4) {
        const bianco=caso()>.51;
        a[i]=bianco?255:37;
        a[i+1]=bianco?247:30;
        a[i+2]=bianco?219:18;
        a[i+3]=Math.floor(caso()*(sera?13:18));
      }
      k.putImageData(im,0,0);
      const grana=g.createPattern(tile,'repeat');
      if(grana) rett(34,27,1012,1296,grana);
    }
    opacita(.12,()=>{
      g.beginPath();
      for(let i=0;i<460;i++) {
        const x=36+caso()*1009, y=29+caso()*1289;
        g.moveTo(x,y);
        g.lineTo(x+caso()*4,y+caso()*1.7-.85);
      }
      g.strokeStyle=sera?avorio:'#74502d';
      g.lineWidth=.85;
      g.stroke();
    });
    return posti;
  } finally {
    g.restore();
  }
}