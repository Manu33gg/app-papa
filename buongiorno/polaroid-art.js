// Album fotografico, in coordinate della carta 1080 × 1350.
function albumPage(g) {
  const page = g.createLinearGradient(0, 0, 1080, 1350);
  page.addColorStop(0, '#e8d9bd');
  page.addColorStop(.38, '#f4e9d4');
  page.addColorStop(.86, '#f8efdf');
  page.addColorStop(1, '#e8dcc5');
  g.fillStyle = page;
  g.fillRect(0, 0, 1080, 1350);

  const binding = g.createLinearGradient(0, 0, 100, 0);
  binding.addColorStop(0, '#725b382c');
  binding.addColorStop(.38, '#fffae82b');
  binding.addColorStop(1, '#fff8e400');
  g.fillStyle = binding;
  g.fillRect(0, 0, 100, 1350);
}

// Il bordo irregolare tagliato a mano rimane identico a ogni esportazione.
function fixingTape(g) {
  g.save();
  g.translate(10, -286);
  g.rotate(.097);
  g.beginPath();
  g.moveTo(-109, -22);
  g.lineTo(112, -21);
  for (let i = 0; i < 10; i++) g.lineTo(110 + Math.sin(i * 5.2) * 3, -17 + i * 4.2);
  g.lineTo(-110, 22);
  for (let i = 0; i < 10; i++) g.lineTo(-110 + Math.cos(i * 4.6) * 3, 18 - i * 4.1);
  g.closePath();
  g.shadowColor = '#745d382d';
  g.shadowOffsetY = 2;
  g.shadowBlur = 3;
  g.fillStyle = 'rgba(204, 173, 112, .63)';
  g.fill();
  g.shadowColor = 'transparent';
  g.clip();
  g.strokeStyle = '#fff6db56';
  g.lineWidth = 1;
  g.beginPath();
  for (let i = -124; i < 125; i += 4) {
    g.moveTo(i, -23);
    g.lineTo(i + 16, 23);
  }
  g.stroke();
  g.restore();
}

function oliveLeaf(g, x, y, angle, length, face) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-9, -length * .26, -9, -length * .57, 0, -length);
  g.bezierCurveTo(8, -length * .69, 10, -length * .35, 0, 0);
  g.fillStyle = face;
  g.fill();
  g.strokeStyle = '#d5d5a77d';
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(0, -2);
  g.quadraticCurveTo(-1, -length * .42, 0, -length + 4);
  g.stroke();
  g.restore();
}

function oliveSprig(g) {
  g.save();
  g.translate(914, 785);
  g.rotate(.34);
  g.lineCap = 'round';
  g.shadowOffsetX = 2;
  g.shadowOffsetY = 4;
  g.shadowBlur = 3;
  g.shadowColor = '#5a482c40';
  g.strokeStyle = '#77694a';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-7, -46, 11, -101, 2, -160);
  g.stroke();
  const leaves = [
    [-1, -20, -.86, 45, '#687451'], [0, -39, .87, 47, '#8a916a'],
    [3, -62, -.78, 51, '#79805a'], [5, -81, .73, 47, '#647250'],
    [5, -102, -.63, 45, '#969978'], [5, -119, .55, 39, '#78845e'],
    [4, -138, -.32, 35, '#818c62']
  ];
  for (const leaf of leaves) oliveLeaf(g, ...leaf);
  g.restore();
}

export function drawPolaroidArt(g, { d, c, img, drawScene }) {
  g.save();
  albumPage(g);
  g.save();
  g.translate(531, 478);
  g.rotate(-.048);
  g.shadowColor = '#473b2f48';
  g.shadowBlur = 23;
  g.shadowOffsetX = 5;
  g.shadowOffsetY = 13;
  g.fillStyle = '#fffaf0';
  g.fillRect(-430, -286, 860, 586);
  g.shadowColor = 'transparent';
  g.strokeStyle = '#c9bda973';
  g.lineWidth = 1.6;
  g.strokeRect(-430, -286, 860, 586);

  const x = -405, y = -261, w = 810, h = 452;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  if (img && !/esempio-mattina-c[12]\.jpg$/i.test(c.immagine || '')) {
    const scale = Math.max(w / img.width, h / img.height);
    const photoW = img.width * scale, photoH = img.height * scale;
    g.drawImage(img, x + (w - photoW) / 2, y + (h - photoH) / 2, photoW, photoH);
  } else {
    g.save();
    // Una sola scala preserva il disco solare e le proporzioni del paesaggio.
    g.translate(x, y - 245);
    g.scale(w / 1080, w / 1080);
    drawScene(g, c, img);
    g.restore();
  }

  const patina = g.createRadialGradient(0, -95, 155, 0, -55, 478);
  patina.addColorStop(0, '#fff0d707');
  patina.addColorStop(.7, '#c6a5750a');
  patina.addColorStop(1, '#392c274e');
  g.fillStyle = patina;
  g.fillRect(x, y, w, h);
  g.strokeStyle = '#503e3340';
  g.lineWidth = 4;
  g.strokeRect(x, y, w, h);
  g.restore();

  g.fillStyle = '#3e4740';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'italic 62px "Caveat", "Segoe Print", cursive, "Bradley Hand", Georgia, serif';
  g.fillText(d.saluto, -8, 244, w - 76);
  fixingTape(g);
  g.restore();
  oliveSprig(g);
  g.restore();
}