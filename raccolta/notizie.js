
// Arena AI: raccolta delle notizie da Google News. Si esegue in una scheda aperta su news.google.com.
// Chi non risponde si richiede una seconda volta. Lo stesso comando ripetuto entro quattro minuti aspetta la raccolta già partita.
{
const g = globalThis, prima = g.__arena_notizie_lavoro;
if (!prima || Date.now() - prima.dalle > 240000) {
  const lavoro = (async () => {
    const azioni = {"A2A.MI":["A2A","",""],"AMP.MI":["Amplifon","",""],"AZM.MI":["Azimut","","Yacht|yacht|Nautic"],"BAMI.MI":["Banco BPM","BPM",""],"BC.MI":["Brunello Cucinelli","Cucinelli",""],"BGN.MI":["Banca Generali","","[Ll]ongevity"],"BMED.MI":["Banca Mediolanum","Mediolanum",""],"BMPS.MI":["Monte dei Paschi","Paschi|Mps|MPS",""],"BPE.MI":["Bper","Bper|BPER",""],"BZU.MI":["Buzzi","",""],"CPR.MI":["Campari","",""],"DIA.MI":["Diasorin","Dia[Ss]orin",""],"ENEL.MI":["Enel","","ex Enel|assume|operai"],"ENI.MI":["Eni","",""],"FBK.MI":["Fineco","Fineco|FinecoBank",""],"FCT.MI":["Fincantieri","","Fondazione"],"G.MI":["Generali","","Banca Generali|[Ll]avori [Gg]enerali|[Ee]lezioni [Gg]enerali"],"HER.MI":["Hera","","Capodanno|rifiuti|[Rr]accolta"],"IG.MI":["Italgas","","[Ee]splosione|Sant|[Ff]uga"],"INW.MI":["Inwit","Inwit|INWIT",""],"IP.MI":["Interpump","",""],"ISP.MI":["Intesa Sanpaolo","Intesa",""],"IVG.MI":["Iveco","",""],"LDO.MI":["Leonardo","","DiCaprio|Di ?Caprio|da Vinci|Caravaggio|Museo|mostra|Pieraccioni|Del Vecchio|Bonucci"],"LTMC.MI":["Lottomatica","",""],"MB.MI":["Mediobanca","",""],"MONC.MI":["Moncler","",""],"NEXI.MI":["Nexi","",""],"PIRC.MI":["Pirelli","","Hangar|[Cc]alendario|MotoGP|Formula|F1|Moto2|campione|ERC|[Rr]ally|fornitore"],"PRY.MI":["Prysmian","",""],"PST.MI":["Poste Italiane","Poste",""],"RACE.MI":["Ferrari","","F1|Formula|Hamilton|Leclerc|Vasseur|G[Pp] |pista|Matteo|Massimo|Mondiale|piloti|Horner|Alonso|Räikkönen|Schumacher|Hypersail|Trento|Giovanni|Lucio|team principal|Caro |rossa di Maranello|SF-"],"REC.MI":["Recordati","",""],"SPM.MI":["Saipem","",""],"SRG.MI":["Snam","",""],"STLAM.MI":["Stellantis","",""],"STMMI.MI":["STMicroelectronics","StM|STM|Stm|STMicroelectronics","STMicro.*DISCOUNT"],"TEN.MI":["Tenaris","",""],"TIT.MI":["Tim","Tim|TIM","Cook|TimVision"],"TRN.MI":["Terna","","Coppia|[Bb]occe|Capacity|capacity"],"UCG.MI":["UniCredit","Uni[Cc]redit",""],"UNI.MI":["Unipol","","Domus|Dome|Arena|Glass|Hall|Pezzali|Forum"]}, ora = Math.floor(Date.now() / 1000), righe = [], errori = new Map();
    const pul = s => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;|&[lg]t;/g, ' ').replace(/[|\s]+/g, ' ').trim();
    const campo = (x, n) => pul((x.match(new RegExp('<' + n + '[^>]*>([\\s\\S]*?)</' + n + '>')) || [])[1]);
    const cerca = async ([s, [nome, filtro, no]]) => {
      try {
        const q = '"' + nome + '" (azioni OR borsa OR titolo OR contratto OR accordo OR conti) when:3d';
        const r = await fetch('/rss/search?q=' + encodeURIComponent(q) + '&hl=it&gl=IT&ceid=IT:it', { signal: AbortSignal.timeout(15000) }), x = await r.text();
        if (!r.ok || !x.includes('<rss')) throw Error(r.ok ? 'pagina senza notizie' : 'HTTP ' + r.status);
        const si = new RegExp('(^|[^A-Za-zÀ-ú])(' + (filtro || nome) + ')($|[^A-Za-zÀ-ú])'), via = no ? new RegExp(no) : null;
        const mie = [];
        for (const i of x.split('<item>').slice(1)) {
          const fonte = campo(i, 'source'), t = Math.floor(Date.parse(campo(i, 'pubDate')) / 1000), link = campo(i, 'link');
          let titolo = campo(i, 'title');
          if (fonte && titolo.endsWith(' - ' + fonte)) titolo = titolo.slice(0, -fonte.length - 3);
          if (mie.length >= 25 || !si.test(titolo) || (via && via.test(titolo)) || !t || ora - t > 72 * 3600 || !link.startsWith('https://')) continue;
          mie.push([s, t, fonte.slice(0, 40), titolo.slice(0, 200), link].join('|'));
        }
        righe.push(...mie);
        errori.delete(s);
      } catch (e) { errori.set(s, pul(e.message).slice(0, 60)); }
    };
    const elenco = Object.entries(azioni);
    const giro = async voci => { for (let i = 0; i < voci.length; i += 7) await Promise.all(voci.slice(i, i + 7).map(cerca)); };
    await giro(elenco);
    if (errori.size) { await new Promise(r => setTimeout(r, 1500)); await giro(elenco.filter(([s]) => errori.has(s))); }
    g.__arena_notizie = ['#NOTIZIE1|' + ora + '|' + elenco.length, ...righe, ...[...errori].map(([s, m]) => '#errore|' + s + '|' + m)].join('\n');
    return g.__arena_notizie + '\n#riempitivo ' + '.'.repeat(90000);
  })();
  g.__arena_notizie_lavoro = Object.assign(lavoro, { dalle: Date.now() });
}
}
