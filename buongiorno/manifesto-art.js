const width = 1080;
const height = 1350;
const stock = [252, 245, 225];
const fallback = ['#F6C28B', '#E07A5F', '#3D405B', '#FDF4E3'];

function pigment(value, index) {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : fallback[index];
  return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
}

function mix(a, b, weight) {
  return a.map((channel, index) => Math.round(channel + (b[index] - channel) * weight));
}

function lightness(rgb) {
  return rgb[0] * 0.213 + rgb[1] * 0.715 + rgb[2] * 0.072;
}

function color(rgb, alpha = 1) {
  return 'rgba(' + rgb.join(',') + ',' + alpha + ')';
}

function wash(g, x, y, radius, pigment, opacity) {
  const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color(pigment, opacity));
  gradient.addColorStop(1, color(pigment, 0));
  g.fillStyle = gradient;
  g.fillRect(0, 0, width, height);
}

// Una doppia impressione del sole e il retino restano uguali a ogni esportazione.
function sun(g, x, y, radius, ochre, red, ivory) {
  g.fillStyle = color(ochre);
  g.beginPath();
  g.arc(x + 4, y - 3, radius, 0, 2 * Math.PI);
  g.fill();

  g.save();
  g.beginPath();
  g.arc(x, y, radius, 0, 2 * Math.PI);
  g.clip();
  g.fillStyle = color(red);
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  g.fillStyle = color(ivory, 0.5);
  for (let row = 0; row < 31; row++) {
    for (let col = 0; col < 35; col++) {
      const px = x - radius + col * 8 + (row % 2) * 4;
      const py = y - radius + row * 8;
      const dot = 0.7 + 1.15 * col / 35;
      g.fillRect(px, py, dot, dot);
    }
  }
  g.restore();
}

// Le arcate sono riserve di carta ritagliate nella stessa lastra del viadotto.
function viaduct(g, blue) {
  const bridge = new Path2D();
  bridge.moveTo(77, 476);
  bridge.lineTo(498, 502);
  bridge.lineTo(498, 590);
  bridge.lineTo(77, 590);
  bridge.closePath();
  for (let i = 0; i < 6; i++) {
    const x = 89 + i * 69;
    const top = 496 + i * 4;
    bridge.moveTo(x, 595);
    bridge.lineTo(x, top + 23);
    bridge.bezierCurveTo(x, top - 7, x + 47, top - 7, x + 47, top + 23);
    bridge.lineTo(x + 47, 595);
    bridge.closePath();
  }
  g.fillStyle = color(blue);
  g.fill(bridge, 'evenodd');
}

export function drawManifestoArt(g, palette = fallback) {
  const inks = fallback.map((value, i) => pigment(palette?.[i] || value, i));
  const sorted = [...inks].sort((a, b) => lightness(a) - lightness(b));
  const ivory = mix(stock, sorted[3], 0.24);
  const blue = mix(sorted[0], [32, 52, 48], 0.35);
  const ochre = mix(inks[0], [234, 176, 89], 0.24);
  const red = mix(inks[1], [213, 100, 64], 0.32);

  g.save();
  g.fillStyle = color(ivory);
  g.fillRect(0, 0, width, height);
  wash(g, 1060, 42, 1100, ochre, 0.33);
  wash(g, 20, 1170, 880, sorted[0], 0.11);
  wash(g, 1050, 910, 630, red, 0.14);

  g.save();
  g.beginPath();
  g.rect(77, 342, 926, 247);
  g.clip();
  sun(g, 755, 466, 115, ochre, red, ivory);

  const distant = new Path2D();
  distant.moveTo(73, 589);
  distant.bezierCurveTo(250, 467, 414, 468, 589, 510);
  distant.bezierCurveTo(755, 553, 835, 483, 1008, 413);
  distant.lineTo(1008, 600);
  distant.lineTo(73, 600);
  distant.closePath();
  g.fillStyle = color(mix(ochre, ivory, 0.12));
  g.fill(distant);

  const terraces = new Path2D();
  terraces.moveTo(163, 598);
  terraces.bezierCurveTo(490, 581, 757, 483, 1008, 450);
  terraces.lineTo(1008, 600);
  terraces.closePath();
  g.fillStyle = color(mix(blue, ivory, 0.25));
  g.fill(terraces);
  g.save();
  g.clip(terraces);
  g.strokeStyle = color(ivory, 0.7);
  g.lineWidth = 2.4;
  for (let k = 0; k < 18; k++) {
    const offset = k * 9;
    g.beginPath();
    g.moveTo(156, 603 + offset);
    g.bezierCurveTo(462, 595 + offset, 831, 480 + offset * 1.3, 1018, 459 + offset);
    g.stroke();
  }
  g.restore();
  viaduct(g, blue);
  g.restore();

  // Tre tacche di registro riprendono gli inchiostri della stampa.
  [ochre, red, blue].forEach((ink, i) => {
    g.fillStyle = color(ink);
    g.fillRect(927 + i * 27, 1295, 23, 7);
  });
  g.restore();
}