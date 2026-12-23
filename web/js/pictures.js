'use strict';
/* Words, mandalas and photos, turned into sand. */

const css = (c) => `rgb(${c.map((x) => Math.round(x * 255))})`;
function drawWord() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, 1024, 256);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let s = 210;
  const f = () => (x.font = `600 ${s}px "Hanken Grotesk",system-ui,sans-serif`);
  f();
  while (x.measureText(word).width > 960 && s > 40) {
    s -= 6;
    f();
  }
  const w = x.measureText(word).width;
  x.fillText(word, 512, 136);
  upload(stT, c);
  return 0.94 * Math.min(1, (w + 60) / 1024);
}
function mandala() {
  const c = document.createElement('canvas'),
    S = 1024;
  c.width = c.height = S;
  const x = c.getContext('2d'),
    n = [8, 10, 12, 16][Math.floor(Math.random() * 4)],
    pal = [...SANDS].sort(() => Math.random() - 0.5).map((s) => css(s.c));
  let ci = 0;
  const col = () => pal[ci++ % pal.length];
  x.translate(S / 2, S / 2);
  x.fillStyle = col();
  x.beginPath();
  x.arc(0, 0, S * 0.495, 0, 7);
  x.fill();
  for (let R = S * 0.47; R > S * 0.055;) {
    /* the last ring takes exactly the space left around the middle */
    let w = S * rnd(0.055, 0.1);
    if (R - w < S * 0.1) w = R - S * 0.05;
    const k = Math.floor(Math.random() * 5),
      m = n * (R > S * 0.3 ? 2 : 1),
      a = col(),
      b = col();
    x.fillStyle = a;
    x.beginPath();
    x.arc(0, 0, R, 0, 7);
    x.fill();
    for (let i = 0; i < m; i++) {
      x.save();
      x.rotate((i * Math.PI * 2) / m);
      const s = ((R * Math.PI * 2) / m) * 0.46;
      x.fillStyle = b;
      x.beginPath();
      if (k === 0) {
        x.moveTo(-s, -R + w);
        x.quadraticCurveTo(-s * 0.9, -R + w * 0.2, 0, -R + 2);
        x.quadraticCurveTo(s * 0.9, -R + w * 0.2, s, -R + w);
        x.fill();
        x.fillStyle = pal[(ci + 1) % 7];
        x.beginPath();
        x.ellipse(0, -R + w * 0.62, s * 0.34, w * 0.26, 0, 0, 7);
        x.fill();
      } else if (k === 1) {
        x.arc(0, -R + w * 0.5, Math.min(s * 0.8, w * 0.4), 0, 7);
        x.fill();
        x.fillStyle = pal[(ci + 2) % 7];
        x.beginPath();
        x.arc(0, -R + w * 0.5, Math.min(s * 0.4, w * 0.19), 0, 7);
        x.fill();
      } else if (k === 2) {
        x.moveTo(-s, -R + w);
        x.lineTo(0, -R + 3);
        x.lineTo(s, -R + w);
        x.fill();
      } else if (k === 3) {
        x.moveTo(0, -R + 3);
        x.lineTo(s * 0.9, -R + w * 0.5);
        x.lineTo(0, -R + w - 2);
        x.lineTo(-s * 0.9, -R + w * 0.5);
        x.fill();
      } else {
        x.lineWidth = w * 0.15;
        x.strokeStyle = b;
        x.arc(0, -R + w, Math.min(s, w * 0.8), Math.PI, 0);
        x.stroke();
      }
      x.restore();
    }
    x.strokeStyle = pal[(ci + 3) % 7];
    x.lineWidth = 4;
    x.beginPath();
    x.arc(0, 0, R - w, 0, 7);
    x.stroke();
    R -= w;
  }
  x.fillStyle = col();
  x.beginPath();
  x.arc(0, 0, S * 0.05, 0, 7);
  x.fill();
  return c;
}
/* lay an image over the whole tank, its top away from you, then let it rain */
function rainPicture(img) {
  snap();
  const w = img.width || img.naturalWidth,
    h = img.height || img.naturalHeight,
    c = document.createElement('canvas'),
    k = lo ? 640 : 900;
  c.width = Math.round(SX * k);
  c.height = Math.round(SY * k);
  const x = c.getContext('2d'),
    round = img.tagName === 'CANVAS';
  x.fillStyle = css(SANDS[1].c);
  x.fillRect(0, 0, c.width, c.height);
  const q = Math.round((Math.atan2(Fw[1], Fw[0]) - Math.PI / 2) / (Math.PI / 2));
  x.translate(c.width / 2, c.height / 2);
  x.rotate((-q * Math.PI) / 2);
  const side = q & 1,
    cw = side ? c.height : c.width,
    ch = side ? c.width : c.height,
    s = round ? Math.min(cw / w, ch / h) * 0.97 : Math.max(cw / w, ch / h);
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, (-w * s) / 2, (-h * s) / 2, w * s, h * s);
  upload(imT, c);
  pic = { t: 0 };
  smoothT = 1.1;
  wake = 3;
  hint('Shake, wind or water will scatter it', 5000);
}
