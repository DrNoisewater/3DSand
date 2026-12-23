'use strict';
/* Light, from sunrise round to the moon. */

const SKYK = [
  /* t, azimuth, elevation, sun, sky, backdrop centre, backdrop edge, night */
  [0, 197, 9, [5.0, 2.35, 1.1], [0.36, 0.36, 0.46], [0.22, 0.13, 0.13], [0.035, 0.026, 0.04], 0],
  [0.25, 194, 28, [4.9, 3.97, 2.84], [0.31, 0.4, 0.434], [0.105, 0.178, 0.205], [0.018, 0.034, 0.044], 0],
  [0.5, 236, 62, [4.6, 4.3, 3.75], [0.42, 0.52, 0.58], [0.2, 0.3, 0.33], [0.045, 0.075, 0.09], 0],
  [0.7, 322, 17, [5.4, 2.6, 1.05], [0.34, 0.33, 0.42], [0.27, 0.13, 0.09], [0.04, 0.022, 0.035], 0],
  [0.8, 334, 5, [1.5, 0.5, 0.24], [0.16, 0.17, 0.3], [0.1, 0.055, 0.1], [0.014, 0.012, 0.03], 0.35],
  [0.86, 190, 16, [0.08, 0.11, 0.18], [0.04, 0.058, 0.105], [0.018, 0.025, 0.05], [0.004, 0.006, 0.015], 1],
  [1, 204, 38, [0.34, 0.5, 0.86], [0.034, 0.052, 0.1], [0.018, 0.029, 0.058], [0.004, 0.006, 0.015], 1],
];
let light = 0.25;
function setLight(t) {
  light = Math.min(1, Math.max(0, isFinite(t) ? t : 0.25));
  let i = 0;
  while (i < SKYK.length - 2 && light > SKYK[i + 1][0]) i++;
  const a = SKYK[i],
    b = SKYK[i + 1],
    k = (light - a[0]) / (b[0] - a[0]),
    m = (x, y) => (Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * k) : x + (y - x) * k);
  const az = (m(a[1], b[1]) * Math.PI) / 180,
    el = (m(a[2], b[2]) * Math.PI) / 180;
  GLB.L = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
  GLB.SUN = m(a[3], b[3]);
  GLB.SKY = m(a[4], b[4]);
  GLB.BG0 = m(a[5], b[5]);
  GLB.BG1 = m(a[6], b[6]);
  GLB.NIGHT = m(a[7], b[7]);
  wake = Math.max(wake, 0.3);
  dirty = 24;
}
