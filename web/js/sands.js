'use strict';
/* The sand colours. All of them are real beaches. */

const SANDS = [
  ['Sahara, Morocco', [214, 173, 118]],
  ['Whitehaven, Australia', [243, 236, 222]],
  ['Punaluʻu, Hawaiʻi', [46, 43, 46]],
  ['Pfeiffer, California', [146, 92, 142]],
  ['Papakōlea, Hawaiʻi', [128, 134, 62]],
  ['Harbour Island, Bahamas', [238, 170, 150]],
  ['Kaihalulu, Maui', [152, 58, 36]],
].map(([n, c]) => ({ n, c: c.map((x) => x / 255) }));
const PAL = new Float32Array(24);
SANDS.forEach((s, i) => PAL.set(s.c, i * 3));
const MIX = [6, 1, 3, 0, 5, 2, 4];
let sand = 7,
  mixClock = 0;
const curCol = () => SANDS[sand < 7 ? sand : MIX[Math.floor(mixClock / 1.5) % 7]].c;
