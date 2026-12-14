// Rastren: korten och sidfotens glöd ritas som prickar på <canvas>.
// rita(g, w, h) målar förlagan, prick(r, g, b, x, y) ger [storlek 0–1, färg] för varje prick (x och y är 0–1).
function raster(canvas, cell, rita, prick) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;

  // Förlagan målas i låg upplösning: en pixel per halv cell
  const steg = cell / 2, W = Math.ceil(w / steg) + 2, H = Math.ceil(h / steg) + 2;
  const f = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  f.fillRect(0, 0, W, H);
  f.scale(1 / steg, 1 / steg);
  rita(f, w, h);
  const px = f.getImageData(0, 0, W, H).data;

  // Prickarna samlas per färg, så att varje färg fylls en gång
  const perFarg = {};
  for (let rad = 0; rad < H; rad++) {
    for (let kol = rad % 2; kol < W; kol += 2) {
      const i = (rad * W + kol) * 4, x = kol * steg, y = rad * steg;
      const [storlek, farg] = prick(px[i], px[i + 1], px[i + 2], x / w, y / h);
      if (storlek > .06) (perFarg[farg] ??= []).push([x, y, Math.min(1, storlek) * steg]);
    }
  }

  const skala = Math.min(2, devicePixelRatio), g = canvas.getContext('2d');
  canvas.width = w * skala;
  canvas.height = h * skala;
  g.scale(skala, skala);
  for (const farg in perFarg) {
    g.fillStyle = farg;
    g.beginPath();
    for (const [x, y, r] of perFarg[farg]) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, Math.PI * 2);
    }
    g.fill();
  }
}

function kort(canvas, bild) {
  const stor = canvas.clientHeight > 400;
  raster(canvas, +canvas.dataset.cell, (g, w, h) => {
    const b = Math.min(w * (stor ? .72 : .8), h * (stor ? 1.1 : .95) * bild.width / bild.height);
    const hojd = b * bild.height / bild.width;
    g.drawImage(bild, (w - b) / 2, stor ? h * .12 : (h - hojd) * .12, b, hojd);
  }, (r, g, b) => {
    const ljus = (r * .3 + g * .59 + b * .11) / 255;
    if (r > b * 1.3 && r > 150 && ljus > .5) return [.5 + ljus * .6, '#FD9215']; // tända fönster
    return [ljus ** .8 * 1.6 - .05, ljus > .36 ? '#9ED2D3' : ljus > .2 ? '#4F8A9B' : '#2A6377'];
  });
}

const GLOD = [[84, 24, 10], [168, 52, 10], [226, 104, 12], [253, 146, 21], [255, 178, 92]];
function glodfarg(styrka) {
  const p = Math.round(Math.min(1, styrka) * 16) / 16 * 3.999, i = Math.floor(p);
  return `rgb(${GLOD[i].map((a, n) => Math.round(a + (GLOD[i + 1][n] - a) * (p - i)))})`;
}

function glod(canvas) {
  // Ordet är logotypens konturer, så inget typsnitt behöver laddas
  const namn = document.querySelector('.logo .namn'), ruta = namn.getBBox();
  raster(canvas, canvas.clientWidth < 700 ? 2.5 : 6, (g, w, h) => {
    const skala = .92 * w / ruta.width;
    g.fillStyle = '#fff';
    g.translate(w * .04, h * .84);
    g.scale(skala, skala);
    g.translate(-ruta.x, -ruta.y - ruta.height);
    g.fill(new Path2D(namn.getAttribute('d')));
  }, (r, g, b, x, y) => {
    if (r > 120) return [0]; // ordet stansas ut
    const p = Math.max(0, 1 - Math.hypot((x - .5) * 1.25, (1.12 - y) * 1.02));
    return [Math.min(.92, p ** 1.1 * 1.15), glodfarg(p * 1.05)];
  });
}

// ResizeObserver ritar första gången och varje gång ytan ändrar storlek
for (const canvas of document.querySelectorAll('.card canvas')) {
  const bild = new Image();
  bild.src = canvas.dataset.bild;
  bild.decode().then(() => new ResizeObserver(() => kort(canvas, bild)).observe(canvas));
}
const slut = document.querySelector('.slut');
new ResizeObserver(() => glod(slut)).observe(slut);
