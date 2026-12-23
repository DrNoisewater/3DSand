'use strict';
/* Launches grains, and reads the sand heights back from the graphics chip (a frame or two late). */

let emits = [],
  ring = 0;
const acc = {};
/* surf: 1 start on the sand, 2 anywhere on the sand, 3 anywhere overhead.  col: a colour, nothing for the sand's own, 'pic' for the picture's */
function emit(k, o) {
  const n = Math.min(Math.floor((acc[k] || 0) + o.n), NE >> 1);
  acc[k] = (acc[k] || 0) + o.n - n;
  if (acc[k] > 1) acc[k] = 0;
  if (n < 1 || emits.length > 7) return;
  const b = o.b || o.a;
  emits.push({
    i: [ring, n],
    a: [...o.a, o.rad || 0],
    b: [...b, o.surf || 0],
    v: [...(o.vel || [0, 0, 0]), o.spread || 0],
    r: [o.radial || 0, o.up || 0, o.vol || 0, o.kind || 0],
    c: o.col === 'pic' ? [0, 0, 0, 2] : o.col ? [...o.col, 0] : [0, 0, 0, 1],
  });
  ring = (ring + n) % NE;
  wake = Math.max(wake, 2.5);
}

let rdBuf = [],
  flowSum = 0,
  wetSum = 0,
  watSum = 0;
function smp(x, y, c) {
  x = Math.min(Math.max((x / SX) * Gx - 0.5, 0), Gx - 1.01);
  y = Math.min(Math.max((y / SY) * Gy - 0.5, 0), Gy - 1.01);
  const i = x | 0,
    j = y | 0,
    u = x - i,
    v = y - j,
    k = (j * Gx + i) * 4 + c,
    w = Gx * 4;
  return (G[k] * (1 - u) + G[k + 4] * u) * (1 - v) + (G[k + w] * (1 - u) + G[k + w + 4] * u) * v;
}
const hAt = (x, y) => smp(x, y, 0),
  dAt = (x, y) => smp(x, y, 3);
function ringH(x, y, r, o) {
  let s = 0,
    gx = 0,
    gy = 0;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      c = Math.cos(a),
      q = Math.sin(a),
      h = hAt(x + c * r, y + q * r);
    s += h;
    gx += h * c;
    gy += h * q;
  }
  if (o) {
    o.gx = gx / 6 / r;
    o.gy = gy / 6 / r;
  }
  return s / 12;
}
function sums() {
  let f = 0,
    w = 0,
    d = 0;
  for (let i = 0; i < G.length; i += 4) {
    f += Math.min(G[i + 1], 4);
    w += G[i + 2] > 0.02 ? 1 : 0;
    d += G[i + 3] > 0.0002 ? 1 : 0;
  }
  flowSum = f;
  wetSum = w;
  watSum = d;
}
function readStart() {
  if (rdBuf.length > 2) return;
  pass(P.read, rdF, { uS: st[0].t[0], uW: wa[0].t[0], uD: D, uGd: [Gx, Gy], uN: N, uWet: wet });
  const b = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, G.byteLength, gl.STREAM_READ);
  gl.readPixels(0, 0, Gx, Gy, gl.RGBA, gl.FLOAT, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  rdBuf.push({ b, s: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) });
  gl.flush();
}
function readPoll() {
  while (rdBuf.length) {
    const r = rdBuf[0],
      q = gl.clientWaitSync(r.s, 0, 0);
    if (q !== gl.ALREADY_SIGNALED && q !== gl.CONDITION_SATISFIED) return;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, r.b);
    gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, G);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteBuffer(r.b);
    gl.deleteSync(r.s);
    rdBuf.shift();
    sums();
    if (flowSum > 6) wake = Math.max(wake, 0.6);
    if (watSum > 2) {
      wet = Math.max(wet, 2);
      wake = Math.max(wake, 0.5);
    }
  }
}
