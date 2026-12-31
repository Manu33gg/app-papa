// Scena disegnata da GPT (gpt-6.3-astra) il 31 dicembre 2026, vincitrice della gara tra le quattro AI.
// Versione 2: rifatta da GPT dopo le osservazioni della giuria. Il disegno è tutto suo. Claude ha aggiunto una riga sola (cercare «Claude:»): quando
// cambia la misura la tessitura del cielo si rifà da capo, altrimenti girando il telefono o abbassando la qualità in TV si vedevano due lune.
// Interfaccia: creaScena({THREE, canvas, dati, opzioni}) → {disegna, ridimensiona, posizioni, distruggi}. Se si cambia questo file:
//   sh strumenti/costruisci_tre.sh  e poi  sh strumenti/costruisci_tv.sh
export function creaScena({ THREE, canvas, dati, opzioni = {} }) {
  // La regata delle stelle — ChatGPT, versione 2
  const T = THREE;
  const calma = !!opzioni.calma;
  const forte = !!opzioni.contrasto;
  const tv = !!opzioni.tv;
  const N = dati.corridori.length;
  const D = Math.max(1, dati.giorni.length);
  const FINE = D - 1;
  const MARE = 0.546;
  const ORIZZONTE = 0.205;
  const TAU = Math.PI * 2;
  const limita = (x, a, b) => Math.max(a, Math.min(b, x));
  const tempo = t => limita(Number.isFinite(t) ? t : 0, 0, FINE);
  const risorse = new Set();

  function conserva(o) {
    risorse.add(o);
    return o;
  }

  function completa(a) {
    let v = 0;
    return Array.from({ length: D }, (_, i) => {
      if (Number.isFinite(a?.[i])) v = a[i];
      return v;
    });
  }

  const acqua = completa(
    !dati.livello || dati.livello === "indice" ? dati.acqua : []
  );
  const simboli = ["claude", "gpt", "gemini", "grok", "squadra", "scimmia"];
  const colori = [0xff8238, 0x21d589, 0x419aff, 0xff559e, 0xb47aff, 0xb27645];
  const usati = new Set(
    dati.corridori.map(c => simboli.indexOf(c.id)).filter(i => i >= 0)
  );

  let massimo = 0;
  const corsie = dati.corridori.map((c, i) => {
    const valori = completa(c.valori);
    const scarti = valori.map((v, j) => {
      const d = v - acqua[j];
      massimo = Math.max(massimo, Math.abs(d));
      return d;
    });
    let simbolo = simboli.indexOf(c.id);
    const noto = simbolo >= 0;
    if (!noto) {
      simbolo = 0;
      while (usati.has(simbolo)) simbolo++;
      usati.add(simbolo);
    }
    const base = new T.Color(colori[simbolo % 6]).convertLinearToSRGB();
    const colore = new T.Color(c.colore ?? colori[simbolo % 6])
      .convertLinearToSRGB();
    if (noto) colore.lerp(base, 0.32);
    const tipo = c.tratto === "punteggiato" ? 2 :
                 c.tratto === "tratteggiato" ? 1 : 0;
    const eventi = (dati.eventi || [])
      .filter(e => e.id === c.id && Number.isFinite(e.giorno))
      .sort((a, b) => a.giorno - b.giorno);
    return {
      id: c.id, fuori: c.fuori === true, scarti, colore, tipo, simbolo,
      corsia: ((i + 0.5) / Math.max(1, N) - 0.5) * 0.91,
      eventi, indice: i, fattore: tipo ? 0.88 : 1,
      attuale: 0, primo: false, segno: 0
    };
  });

  massimo = massimo || 1;

  function valore(c, t) {
    const i = Math.floor(t);
    const f = t - i;
    const k = f * f * (3 - 2 * f);
    const a = c.scarti[i];
    return a + (c.scarti[Math.min(i + 1, FINE)] - a) * k;
  }

  function classifica(t) {
    let migliore = -Infinity, vincitore = null, pari = false;
    for (const c of corsie) {
      c.attuale = valore(c, t);
      c.segno = Math.sign(c.attuale);
      c.primo = false;
      if (c.fuori) continue;
      if (c.attuale > migliore) {
        migliore = c.attuale;
        vincitore = c;
        pari = false;
      } else if (c.attuale === migliore) {
        pari = true;
      }
    }
    if (vincitore && !pari) vincitore.primo = true;
  }

  const renderer = new T.WebGLRenderer({
    canvas, alpha: false, antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false
  });
  renderer.setClearColor(0x060a12, 1);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.enabled = false;

  const scena = new T.Scene();
  const camera = new T.PerspectiveCamera(48, 1, 0.1, 100000);
  const piano = conserva(new T.PlaneGeometry(2, 2));
  const lati = N <= 12 ? 40 : N <= 24 ? 24 : 12;
  const fasce = N <= 12 ? 28 : N <= 24 ? 16 : 8;
  const sfera = conserva(new T.SphereGeometry(1, lati, fasce));

  let W = 412, H = 560, R = 18, scala = 1, focale = 600;
  let distrutta = false;
  const U = {
    misura: { value: new T.Vector2(W, H) },
    raggio: { value: R },
    ora: { value: 0 },
    quiete: { value: calma ? 1 : 0 },
    netto: { value: forte ? 1 : 0 },
    mare: { value: MARE },
    orizzonte: { value: ORIZZONTE },
    numero: { value: Math.max(1, N) }
  };

  const comuni = `
    precision highp float;
    uniform vec2 misura;
    uniform float raggio, ora, quiete, netto, mare, orizzonte, numero;
    float ondaMare(float u) {
      float fase=(u-0.045)*numero/0.91-0.5;
      float nodi=sin(3.14159265*fase);
      float moto=sin(u*14.0+ora*0.68)+0.4*sin(u*29.0-ora*0.47);
      return (1.0-quiete)*min(1.65,misura.y*0.0025)*nodi*moto;
    }
  `;

  function materiale(v, f, extra = {}, modo = "normale") {
    const m = conserva(new T.ShaderMaterial({
      uniforms: { ...U, ...extra },
      vertexShader: comuni + v,
      fragmentShader: comuni + f,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      blending: T.NormalBlending
    }));
    if (modo === "somma") m.blending = T.AdditiveBlending;
    if (modo === "massimo") {
      m.blending = T.CustomBlending;
      m.blendEquation = T.MaxEquation;
      m.blendSrc = T.OneFactor;
      m.blendDst = T.OneFactor;
    }
    if (modo === "premoltiplicato") {
      m.blending = T.CustomBlending;
      m.blendEquation = T.AddEquation;
      m.blendSrc = T.OneFactor;
      m.blendDst = T.OneMinusSrcAlphaFactor;
    }
    return m;
  }

  function oggetto(geo, mat, ordine) {
    const o = new T.Mesh(geo, mat);
    o.frustumCulled = false;
    o.renderOrder = ordine;
    scena.add(o);
    return o;
  }

  function lotto(base, campi, capacita) {
    const g = conserva(new T.InstancedBufferGeometry());
    g.index = base.index;
    for (const [nome, a] of Object.entries(base.attributes)) {
      g.setAttribute(nome, a);
    }
    const attributi = {};
    for (const [nome, n] of Object.entries(campi)) {
      const a = new T.InstancedBufferAttribute(
        new Float32Array(Math.max(1, capacita) * n), n
      );
      a.setUsage(T.DynamicDrawUsage);
      g.setAttribute(nome, a);
      attributi[nome] = a;
    }
    g.instanceCount = 0;
    function aggiorna(k) {
      g.instanceCount = k;
      for (const a of Object.values(attributi)) {
        a.clearUpdateRanges();
        if (k) a.addUpdateRange(0, k * a.itemSize);
        a.needsUpdate = true;
      }
    }
    return { g, ...attributi, aggiorna };
  }

  function superficie(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function tessitura(c) {
    const t = conserva(new T.CanvasTexture(c));
    t.colorSpace = T.NoColorSpace;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.generateMipmaps = true;
    return t;
  }

  function casuale(seme) {
    return () => {
      seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0;
      return seme / 4294967296;
    };
  }

  function alone(g, x, y, r, colore, intensita) {
    const a = g.createRadialGradient(x, y, 0, x, y, r);
    a.addColorStop(0, `rgba(${colore},${intensita})`);
    a.addColorStop(0.33, `rgba(${colore},${intensita * 0.32})`);
    a.addColorStop(1, `rgba(${colore},0)`);
    g.fillStyle = a;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  const cielo = superficie(1, 1);
  const panorama = tessitura(cielo);

  // L'intero panorama viene dipinto soltanto al ridimensionamento.
  function dipingiCielo() {
    const w = W, h = H * ORIZZONTE;
    cielo.width = Math.ceil(limita(w * 1.65, 512, 3072));
    cielo.height = Math.ceil(limita(h * 1.65, 128, 1024));
    const g = cielo.getContext("2d");
    g.setTransform(cielo.width / w, 0, 0, cielo.height / h, 0, 0);
    const rnd = casuale(9102026);
    const unita = Math.max(0.55, Math.min(w / 900, h / 145));
    const sfondo = g.createLinearGradient(0, 0, 0, h);
    sfondo.addColorStop(0, "#050a19");
    sfondo.addColorStop(0.48, "#10243b");
    sfondo.addColorStop(0.71, "#24435a");
    sfondo.addColorStop(0.88, "#65534c");
    sfondo.addColorStop(1, "#b37749");
    g.fillStyle = sfondo;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w * 0.52, h * 0.96);
    g.scale(w / Math.max(1, h) * 0.76, 0.38);
    alone(g, 0, 0, h, "255,169,86", 0.34);
    g.restore();

    for (let i = 0; i < 245; i++) {
      const x = rnd() * w, y = rnd() * h * 0.79;
      const r = (0.25 + rnd() ** 5 * 1.05) * unita;
      g.fillStyle = `rgba(218,237,255,${0.17 + rnd() * 0.59})`;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
      if (i % 23 === 0) alone(g, x, y, r * 6, "169,216,255", 0.35);
    }

    const mx = w * 0.766, my = h * 0.349;
    const mr = Math.min(h * 0.128, w * 0.036);
    alone(g, mx, my, mr * 5, "255,227,170", 0.17);
    alone(g, mx, my, mr * 2.2, "255,232,193", 0.25);
    g.save();
    g.beginPath();
    g.arc(mx, my, mr, 0, TAU);
    g.clip();
    const luna = g.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr);
    luna.addColorStop(0, "#fff5d9");
    luna.addColorStop(1, "#d9bc85");
    g.fillStyle = luna;
    g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    for (let i = 0; i < 44; i++) {
      g.fillStyle = "rgba(142,111,76,0.058)";
      g.beginPath();
      g.arc(mx + (rnd() * 2 - 1) * mr, my + (rnd() * 2 - 1) * mr,
            rnd() * mr * 0.25, 0, TAU);
      g.fill();
    }
    g.restore();

    for (let z = 0; z < 3; z++) {
      let x = -3;
      while (x < w) {
        const bw = Math.max(2, (0.009 + rnd() * 0.028) * w);
        const bh = h * (0.046 + rnd() * 0.145 +
          (z === 1 && rnd() > 0.83 ? 0.19 : 0));
        const y = h - bh - (2 - z) * h * 0.025;
        g.fillStyle = ["#294052", "#13293b", "#091928"][z];
        g.fillRect(x, y, bw + 0.5, h - y);
        if (rnd() > 0.69) g.fillRect(x + bw * 0.2, y - h * 0.018, bw * 0.6, h * 0.02);
        if (bh > h * 0.26) {
          g.fillRect(x + bw * 0.62, y - h * 0.075, unita, h * 0.08);
          alone(g, x + bw * 0.62, y - h * 0.075, 4 * unita, "255,99,67", 0.8);
        }
        const dx = Math.max(2.4, w / 310);
        for (let a = x + dx * 0.6; a < x + bw - 1; a += dx)
          for (let b = y + dx; b < h; b += dx * 1.3) {
            if (rnd() < 0.66) continue;
            g.fillStyle = rnd() > 0.32 ? "rgba(255,209,141,.67)" : "rgba(167,213,239,.5)";
            g.fillRect(a, b, dx * 0.42, dx * 0.55);
          }
        x += bw;
      }
    }

    for (const lato of [0, 1]) {
      g.save();
      if (lato) { g.translate(w, 0); g.scale(-1, 1); }
      const bordo = x => h * (0.695 + 0.29 * Math.sin(x / (w * 0.35) * Math.PI / 2));
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w * 0.35; x += 1.5) g.lineTo(x, bordo(x));
      g.lineTo(w * 0.35, h);
      g.fillStyle = "#071422";
      g.fill();
      for (let i = 0; i < 520; i++) {
        const x = rnd() * w * 0.335;
        const y = bordo(x) + rnd() * (h - bordo(x));
        g.fillStyle = rnd() < 0.72 ? "#e5aa66" : "#b9dff0";
        g.globalAlpha = 0.24 + rnd() * 0.65;
        g.fillRect(x, y, (0.6 + rnd()) * unita, (0.6 + rnd()) * unita);
      }
      g.globalAlpha = 1;
      for (const k of [0.037, 0.145, 0.245]) {
        const x = w * k, y = bordo(x) - h * (0.2 - k * 0.48);
        g.fillStyle = "#0a1520";
        g.fillRect(x - unita, y, 2 * unita, h - y);
        alone(g, x, y, h * 0.19, "255,201,125", 0.28);
        for (let a = -2; a <= 2; a++) {
          const xx = x + a * Math.min(4 * unita, w * 0.003);
          alone(g, xx, y, 7 * unita, "255,221,158", 0.68);
          g.fillStyle = "#ffebc1";
          g.fillRect(xx - unita, y - unita, 2 * unita, 2 * unita);
        }
      }
      g.restore();
    }
    for (let i = 0; i < 185; i++) {
      const x = rnd() * w;
      alone(g, x, h - unita, (2 + rnd() * 4) * unita, "255,194,115", 0.5);
      g.fillStyle = "#ffdda0";
      g.fillRect(x, h - 2 * unita, unita, 1.4 * unita);
    }
    panorama.dispose(); // Claude: three.js non cambia misura a una tessitura già usata, ne aggiorna solo un angolo
    panorama.needsUpdate = true;
  }

  const rnd = casuale(7731);
  const pixel = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < pixel.length; i++) pixel[i] = Math.floor(rnd() * 256);
  const rumore = conserva(new T.DataTexture(pixel, 256, 256, T.RGBAFormat));
  rumore.wrapS = rumore.wrapT = T.RepeatWrapping;
  rumore.magFilter = rumore.minFilter = T.LinearFilter;
  rumore.needsUpdate = true;

  const vertSfondo = `
    varying vec2 vUv;
    void main() {
      vUv=uv;
      gl_Position=vec4(position.xy,0.999,1.0);
    }
  `;

  // Al massimo quattro campionamenti per ramo dello sfondo.
  const fragSfondo = `
    varying vec2 vUv;
    uniform sampler2D cieloTex, neve;
    void main() {
      vec2 uv=vec2(vUv.x,1.0-vUv.y);
      float y=uv.y;
      float asp=misura.x/misura.y;
      float x=(uv.x-0.5)*asp;
      float t=ora;
      float livello=mare+ondaMare(uv.x)/misura.y;
      float q=clamp((y-orizzonte)/max(0.01,livello-orizzonte),0.0,1.0);
      vec3 c;
      if(y<orizzonte) {
        c=texture2D(cieloTex,vec2(uv.x,1.0-y/orizzonte)).rgb;
      } else if(y<livello) {
        float z=1.0/(0.14+q);
        vec2 p=vec2(x*z*0.32,z*0.22);
        vec3 a=texture2D(neve,p+vec2(t*0.004,t*0.002)).rgb;
        vec3 b=texture2D(neve,p*vec2(2.1,3.8)-vec2(t*0.005,t*0.004)).rgb;
        float onda=(a.r-0.5)*0.7+(b.g-0.5)*0.3;
        float forza=mix(1.0,0.55,quiete);
        float rif=clamp(q*1.1+onda*(0.08+q*0.29)*forza,0.0,0.43);
        float u=uv.x+(a.g-0.5)*(0.008+q*0.037)*forza;
        vec3 specchio=texture2D(cieloTex,vec2(u,rif)).rgb;
        c=mix(vec3(0.071,0.163,0.224),vec3(0.026,0.102,0.163),q);
        c+=specchio*(0.63-0.38*q)*(0.48+0.83*b.r)*
           (1.0-smoothstep(0.27,0.66,q));
        c+=vec3(0.045,0.105,0.139)*onda*forza;
        vec2 righe=vec2(uv.x*0.095,y*1.08+t*0.009);
        vec3 n=texture2D(neve,righe).rgb;
        float dx=(uv.x-0.766)*asp+(n.g-0.5)*(0.018+q*0.06);
        float luna=dx/(0.012+0.043*q);
        float strisce=smoothstep(0.48,0.82,n.r*0.68+b.b*0.32);
        float luce=exp(-luna*luna)*strisce*(0.42+0.34*q);
        c+=vec3(0.88,0.72,0.45)*luce;
        float scint=smoothstep(0.84,0.99,b.r)*smoothstep(0.56,0.95,a.g);
        c+=vec3(0.32,0.49,0.56)*scint*forza;
      } else {
        float d=clamp((y-livello)/max(0.01,1.0-livello),0.0,1.0);
        float sx=(x-0.16*d)/(1.0+0.54*d);
        float a=texture2D(neve,vec2(sx*0.076+t*0.0008,d*0.005+0.23)).r;
        float b=texture2D(neve,vec2(sx*0.184-t*0.0007,d*0.009+0.64)).g;
        float f=texture2D(neve,vec2(sx*0.39+t*0.0011,d*0.013+0.43)).b;
        float raggi=pow(max(0.0,a*0.48+b*0.35+f*0.17),2.3);
        float fascia=0.5+0.5*cos(sx*34.0+0.45*sin(t*0.27)+b*2.7);
        c=mix(vec3(0.037,0.208,0.273),vec3(0.018,0.065,0.124),pow(d,0.72));
        c+=vec3(0.105,0.283,0.318)*raggi*exp(-d*1.65);
        c+=vec3(0.018,0.065,0.087)*fascia*exp(-d*1.85);
        vec4 polvere=texture2D(neve,vec2(x*0.77,d*0.39+t*0.0019));
        float scint=smoothstep(0.943,0.997,polvere.a);
        c+=vec3(0.24,0.41,0.49)*scint*(1.0-0.65*d);
        c+=vec3(0.016,0.036,0.048)*polvere.r*(1.0-d);
      }
      float dist=abs(y-livello)*misura.y;
      c+=vec3(0.046,0.174,0.203)*exp(-dist/(4.0+raggio*0.21));
      c*=1.0-0.16*pow(abs(uv.x-0.5)*2.0,3.0);
      c*=1.0-netto*0.17;
      gl_FragColor=vec4(min(c,vec3(0.976)),1.0);
    }
  `;

  oggetto(piano, materiale(vertSfondo, fragSfondo, {
    cieloTex: { value: panorama }, neve: { value: rumore }
  }), 0);

  // La linea viene composta dopo le scie e prima dei globi.
  const vertLinea = `
    varying vec2 vLinea;
    void main() {
      vLinea=vec2(uv.x,position.y*7.0);
      gl_Position=vec4(position.x,1.0-2.0*(mare+vLinea.y/misura.y),0.0,1.0);
    }
  `;
  const fragLinea = `
    varying vec2 vLinea;
    void main() {
      float d=abs(vLinea.y-ondaMare(vLinea.x));
      float a=1.0-smoothstep(0.58+netto*0.65,1.58+netto*0.8,d);
      float b=exp(-d*0.86);
      vec3 c=mix(vec3(0.34,0.86,0.96),vec3(0.945,1.0,1.0),a);
      gl_FragColor=vec4(c,max(a,b*0.56));
    }
  `;
  oggetto(piano, materiale(vertLinea, fragLinea), 5);

  // I segmenti usano MAX. Le giunzioni non sommano mai la luminosità.
  const GIORNI_SCIA = 76;
  const triangoliGlobi = N * sfera.index.count / 3;
  const margine = Math.max(0, 60000 - triangoliGlobi - 4 * N - 4);
  const maxEffetti = Math.min(2048, Math.floor(margine / 8));
  const maxNastri = Math.max(0, Math.floor((margine - 2 * maxEffetti) / 2));
  const suddivisioni = Math.max(1, Math.min(8,
    Math.floor(maxNastri / Math.max(1, N * (GIORNI_SCIA + 2)))));
  const capacita = Math.min(maxNastri,
    N * (Math.min(FINE, GIORNI_SCIA) * suddivisioni + 2));
  const nastri = lotto(piano, {
    origine: 4, destino: 4, tinta: 3, info: 3
  }, capacita);

  const vertNastro = `
    attribute vec4 origine, destino;
    attribute vec3 tinta, info;
    varying vec2 vP, vQ;
    varying vec3 vCol, vDati;
    varying vec4 vStoria;
    void main() {
      vec4 a=projectionMatrix*modelViewMatrix*vec4(origine.xyz,1.0);
      vec4 b=projectionMatrix*modelViewMatrix*vec4(destino.xyz,1.0);
      vec2 p=a.xy/a.w*misura*0.5;
      vec2 q=b.xy/b.w*misura*0.5;
      vec2 delta=q-p;
      float l=length(delta);
      vec2 dir=l>0.0001 ? delta/l : vec2(1.0,0.0);
      vec2 n=vec2(-dir.y,dir.x);
      float m=max(4.0,raggio*0.48)*(1.0+0.28*netto);
      vP=vec2(uv.x*(l+2.0*m)-m,position.y*m);
      gl_Position=vec4((p+dir*vP.x+n*vP.y)*2.0/misura,0.0,1.0);
      vCol=tinta;
      vDati=vec3(l,info.xy);
      vQ=vec2(info.z,info.z*a.w/b.w);
      vStoria=vec4(origine.y*vQ.x,destino.y*vQ.y,origine.w,destino.w);
    }
  `;
  const fragNastro = `
    varying vec2 vP, vQ;
    varying vec3 vCol, vDati;
    varying vec4 vStoria;
    void main() {
      float l=vDati.x;
      float tipo=vDati.y;
      float arco=vDati.z;
      float x=clamp(vP.x,0.0,l);
      float d=length(vec2(vP.x-x,vP.y));
      float op=1.0;
      if(tipo>1.5) {
        float periodo=max(5.8,raggio*0.56);
        float centro=floor((vP.x+arco)/periodo+0.5)*periodo-arco;
        if(centro<0.0 || centro>=l) discard;
        x=centro;
        d=length(vec2(vP.x-centro,vP.y));
        op=0.94;
      } else if(tipo>0.5) {
        float periodo=max(9.0,raggio*1.09);
        float z=mod(arco+x,periodo);
        if(z>periodo*0.61) discard;
        op=0.9;
      }
      float f=clamp(x/max(l,0.0001),0.0,1.0);
      float q=mix(vQ.x,vQ.y,f);
      float scarto=mix(vStoria.x,vStoria.y,f);
      float eta=mix(vStoria.z,vStoria.w,f);
      float sopra=smoothstep(-0.9,0.9,scarto);
      float fine=1.0-smoothstep(55.0,76.0,eta);
      float r=max(0.84,raggio*(0.036+0.087*q))*(1.0+netto*0.41);
      if(tipo>1.5) r*=1.24;
      else if(tipo>0.5) r*=0.86;
      float corpo=1.0-smoothstep(max(0.0,r-0.48),r+0.62,d);
      float cuore=1.0-smoothstep(0.0,r*0.79,d);
      float luce=exp(-d*d/max(0.1,r*r*4.2));
      vec3 freddo=mix(vCol,vec3(0.17,0.49,0.67),0.29);
      vec3 caldo=min(vec3(1.0),vCol*1.17+vec3(0.10,0.075,0.045));
      vec3 col=mix(freddo,caldo,sopra);
      col=mix(col,vec3(1.0,0.94,0.76),cuore*sopra*0.31);
      float energia=mix(0.70,1.0,sopra)*(0.6+0.4*sqrt(q));
      vec3 c=col*(corpo*0.91+luce*0.19)*energia*op*fine;
      if(max(c.r,max(c.g,c.b))<0.012) discard;
      gl_FragColor=vec4(min(c,vec3(0.965)),1.0);
    }
  `;
  oggetto(nastri.g, materiale(vertNastro, fragNastro, {}, "massimo"), 2);

  function aggiornaNastri(t) {
    let k = 0;
    const inizio = Math.max(0, t - GIORNI_SCIA);
    const durata = 6 + 0.9 * Math.min(60, t);
    const primoCampione = Math.ceil(t * suddivisioni) - 1;
    const ultimoCampione = Math.floor(inizio * suddivisioni);
    for (const c of corsie) {
      let px = c.corsia * W, py = c.attuale * scala, pz = 0;
      let sx = px, sy = py - camera.position.y;
      let arco = 0, primaEta = 0, primaQ = 1;
      for (let j = primoCampione; j >= ultimoCampione; j--) {
        if (k >= capacita) break;
        const giorno = Math.max(inizio, j / suddivisioni);
        const eta = t - giorno;
        const u = eta / durata;
        const q = Math.max(0.055, 1 - 0.78 * u / (0.72 + 0.28 * u));
        const distanza = 1 / q - 1;
        const z = -focale * distanza;
        const x = W * (c.corsia * (1 + 0.22 * distanza) +
          distanza * (0.185 * q - 0.04));
        const y = valore(c, giorno) * scala * (1 + 0.28 * (1 - q));
        const ax = x * q, ay = (y - camera.position.y) * q;
        const l = Math.hypot(ax - sx, ay - sy);
        if (l > 0.001) {
          nastri.origine.setXYZW(k, px, py, pz, primaEta);
          nastri.destino.setXYZW(k, x, y, z, eta);
          nastri.tinta.setXYZ(k, c.colore.r, c.colore.g, c.colore.b);
          nastri.info.setXYZ(k, c.tipo, arco, primaQ);
          arco += l;
          k++;
        }
        px = x; py = y; pz = z;
        sx = ax; sy = ay; primaQ = q; primaEta = eta;
        if (giorno <= inizio) break;
      }
    }
    nastri.aggiorna(k);
  }

  // Atlante comune per gli otto simboli e le sei combinazioni di insegne.
  const tavola = superficie(1024, 1024);
  const g = tavola.getContext("2d");

  function cella(i, scalaCella) {
    g.save();
    g.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128);
    g.scale(scalaCella, scalaCella);
    g.lineJoin = g.lineCap = "round";
  }

  function poligono(n, r, interno = 1) {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + TAU * i / n;
      const d = r * (i % 2 ? interno : 1);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
    g.fill();
  }

  for (let i = 0; i < 8; i++) {
    cella(i, 256 / 192);
    g.fillStyle = g.strokeStyle = "#fffdf1";
    g.lineWidth = 19;
    switch (i) {
      case 0: poligono(4, 77); break;
      case 1:
        g.beginPath(); g.arc(0, 0, 48, 0, TAU); g.stroke(); break;
      case 2: poligono(8, 82, 0.39); break;
      case 3: g.translate(0, 9); poligono(3, 78); break;
      case 4:
        g.fillRect(-16, -63, 32, 126); g.fillRect(-63, -16, 126, 32); break;
      case 5: poligono(10, 78, 0.51); break;
      case 6: g.fillRect(-50, -50, 100, 100); break;
      default:
        g.beginPath();
        g.moveTo(-57, -22); g.lineTo(0, 37); g.lineTo(57, -22); g.stroke();
    }
    g.restore();
  }

  const PUNTA = 1.92;
  for (let p = 0; p <= 1; p++) {
    for (let segno = -1; segno <= 1; segno++) {
      cella(8 + p * 3 + segno + 1, 64);
      if (p) {
        g.beginPath();
        g.arc(0, 0, 1.055, Math.PI * 1.12, Math.PI * 1.88);
        g.strokeStyle = "#503412"; g.lineWidth = 0.13; g.stroke();
        g.strokeStyle = "#ffdb80"; g.lineWidth = 0.065; g.stroke();
        g.beginPath();
        g.moveTo(-0.49, -1.035); g.lineTo(-0.65, -1.62);
        g.lineTo(-0.23, -1.40); g.lineTo(0, -1.86);
        g.lineTo(0.23, -1.40); g.lineTo(0.65, -1.62);
        g.lineTo(0.49, -1.035); g.closePath();
        g.strokeStyle = "#32230e"; g.lineWidth = 0.12; g.stroke();
        const oro = g.createLinearGradient(0, -1.86, 0, -1.03);
        oro.addColorStop(0, "#fff0ab");
        oro.addColorStop(0.56, "#ffc54e");
        oro.addColorStop(1, "#c77e20");
        g.fillStyle = oro; g.fill();
        g.strokeStyle = "#ffe8a6"; g.lineWidth = 0.045; g.stroke();
        g.fillStyle = "#fff3c9";
        g.beginPath(); g.arc(0, -1.79, 0.065, 0, TAU); g.fill();
        g.fillStyle = "#9e431e";
        g.beginPath(); g.arc(0, -1.24, 0.075, 0, TAU); g.fill();
      }
      g.translate(0, 1.14);
      g.beginPath();
      if (segno) {
        g.moveTo(0, -0.27 * segno);
        g.lineTo(0.32, 0.19 * segno);
        g.lineTo(-0.32, 0.19 * segno);
        g.closePath();
      } else g.rect(-0.28, -0.075, 0.56, 0.15);
      g.strokeStyle = "#04101b"; g.lineWidth = 0.16; g.stroke();
      g.fillStyle = segno > 0 ? "#45ffad" : segno < 0 ? "#ff686e" : "#edf5fa";
      g.fill();
      g.restore();
    }
  }
  const atlante = tessitura(tavola);
  const campiGlobo = { stato: 4, coloreGlobo: 4, codice: 2 };
  const globi = lotto(sfera, campiGlobo, N);
  const aloni = lotto(piano, campiGlobo, N);
  const insegne = lotto(piano, campiGlobo, N);

  const attributiGlobo = `
    attribute vec4 stato, coloreGlobo;
    attribute vec2 codice;
    vec4 proietta(vec2 delta) {
      return projectionMatrix*modelViewMatrix*vec4(stato.xy+delta,0.0,1.0);
    }
  `;
  const leggiAtlante = `
    uniform sampler2D atlante;
    vec4 tessera(float indice,vec2 st) {
      vec2 cella=vec2(mod(indice,4.0),3.0-floor(indice/4.0));
      return texture2D(atlante,(cella+clamp(st,0.008,0.992))*0.25);
    }
  `;

  const vertLuce = attributiGlobo + `
    varying vec2 vP;
    varying vec4 vCol, vStato;
    varying float vFase;
    void main() {
      vec2 est=vec2(3.4*stato.z,3.4*stato.z+abs(stato.y)*0.5);
      vP=position.xy*est-vec2(0.0,stato.y*0.5);
      vCol=coloreGlobo;
      vStato=stato;
      vFase=codice.y;
      gl_Position=proietta(vP);
    }
  `;

  const fragLuce = `
    varying vec2 vP;
    varying vec4 vCol, vStato;
    varying float vFase;
    uniform sampler2D neve;
    void main() {
      float r=max(0.1,vStato.z);
      float segno=vStato.w;
      vec2 p=vP/r;
      float u=0.5+(vStato.x+vP.x)/misura.x;
      vec2 w=vec2(p.x,(vP.y+vStato.y+ondaMare(u))/r);
      float d=length(p);
      vec3 oro=vec3(1.0,0.62,0.22);
      vec3 tinta=mix(vCol.rgb,oro,0.25+vCol.a*0.16);
      float respiro=1.0+(1.0-quiete)*0.075*sin(ora*1.73+vFase);
      float alone=exp(-d*d*0.54)*respiro;
      vec3 c=tinta*alone*(0.48+vCol.a*0.13);
      c+=oro*exp(-dot(p-vec2(0.0,-0.47),p-vec2(0.0,-0.47))*1.18)*0.15;
      vec3 statoCol=segno>0.0 ? vec3(0.14,0.98,0.58) :
                    (segno<0.0 ? vec3(1.0,0.25,0.30) : vec3(0.69,0.88,0.96));
      float tra=step(0.0,-vP.y*(vP.y+vStato.y));
      float filo=exp(-abs(vP.x)/(0.87+netto*0.46))*tra;
      filo*=smoothstep(0.03,0.24,abs(vStato.y)/r);
      float ellisse=length(vec2(w.x,w.y*4.85));
      float aa=max(0.028,0.8/r);
      float cerchio=1.0-smoothstep(aa,aa*2.25,abs(ellisse-1.11));
      float eco=1.0-smoothstep(aa*0.7,aa*2.0,abs(ellisse-1.57));
      float segnali=max(filo*0.86,max(cerchio*0.87,eco*0.43));
      float dist=abs(w.y);
      float n=texture2D(neve,vec2(w.x*0.017,w.y*0.135+ora*0.012)).r;
      float sx=w.x+(n-0.5)*0.49;
      float spec=exp(-sx*sx/(0.095+dist*0.12))*exp(-dist*0.95);
      float righe=smoothstep(0.24,0.83,n);
      vec3 bagliore=mix(vCol.rgb,vec3(1.0,0.69,0.32),0.44);
      c+=bagliore*spec*(0.10+0.47*righe);
      c*=1.0-smoothstep(2.8,3.38,abs(p.x));
      c*=1.0-smoothstep(2.8,3.38,min(abs(p.y),dist));
      gl_FragColor=vec4(c*(1.0-segnali*0.65)+statoCol*segnali,segnali);
    }
  `;
  oggetto(aloni.g, materiale(vertLuce, fragLuce, {
    neve: { value: rumore }
  }, "premoltiplicato"), 3);

  // Sfere vere, proiezione locale frontale per mantenere il raggio CSS.
  const vertVetro = attributiGlobo + `
    varying vec3 vN;
    varying vec4 vCol;
    varying vec3 vInfo;
    void main() {
      vN=normal;
      vCol=coloreGlobo;
      vInfo=vec3(codice,stato.w);
      vec4 p=proietta(position.xy*stato.z);
      p.z=-position.z*p.w*0.5;
      gl_Position=p;
    }
  `;

  const fragVetro = leggiAtlante + `
    varying vec3 vN;
    varying vec4 vCol;
    varying vec3 vInfo;
    uniform sampler2D cieloTex;
    float macchia(vec2 p,vec2 centro,vec2 scala) {
      vec2 d=(p-centro)/scala;
      return exp(-dot(d,d));
    }
    void main() {
      vec3 n=normalize(vN);
      vec2 p=n.xy;
      float z=clamp(n.z,0.0,1.0);
      float r=length(p);
      float fase=vInfo.y;
      float sotto=1.0-step(0.0,vInfo.z);
      float vivo=(1.0-quiete)*(0.7*sin(ora*2.12+fase)+0.3*sin(ora*3.47+fase));
      vec3 col=vCol.rgb;
      vec3 oro=vec3(1.0,0.64,0.22);
      vec3 luce=normalize(vec3(-0.48,0.78,0.56));
      float diff=max(0.0,dot(n,luce));
      float fres=pow(1.0-z,2.1);
      vec3 riflesso=reflect(vec3(0.0,0.0,-1.0),n);
      vec3 dentro=refract(vec3(0.0,0.0,-1.0),n,0.72);
      vec2 lente=p+dentro.xy*(0.72+0.46*z);
      vec3 base=col*(0.49+0.43*diff+0.29*z);
      base+=vec3(0.012,0.032,0.055)*(1.0+sotto);
      float spessore=exp(-abs(r-0.84)*9.0);
      base+=col*spessore*0.38;
      float bordoScuro=exp(-abs(r-0.924)*32.0);
      base*=1.0-0.39*bordoScuro;
      float braciere=macchia(lente,vec2(0.012*vivo,-0.31),vec2(0.34,0.24));
      float fiamma=macchia(p,vec2(0.025*vivo,-0.643+0.025*vivo),vec2(0.18,0.16));
      float cuore=macchia(p,vec2(0.018*vivo,-0.657),vec2(0.072,0.092));
      base+=mix(col,oro,0.58)*braciere*(0.40+0.055*vivo);
      base+=vec3(1.0,0.64,0.20)*fiamma*(0.60+0.08*vivo);
      base+=vec3(1.0,0.94,0.67)*cuore*0.72;
      float anello=exp(-abs(r-0.79)*23.0)*smoothstep(0.04,0.75,-p.y);
      base+=mix(col,oro,0.41)*anello*0.54;
      vec2 st=vec2(0.5+riflesso.x*0.42,0.32+riflesso.y*0.47);
      vec3 ambiente=texture2D(cieloTex,clamp(st,0.002,0.998)).rgb;
      base+=ambiente*(0.16+0.53*fres)*smoothstep(-0.4,0.65,p.y);
      float rif1=macchia(p,vec2(-0.41,0.61),vec2(0.23,0.105));
      float rif2=macchia(p,vec2(-0.615,0.43),vec2(0.075,0.113));
      float rif3=macchia(p,vec2(0.58,0.48),vec2(0.085,0.165));
      float arco=exp(-abs(r-0.835)*34.0)*smoothstep(0.29,0.73,p.y-p.x*0.4);
      base+=vec3(1.0,0.972,0.88)*(rif1*0.87+rif2*0.58+arco*0.57);
      base+=vec3(0.62,0.86,1.0)*rif3*0.66;
      base+=vec3(0.57,0.83,0.98)*fres*0.88;
      float labbro=smoothstep(0.957,0.995,r);
      base=mix(base,col*0.70+vec3(0.24,0.27,0.29),labbro*0.69);
      vec2 medaglia=(p-vec2(0.0,0.056))*vec2(1.0,1.025);
      float m=length(medaglia);
      float bordo=1.0-smoothstep(0.476,0.506,m);
      vec3 smalto=vec3(0.013,0.034,0.062)+col*(0.095+0.09*max(p.y,0.0));
      smalto+=vec3(0.032,0.046,0.058)*max(p.y,0.0);
      base=mix(base,smalto,bordo);
      base+=mix(col,vec3(0.94,0.82,0.57),0.66)*exp(-abs(m-0.505)*62.0)*0.58;
      float simbolo=tessera(vInfo.x,medaglia/1.065+0.5).a;
      base=mix(base,vec3(1.0,0.987,0.94),simbolo);
      gl_FragColor=vec4(clamp(base,0.0,1.0),1.0);
    }
  `;
  oggetto(globi.g, materiale(vertVetro, fragVetro, {
    atlante: { value: atlante }, cieloTex: { value: panorama }
  }), 6);

  const vertInsegna = attributiGlobo + `
    varying vec2 vUv;
    varying float vIndice;
    void main() {
      vUv=uv;
      vIndice=9.0+3.0*coloreGlobo.a+stato.w;
      gl_Position=proietta(position.xy*2.0*stato.z);
    }
  `;
  const fragInsegna = leggiAtlante + `
    varying vec2 vUv;
    varying float vIndice;
    void main() {
      vec4 c=tessera(vIndice,vUv);
      if(c.a<0.012) discard;
      gl_FragColor=c;
    }
  `;
  oggetto(insegne.g, materiale(vertInsegna, fragInsegna, {
    atlante: { value: atlante }
  }), 7);

  // Un solo lotto per lumi lontani, bollicine e anelli degli eventi.
  const effetti = lotto(piano, {
    centro: 4, aspetto: 4, parametri: 2
  }, maxEffetti);

  const vertEffetto = `
    attribute vec4 centro, aspetto;
    attribute vec2 parametri;
    varying vec2 vP, vParam;
    varying vec4 vAspetto;
    varying float vR;
    void main() {
      vP=position.xy;
      vParam=parametri;
      vAspetto=aspetto;
      vR=centro.z;
      vec2 p=centro.xy+position.xy*centro.zw;
      gl_Position=vec4(p.x*2.0/misura.x,1.0-2.0*mare+p.y*2.0/misura.y,0.0,1.0);
    }
  `;
  const fragEffetto = `
    varying vec2 vP, vParam;
    varying vec4 vAspetto;
    varying float vR;
    void main() {
      float tipo=vParam.x;
      float a=vAspetto.a;
      vec3 col=vAspetto.rgb;
      float d=length(vP);
      if(tipo<0.5) {
        vec2 p=vP;
        float luce=exp(-dot(p*vec2(4.8,7.7),p*vec2(4.8,7.7)));
        float alone=exp(-dot(p,p)*3.9);
        float corpo=(1.0-smoothstep(0.11,0.17,abs(p.x)))*
                    (1.0-smoothstep(0.09,0.15,abs(p.y)));
        float striscia=exp(-p.x*p.x*38.0)*exp(-abs(p.y)*3.7)*step(p.y,0.0);
        float onde=0.48+0.52*sin(p.y*53.0+vParam.y+ora*1.13);
        col=col*(luce*0.78+alone*0.24+striscia*onde*0.58);
        col+=vec3(1.0,0.84,0.46)*corpo*0.6;
      } else if(tipo<1.5) {
        float aa=clamp(0.68/max(vR,0.1),0.045,0.38);
        float bordo=1.0-smoothstep(aa*0.46,aa*1.44,abs(d-0.68));
        vec2 s=(vP-vec2(-0.26,0.36))*4.2;
        float punto=exp(-dot(s,s));
        col=col*(bordo*0.62+punto*0.86+exp(-d*d*3.3)*0.075);
      } else {
        float px=abs(d-0.86)*vR;
        float linea=1.0-smoothstep(0.49+netto*0.28,1.38+netto*0.38,px);
        float alone=exp(-px*0.71);
        col=col*(linea*0.89+alone*0.24);
      }
      gl_FragColor=vec4(col*a,1.0);
    }
  `;
  oggetto(effetti.g, materiale(vertEffetto, fragEffetto, {}, "somma"), 4);

  const casualeLumi = casuale(321033);
  const lumi = Array.from({ length: 28 }, (_, i) => ({
    x: (i + 0.15 + casualeLumi() * 0.7) / 28,
    q: 0.05 + casualeLumi() ** 1.6 * 0.23,
    fase: casualeLumi() * TAU,
    dimensione: 0.68 + casualeLumi() * 0.55
  }));
  const coloriEvento = {
    compra: [0.48, 1, 0.74],
    vendi: [1, 0.55, 0.39],
    sorpasso: [0.69, 0.88, 1],
    primo: [1, 0.79, 0.31],
    sopra: [0.30, 1, 0.66],
    sotto: [1, 0.39, 0.42]
  };

  function aggiornaEffetti(t, s) {
    let k = 0;
    function aggiungi(x, y, rx, ry, rgb, a, tipo, fase = 0) {
      if (k >= maxEffetti || a <= 0.001) return;
      effetti.centro.setXYZW(k, x, y, rx, ry);
      effetti.aspetto.setXYZW(k, rgb[0], rgb[1], rgb[2], a);
      effetti.parametri.setXY(k, tipo, fase);
      k++;
    }

    for (const c of corsie) {
      const x = c.corsia * W, y = c.attuale * scala;
      const r = R * c.fattore;
      let ultimo = -Infinity;
      for (const e of c.eventi) {
        if (e.giorno > t) break;
        const dt = t - e.giorno;
        if (dt >= 0.5 || e.giorno === ultimo) continue;
        ultimo = e.giorno;
        const f = dt * 2;
        const rr = r * (1.12 + 1.62 * (1 - (1 - f) ** 2)) / 0.86;
        const rgb = coloriEvento[e.tipo] || [1, 0.85, 0.56];
        aggiungi(x, y, rr, rr, rgb, 0.91 * (1 - f) ** 1.34, 2);
      }
    }

    const quanti = W < 700 ? 15 : 28;
    for (let i = 0; i < quanti; i++) {
      const l = lumi[Math.floor(i * lumi.length / quanti)];
      const moto = calma ? 0 : Math.sin(s * 0.54 + l.fase);
      const x = (l.x - 0.5) * W + moto * 1.4;
      const y = (MARE - ORIZZONTE) * H * (1 - l.q) + moto * 0.52;
      const r = limita(H * 0.0095, 3.7, 11) * l.dimensione * (0.8 + l.q);
      aggiungi(x, y, r, r * 1.7, [1, 0.57, 0.19],
        0.69 + 0.08 * moto, 0, l.fase);
    }

    for (const c of corsie) {
      if (c.segno >= 0) continue;
      const r = R * c.fattore;
      const x = c.corsia * W, y = c.attuale * scala;
      const profondita = -y;
      const salita = profondita - r * 0.37 - 2;
      if (salita <= 1) continue;
      const numero = Math.min(12, 3 + Math.floor(profondita / Math.max(10, r)));
      for (let i = 0; i < numero; i++) {
        const seme = (c.indice + 1) * 17.23 + i * 7.813;
        const fase = Math.abs(Math.sin(seme) * 725.83) % 1;
        const velocita = 0.16 + 0.08 * (0.5 + 0.5 * Math.sin(seme * 1.7));
        const f = ((s * velocita + fase) % 1 + 1) % 1;
        const lato = i % 2 ? -1 : 1;
        const dx = lato * r * (0.88 + 0.23 * Math.sin(seme + 4.7 * f)) +
          r * f * 0.28 * Math.sin(seme + 7.1 * f);
        const dy = r * 0.37 + f * salita;
        const rr = limita(r * (0.075 + 0.052 * fase), 1.45, 4.2) * (0.85 + f * 0.38);
        const a = 0.67 * Math.min(1, f * 7) * Math.min(1, (1 - f) * 6);
        aggiungi(x + dx, y + dy, rr, rr, [0.45, 0.83, 0.98], a, 1);
      }
    }
    effetti.aggiorna(k);
  }

  function ridimensiona(larghezza, altezza, densita = 1) {
    if (distrutta) return;
    W = Math.max(1, Number.isFinite(larghezza) ? larghezza : 1);
    H = Math.max(1, Number.isFinite(altezza) ? altezza : 1);
    const dpr = limita(Number.isFinite(densita) ? densita : 1, 1, 2);
    renderer.setDrawingBufferSize(W, H, dpr);
    R = Math.min(W * 0.91 / Math.max(1, N) * 0.346,
                 W * 0.049, H * (tv ? 0.048 : 0.036));
    scala = H * (tv ? 0.235 : 0.252) / massimo;
    focale = Math.max(H * 1.12, W * 0.79);
    camera.aspect = W / H;
    camera.fov = 2 * Math.atan(H / (2 * focale)) * 180 / Math.PI;
    camera.far = focale * 1000;
    camera.position.set(0, (MARE - ORIZZONTE) * H, focale);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = 2 * ORIZZONTE - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld(true);
    U.misura.value.set(W, H);
    U.raggio.value = R;
    dipingiCielo();
  }

  function posizioni(t) {
    classifica(tempo(t));
    return corsie.map(c => {
      const x = W * (0.5 + c.corsia);
      const y = H * MARE - c.attuale * scala;
      const raggio = R * c.fattore;
      return {
        id: c.id, x, y,
        alto: y - raggio * (c.primo ? PUNTA : 1),
        raggio,
        visibile: !distrutta && x >= 0 && x <= W && y >= 0 && y <= H
      };
    });
  }

  function disegna(t, s = 0) {
    if (distrutta) return;
    t = tempo(t);
    s = calma || !Number.isFinite(s) ? 0 : s;
    U.ora.value = s;
    classifica(t);
    aggiornaNastri(t);
    aggiornaEffetti(t, s);

    for (const lottoGlobi of [globi, aloni, insegne]) {
      for (const c of corsie) {
        const i = c.indice;
        lottoGlobi.stato.setXYZW(i, c.corsia * W, c.attuale * scala,
          R * c.fattore, c.segno);
        lottoGlobi.coloreGlobo.setXYZW(i, c.colore.r, c.colore.g,
          c.colore.b, c.primo ? 1 : 0);
        lottoGlobi.codice.setXY(i, c.simbolo % 8, i * 2.399963);
      }
      lottoGlobi.aggiorna(N);
    }
    renderer.render(scena, camera);
  }

  function distruggi() {
    if (distrutta) return;
    distrutta = true;
    scena.clear();
    for (const r of risorse) r.dispose();
    risorse.clear();
    renderer.dispose();
    cielo.width = cielo.height = 1;
    tavola.width = tavola.height = 1;
  }

  ridimensiona(canvas.clientWidth || canvas.width || 412,
               canvas.clientHeight || canvas.height || 560, 1);

  return { disegna, ridimensiona, posizioni, distruggi };
}
