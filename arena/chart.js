const ns = 'http://www.w3.org/2000/svg';
const activeCharts = new WeakMap();
const percent = new Intl.NumberFormat('it-IT', {
  style: 'percent', maximumFractionDigits: 2, signDisplay: 'exceptZero'
});
const tickNumber = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 3 });
const shortDate = new Intl.DateTimeFormat('it-IT', {day:'numeric', month:'short', timeZone:'UTC'});
const longDate = new Intl.DateTimeFormat('it-IT', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});

function valueOf(raw) {
  if (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function readPoints(curve, capital) {
  const values = new Map();
  if (!Array.isArray(curve)) return values;
  for (const sample of curve) {
    if (!Array.isArray(sample)) continue;
    const [day, raw] = sample;
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const time = Date.parse(day + 'T00:00:00Z');
    const value = valueOf(raw);
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0,10) !== day || value === null) continue;
    const gain = (value / capital - 1) * 100;
    if (Number.isFinite(gain)) values.set(time, gain);
  }
  return new Map([...values].sort((a,b) => a[0] - b[0]));
}

function html(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
}
function svg(tag, attrs, content) {
  const el = document.createElementNS(ns, tag);
  for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (content !== undefined) el.textContent = content;
  return el;
}

function niceStep(span) {
  const raw = span / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  return ([1,2,2.5,5,10].find(factor => unit * factor >= raw) || 10) * unit;
}

function nearest(times, value) {
  let lo = 0, hi = times.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (times[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && value - times[lo - 1] < times[lo] - value ? lo - 1 : lo;
}

export function releaseChart(host){activeCharts.get(host)?.disconnect();activeCharts.delete(host)}
export function renderChart(host, league, players, compact=false) {
  activeCharts.get(host)?.disconnect();
  host.replaceChildren();
  const capital = valueOf(league?.capitale);
  if (capital === null || capital <= 0) {
    host.append(html('p', 'ar-chart-empty', 'Per calcolare il rendimento serve il capitale iniziale della lega.'));
    return;
  }
  const lines = (Array.isArray(players) ? players : []).map((p, index) => ({
    key: p._key ?? String(index), label: p._label || p.nome || 'Giocatore',
    color: p._line || '#d5ddd8', benchmark: !!p._index,
    points: readPoints(p.curva, capital)
  }));
  if (!lines.some(line => line.points.size)) {
    host.append(html('p','ar-chart-empty','Il grafico sarà disponibile quando arriveranno i primi valori giornalieri.'));
    return;
  }
  const days=new Set();for(const line of lines)for(const d of line.points.keys())days.add(d);
  if(days.size<2){host.append(html('p','ar-chart-empty','Una sola data disponibile. La linea apparirà dalla seconda seduta.'));return}
  const wrap = html('div','ar-chart');
  const chart = svg('svg', {
    class:'ar-chart-plot', tabindex:'0', role:'slider', 'aria-label':'Data del confronto dei rendimenti',
    'aria-orientation':'horizontal', 'aria-valuemin':'1',
    'aria-description':'Usa le frecce per leggere i valori alle diverse date. Sono riportati anche nella legenda.'
  });
  const reader = html('div','ar-chart-reader');
  const readLabel = html('span',null,'Rendimenti al ');
  const readDate = html('strong');
  readLabel.append(readDate);
  const instruction = html('span','ar-chart-hint','Tocca un nome per isolarlo');
  reader.append(readLabel, instruction);
  const legend = html('div','ar-chart-legend');
  legend.setAttribute('role','group');
  legend.setAttribute('aria-label','Giocatori del grafico');
  wrap.append(chart, reader, legend);
  host.append(wrap);

  let chosen = null, times = [], currentTime, plot, cursor;
  let visible = lines, pointerDown = false;
  const legendItems = new Map();
  function updateReadings() {
    const x = plot.x(currentTime);
    cursor.replaceChildren();
    cursor.append(svg('line',{
      x1:x, x2:x, y1:plot.top, y2:plot.bottom,
      stroke:'#e7f2ce', 'stroke-opacity':'.48', 'stroke-width':1, 'stroke-dasharray':'3 5'
    }));
    const readings = [];
    for (const line of lines) {
      const reading = line.points.get(currentTime);
      const text = reading === undefined ? '—' : percent.format(reading / 100);
      const button = legendItems.get(line.key);
      button.value.textContent = text;
      button.root.setAttribute('aria-label', line.label + ', ' + (reading === undefined ? 'dato assente' : text));
      if (!visible.includes(line) || reading === undefined) continue;
      readings.push(line.label + ' ' + text);
      cursor.append(svg('circle',{
        cx:x, cy:plot.y(reading), r:line.benchmark ? 4 : 3.6,
        fill:line.color, stroke:'#101c20', 'stroke-width':1.7
      }));
    }
    const label = longDate.format(currentTime);
    readDate.textContent = label;
    chart.setAttribute('aria-valuenow',String(times.indexOf(currentTime) + 1));
    chart.setAttribute('aria-valuetext',label + '. ' + readings.join(', '));
  }

  function paint() {
    visible = lines.filter(line => line.points.size && (chosen === null || line.key === chosen || line.benchmark));
    const timeSet = new Set();
    let low = 0, high = 0;
    for (const line of visible) for (const [time, gain] of line.points) {
      low = Math.min(low, gain);
      high = Math.max(high, gain);
      timeSet.add(time);
    }
    times = [...timeSet].sort((a,b) => a-b);
    if (!times.length) return;
    if (!timeSet.has(currentTime)) currentTime = currentTime === undefined ? times.at(-1) : times[nearest(times,currentTime)];
    if (low === high) { low = -1; high = 1; }
    const step = niceStep(high-low);
    const yMin = Math.floor(low/step) * step;
    const yMax = Math.ceil(high/step) * step;
    const width = Math.max(212, wrap.clientWidth);
    const font = Math.max(12, Math.min(20, parseFloat(getComputedStyle(document.documentElement).fontSize)*.76));
    const height = compact?138:width < 440 ? 228 : 260;
    const labels = [yMin, yMax].map(n=>tickNumber.format(n)+'%');
    const left = Math.max(...labels.map(t=>t.length)) * font * .64 + 9;
    const right = width - 9, top = 14, bottom = height - 31;
    const start = times[0], end = times.at(-1);
    const x = t => start === end ? (left+right)/2 : left + (t-start)/(end-start)*(right-left);
    const y = v => bottom - (v-yMin)/(yMax-yMin)*(bottom-top);
    plot = {x, y, top, bottom, left, right, start, end};
    chart.setAttribute('viewBox','0 0 '+width+' '+height);
    chart.style.height = height + 'px';
    chart.setAttribute('aria-valuemax',String(times.length));
    chart.replaceChildren();
    const grid = svg('g',{'aria-hidden':'true','font-size':font, 'font-family':'inherit',fill:'#b7c8c0'});
    chart.append(grid);
    const tickCount = Math.round((yMax-yMin)/step);
    for (let i=0; i<=tickCount; i++) {
      const value = yMin + i * step;
      const zero = Math.abs(value) < step / 100;
      const at = y(value);
      grid.append(svg('line',{
        x1:left, x2:right, y1:at, y2:at, stroke:zero?'#81968a':'#34474a',
        'stroke-width':zero?1.4:1, 'stroke-dasharray':zero?'none':'2 5'
      }));
      grid.append(svg('text',{x:left-8, y:at, 'text-anchor':'end',dy:'.34em'},tickNumber.format(zero?0:value)+'%'));
    }
    const count = Math.min(times.length, width<480?3:5);
    const xTicks = new Set();
    for (let i = 0; i < count; i++) xTicks.add(times[nearest(times, start+(end-start)*i/Math.max(1,count-1))]);
    let previous = -Infinity;
    for (const t of xTicks) {
      const at = x(t);
      if (t !== end && (at - previous < font*5 || (t !== start && right-at < font*5))) continue;
      const anchor = start === end ? 'middle' : t === start ? 'start' : t === end ? 'end' : 'middle';
      grid.append(svg('text',{x:at, y:height-6, 'text-anchor':anchor},shortDate.format(t)));
      previous = at;
    }
    for (const line of [...visible].sort((a,b)=>a.benchmark-b.benchmark)) {
      let d = '';
      for (const [t,v] of line.points) d += (d?' L':'M') + x(t).toFixed(2) + ' ' + y(v).toFixed(2);
      if (line.points.size === 1) {
        const [t,v] = line.points.entries().next().value;
        chart.append(svg('circle',{cx:x(t), cy:y(v), r:4, fill:line.color}));
      } else {
        const attrs = {d,fill:'none',stroke:line.color,'stroke-width':line.benchmark?3.5:2.4,
          'stroke-linecap':'round','stroke-linejoin':'round'};
        if (line.benchmark) attrs['stroke-dasharray']='7 6';
        chart.append(svg('path',attrs));
      }
    }
    cursor = svg('g',{'aria-hidden':'true','pointer-events':'none'});
    chart.append(cursor);
    updateReadings();
  }

  for (const line of lines) {
    const button = html('button','ar-chart-chip');
    button.type = 'button';
    button.setAttribute('aria-pressed','false');
    button.disabled = !line.points.size;
    button.style.setProperty('--ar-line',line.color);
    const dot = html('span', 'ar-chart-swatch'+(line.benchmark?' ar-chart-dash':''));
    dot.setAttribute('aria-hidden','true');
    const name = html('span','ar-chart-name',line.label);
    const val = html('strong','ar-chart-val','—');
    button.append(dot, name, val);
    legendItems.set(line.key, {root:button,value:val});
    button.addEventListener('click',()=>{
      chosen = chosen === line.key ? null : line.key;
      for (const item of lines) {
        const el = legendItems.get(item.key).root;
        el.setAttribute('aria-pressed',String(item.key === chosen));
        el.classList.toggle('ar-chart-out',chosen !== null && chosen !== item.key && !item.benchmark);
      }
      instruction.textContent = chosen === null ? 'Tocca un nome per isolarlo' : 'Ritocca il nome per rivedere tutti';
      paint();
    });
    legend.append(button);
  }

  function position(event) {
    if (!plot) return;
    const rect = chart.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width * chart.viewBox.baseVal.width;
    const fraction = Math.min(1,Math.max(0,(px-plot.left)/(plot.right-plot.left)));
    const time = times[nearest(times,plot.start+(plot.end-plot.start)*fraction)];
    if (time !== currentTime) {currentTime=time; updateReadings();}
  }
  chart.addEventListener('pointerdown', e => {
    pointerDown=true; chart.setPointerCapture(e.pointerId); position(e);
  });
  chart.addEventListener('pointerup',()=>{pointerDown=false});
  chart.addEventListener('pointercancel',()=>{pointerDown=false});
  chart.addEventListener('pointermove', e=>{if(e.pointerType==='mouse' || pointerDown) position(e)});
  chart.addEventListener('keydown', e => {
    const pos = times.indexOf(currentTime);
    const keys = {ArrowLeft:pos-1, ArrowRight:pos+1, ArrowDown:pos-1, ArrowUp:pos+1, Home:0, End:times.length-1};
    if (!Object.hasOwn(keys,e.key)) return;
    e.preventDefault();
    currentTime=times[Math.max(0,Math.min(times.length-1,keys[e.key]))];
    updateReadings();
  });
  paint();
  let width = wrap.clientWidth;
  const observer = new ResizeObserver(()=>{
    if (wrap.clientWidth !== width) {width=wrap.clientWidth; paint();}
  });
  observer.observe(wrap);
  activeCharts.set(host,observer);
}
