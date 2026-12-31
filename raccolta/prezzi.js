
// Arena AI: raccolta dei prezzi da Yahoo Finance. Si esegue in una scheda aperta su query1.finance.yahoo.com (va bene anche query2).
// Chi non risponde si richiede all'altro indirizzo di Yahoo; chi manca ancora resta nel risultato con il motivo.
// Lo stesso comando ripetuto entro quattro minuti non ricomincia da capo: aspetta la raccolta già partita.
{
const g = globalThis, solo = g.__arena_pacchetto_solo, chiave = JSON.stringify(solo || 'tutti'), prima = g.__arena_pacchetto_lavoro;
if (!prima || prima.chiave !== chiave || Date.now() - prima.dalle > 240000) {
  const lavoro = (async () => {
    const completi = solo || ["3BAL.MI", "3BTL.MI", "3DEL.MI", "3GOL.MI", "3GOS.MI", "3ITL.MI", "3ITS.MI", "3NVD.MI", "3OIL.MI", "3OIS.MI", "3USL.MI", "3USS.MI", "BAMI.MI", "BNK.MI", "BTP10.MI", "BZU.MI", "CRUD.MI", "CSNDX.MI", "CSSPX.MI", "DAXLEV.MI", "DFNS.MI", "EIMI.MI", "ENEL.MI", "ENI.MI", "ETFMIB.MI", "FCT.MI", "FTSEMIB.MI", "G.MI", "IBTM.MI", "ISP.MI", "ISPY.MI", "IWQU.MI", "IWVL.MI", "LDO.MI", "LEVMIB.MI", "LQQ.MI", "LTMC.MI", "MEUD.MI", "NEXI.MI", "PHAG.MI", "PRY.MI", "PST.MI", "QQQ3.MI", "RACE.MI", "SGLD.MI", "SJPA.MI", "SMH.MI", "SPM.MI", "SRG.MI", "STLAM.MI", "STMMI.MI", "SWDA.MI", "TDIV.MI", "TEN.MI", "TIT.MI", "UCG.MI", "VHYL.MI", "VWCE.MI", "XAIX.MI", "XDAX.MI", "XDWF.MI", "XDWH.MI", "XDWT.MI", "XEON.MI"], osservati = solo ? [] : ["^STOXX50E", "^GDAXI", "^GSPC", "^NDX", "^N225", "^VIX", "^TNX", "EURUSD=X", "GC=F", "CL=F", "BTC-USD", "INRG.MI", "IWMO.MI", "EM13.MI", "SEGA.MI", "IEAC.MI", "IHYG.MI", "COPA.MI", "MONC.MI", "TRN.MI", "BMPS.MI", "BPE.MI", "UNI.MI", "FBK.MI", "CPR.MI", "A2A.MI", "BC.MI", "AMP.MI", "QQQS.MI", "XBRMIB.MI", "3DES.MI", "3EUL.MI", "3EUS.MI", "3TSL.MI", "XS2L.MI", "XSPS.MI", "3BTS.MI", "AZM.MI", "BGN.MI", "BMED.MI", "DIA.MI", "HER.MI", "IG.MI", "INW.MI", "IP.MI", "IVG.MI", "MB.MI", "PIRC.MI", "REC.MI", "MVOL.MI", "XDEW.MI", "DAPP.MI", "1COIN.MI"], NB = 6, NO = 2, DAL = '2026-12-30';
    const inizio = Date.now(), adesso = Math.floor(inizio / 1000), tutti = [...new Set([...completi, ...osservati])], esiti = new Map();
    const giorno = (t, off) => new Date((t + off) * 1000).toISOString().slice(0, 10);
    const pulito = x => String(x == null ? '' : x).replace(/[|;\n]/g, ' ').slice(0, 48);
    const riga = (s, x) => {
      const m = x.meta, off = m.gmtoffset || 0, q = x.indicators.quote[0], ts = x.timestamp || [];
      const reg = (m.currentTradingPeriod || {}).regular || {}, dur0 = (reg.end || 0) - (reg.start || 0), dur = dur0 >= 3600 && dur0 <= 86400 ? dur0 : 28800;
      const k = m.currency === 'GBp' ? 0.01 : 1, r6 = v => +(v * k).toPrecision(8);
      const lungo = v => v >= 1e12 ? v.toExponential(5) : v;
      const barre = [];
      ts.forEach((t, i) => { const c = q.close[i]; if (c == null || c <= 0) return; barre.push([giorno(t, off), t, r6(q.open[i] || c), r6(c), q.volume[i] || 0, adesso >= t + dur + 1800 ? 1 : 0]); });
      if (!barre.length) throw Object.assign(Error('nessun prezzo'), { certo: 1 });
      const ch = barre.map(b => b[3]), n = ch.length, v = g => n > g && ch[n - 1 - g] ? +(ch[n - 1] / ch[n - 1 - g] - 1).toFixed(5) : '';
      const mx = Math.max(...ch.slice(-252)), vol = barre.slice(-20).map(b => b[4]).filter(Boolean);
      const ferme = barre.filter(b => b[5]).slice(-21), passi = ferme.slice(1).map((b, i) => Math.abs(b[3] / ferme[i][3] - 1)).filter(x => x < 0.6);
      const medio = passi.length >= 5 ? +(passi.reduce((a, b) => a + b, 0) / passi.length * 100).toFixed(2) : '';
      const stat = [barre[n - 1][0], ch[n - 1], v(1), v(5), v(21), v(63), +(ch[n - 1] / mx - 1).toFixed(5), lungo(vol.length ? Math.round(vol.reduce((a, b) => a + b, 0) / vol.length * ch[n - 1]) : 0), medio];
      // le ultime NB barre; dopo una sosta lunga, tutte quelle dall'ultima seduta in archivio in poi (più una): così non restano buchi
      const tenute = barre.slice(completi.includes(s) ? -Math.max(NB, DAL ? barre.filter(b => b[0] >= DAL).length + 1 : 0) : -NO), dal = tenute[0][0], ev = x.events || {};
      const div = Object.values(ev.dividends || {}).map(d => [giorno(d.date, off), +(d.amount * k).toPrecision(8)]).filter(d => d[0] >= dal);
      const fraz = Object.values(ev.splits || {}).map(d => [giorno(d.date, off), d.numerator, d.denominator]).filter(d => d[0] >= dal);
      return [s, pulito(m.longName || m.shortName || s), m.currency === 'GBp' ? 'GBP' : (m.currency || ''), (m.instrumentType || '').toUpperCase(), pulito(m.exchangeName), dur,
        stat.join(','), tenute.map(b => [b[0], b[1], b[2], b[3], lungo(b[4]), b[5]].join(',')).join(';'), div.map(d => d.join(',')).join(';'), fraz.map(d => d.join(',')).join(';')].join('|');
    };
    const chiedi = async (s, da) => {
      const r = await fetch(da + '/v8/finance/chart/' + encodeURIComponent(s) + '?range=1y&interval=1d&events=div%2Csplits', { signal: AbortSignal.timeout(10000) });
      let j;
      try { j = await r.json(); } catch { throw Error('HTTP ' + r.status); }
      const x = j.chart && j.chart.result && j.chart.result[0];
      if (!x) throw Object.assign(Error((j.chart && j.chart.error && (j.chart.error.description || j.chart.error.code)) || 'non trovato'), { certo: 1 });
      return riga(s, x);
    };
    // «certo»: è Yahoo a dire che quel simbolo non c'è. Gli altri errori sono di rete: dopo cinque di fila è inutile insistere con le domande.
    const giro = async (elenco, da) => {
      let fila = 0;
      for (const s of elenco) {
        if (fila >= 5 || Date.now() - inizio > 120000) { if (!esiti.has(s)) esiti.set(s, '!' + s + '|errore: Yahoo non risponde'); continue; }
        try { esiti.set(s, await chiedi(s, da)); fila = 0; }
        catch (e) { esiti.set(s, '!' + s + '|' + (e.certo ? '' : 'errore: ') + pulito(e.message)); fila = e.certo ? 0 : fila + 1; }
      }
    };
    await giro(tutti, '');
    for (const da of ['https://query' + (location.host.startsWith('query2') ? 1 : 2) + '.finance.yahoo.com', '']) {
      const mancano = tutti.filter(s => esiti.get(s)[0] === '!');
      if (!mancano.length) break;
      await new Promise(r => setTimeout(r, 1500));
      await giro(mancano, da);
    }
    g.__arena_pacchetto = ['#ARENA1|' + adesso + '|' + tutti.length, ...tutti.map(s => esiti.get(s))].join('\n');
    return g.__arena_pacchetto + '\n#riempitivo ' + '.'.repeat(90000);
  })();
  g.__arena_pacchetto_lavoro = Object.assign(lavoro, { chiave, dalle: Date.now() });
}
delete g.__arena_pacchetto_solo;
}
