'use strict';
/* The tank itself: its sizes, starting landscapes, stones and undo. */

const GS = lo ? 1024 : 2048,
  grT = tex(GS, GS, 'b4', 1, 1, 1);
if (aniso) {
  gl.bindTexture(gl.TEXTURE_2D, grT.t);
  gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, lo ? 4 : 8);
}
const GRAINSCALE = 4.6; /* 112 grains per tile: a grain is about 2 thousandths of a tank unit */
const TANKS = { small: [1, 1], large: [1.2, 1.9], huge: [1.6, 2.5] };
const swap2 = (a) => {
    a.reverse();
  },
  two = (f) => [f(), f()];
const mesh = gl.createBuffer();
const pt = two(() => fbo(tex(PW, PW, 'f4'), tex(PW, PW, 'f4'), tex(PW, PW, 'b4'))),
  stT = { t: gl.createTexture() },
  imT = { t: gl.createTexture() };
let N,
  SX = 1,
  SY = 1,
  D,
  M,
  Gx,
  Gy,
  G,
  bedF,
  bedT,
  st,
  wa,
  wrF,
  prevF,
  prevV,
  depF,
  volF,
  resF,
  ltF,
  psF,
  rdF,
  snaps = [],
  made = [],
  tank = 'large';
const own = (f) => {
  made.push(f);
  return f;
};
function drop(f) {
  f.t.forEach((x) => gl.deleteTexture(x.t));
  gl.deleteFramebuffer(f.f);
}
/* the long side runs away from you on a tall screen and across on a wide one */
function buildTank(name) {
  tank = TANKS[name] ? name : 'large';
  made.forEach(drop);
  made = [];
  snaps.forEach((s) => s.f.forEach(drop));
  snaps = [];
  rdBuf.forEach((r) => {
    gl.deleteBuffer(r.b);
    gl.deleteSync(r.s);
  });
  rdBuf = [];
  let [a, b] = TANKS[tank];
  if (innerWidth > innerHeight * 1.05) [a, b] = [b, a];
  const cells = +Q.get('cells') || (lo ? 270000 : 620000);
  N = Math.min(lo ? 400 : 560, Math.floor(Math.sqrt(cells / (a * b))));
  D = [Math.round(a * N), Math.round(b * N)];
  SX = D[0] / N;
  SY = D[1] / N;
  GLB.SZ = [SX, SY];
  GLB.TV = [Math.ceil(SX * 104), Math.ceil(SY * 104)];
  const [w, h] = D,
    T = (f, l, m) => tex(w, h, f, l, m);
  bedF = own(fbo(T('h4', 1)));
  bedT = bedF.t[0];
  st = two(() => own(fbo(T('f4'), T('h4', 1), T('h4'))));
  wa = two(() => own(fbo(T('f4'))));
  wrF = own(fbo(T('h4', 1)));
  prevF = own(fbo(T('f1')));
  prevV = own(fbo(T('f1')));
  depF = own(fbo(T('h4'), T('h4')));
  volF = two(() => own(fbo(tex(GLB.TV[0] * 8, GLB.TV[1] * 8, 'b4', 1))));
  resF = own(fbo(T('h4', 1, 1)));
  ltF = own(fbo(T('b4', 1)));
  psF = own(fbo(tex(Math.round(SX * 240), Math.round(SY * 240), 'h4', 1)));
  Gx = Math.round(SX * 104);
  Gy = Math.round(SY * 104);
  rdF = own(fbo(tex(Gx, Gy, 'f4')));
  G = new Float32Array(Gx * Gy * 4);
  const q = Math.min(N, Math.sqrt((lo ? 130000 : 420000) / (SX * SY)));
  M = [Math.round(SX * q), Math.round(SY * q)];
  const ix = new Uint32Array(M[0] * M[1] * 6);
  let k = 0;
  for (let j = 0; j < M[1]; j++)
    for (let i = 0; i < M[0]; i++) {
      const a = j * (M[0] + 1) + i,
        b = a + 1,
        c = a + M[0] + 1,
        d = c + 1;
      ix[k++] = a;
      ix[k++] = b;
      ix[k++] = c;
      ix[k++] = b;
      ix[k++] = d;
      ix[k++] = c;
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  frameTank();
}

const SCENES = {
  dunes: ['Dunes', 0],
  flat: ['Flat', 1],
  volcano: ['Volcano', 2],
  river: ['River', 3],
  island: ['Island', 4],
  zen: ['Zen garden', 5],
};
const holes = new Float32Array(16),
  balls = [],
  ballU = new Float32Array(32),
  ballV = new Float32Array(24),
  ballQ = new Float32Array(32),
  ballK = new Float32Array(8);
let stamps = [],
  rocks = [],
  wet = 0,
  spring = [0, 0, 0.05, 0],
  scene = 'dunes',
  wake = 3,
  warm = 40,
  bedDirty = 1,
  unrock = null,
  pic = null,
  boom = null,
  smoothT = 0;
const zero = (f) => {
  to(f);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
};
function rockU() {
  const a = new Float32Array(40),
    b = new Float32Array(20);
  rocks.forEach((r, i) => {
    a.set([r.x, r.y, r.r, r.s], i * 4);
    b.set([r.b, r.g], i * 2);
  });
  return { uRock: a, uRb: b, uRn: rocks.length };
}
function makeBed() {
  pass(P.bed, bedF, { uN: N, ...rockU() });
  bedDirty = 0;
}
function setScene(k) {
  scene = SCENES[k] ? k : 'dunes';
  const id = SCENES[scene][1];
  holes.fill(0);
  balls.length = 0;
  stamps = [];
  rocks = [];
  mixClock = 0;
  wake = 3;
  warm = 40;
  pic = null;
  boom = null;
  wet = 0;
  spring = [0, 0, 0.05, 0];
  heldBall = null;
  act = null;
  smoothT = 0;
  if (id === 5)
    [
      [0.3, 0.7, 0.085, 0.12],
      [0.7, 0.6, 0.062, 0.47],
      [0.52, 0.24, 0.074, 0.83],
    ].forEach(([x, y, r, s]) => rocks.push({ x: x * SX, y: y * SY, r, s, b: 0.14, g: 1 }));
  const v = SY >= SX,
    at = (s, o = 0) => {
      const w = 0.17 * Math.sin(s * 8.5 + 0.6) + 0.05 * Math.sin(s * 17) + o;
      return v ? [SX / 2 + w, (1 - s) * SY] : [s * SX, SY / 2 + w];
    };
  pass(P.init, st[0], { uN: N, uPal: PAL, uScene: id, ...rockU() });
  makeBed();
  pass(P.volinit, volF[0], { uPal: PAL, uScene: id, ...rockU() });
  pass(P.copyh, prevF, { uS: st[0].t[0] });
  pass(P.copyh, prevV, { uS: st[0].t[0] });
  for (const f of [...pt, depF, ...wa, wrF]) zero(f);
  if (id === 4) {
    pass(P.winit, wa[0], { uS: st[0].t[0], uLev: 0.118 });
    wet = 6;
  }
  if (id === 3) {
    const a = at(0.045),
      b = at(0.955);
    spring = [a[0], a[1], 0.045, 1.0];
    holes.set([b[0], b[1], 0.017, 1], 0);
    wet = 6;
  }
  pass(P.read, rdF, { uS: st[0].t[0], uW: wa[0].t[0], uD: D, uGd: [Gx, Gy], uN: N, uWet: wet });
  gl.readPixels(0, 0, Gx, Gy, gl.RGBA, gl.FLOAT, G);
  sums();
}
function boot() {
  const f = fbo(grT);
  pass(P.grain, f, { uSz: GS });
  gl.bindTexture(gl.TEXTURE_2D, grT.t);
  gl.generateMipmap(gl.TEXTURE_2D);
  for (const x of [stT, imT]) {
    gl.bindTexture(gl.TEXTURE_2D, x.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  setLight(+keep.get('light', 0.25));
  buildTank(keep.get('tank', 'large'));
  setScene('dunes');
}
/* put a canvas into a texture, right way up */
function upload(x, c) {
  gl.bindTexture(gl.TEXTURE_2D, x.t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  for (const [a, b] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, a, b);
}

const DEEP = lo ? 3 : 6;
function snap() {
  let s =
    snaps.length >= DEEP
      ? snaps.shift()
      : { f: [fbo(tex(D[0], D[1], 'f4'), tex(D[0], D[1], 'h4')), fbo(tex(GLB.TV[0] * 8, GLB.TV[1] * 8, 'b4', 1))] };
  pass(P.copys, s.f[0], { uS: st[0].t[0], uC: st[0].t[1], uW: wa[0].t[0] });
  pass(P.copyt, s.f[1], { uT: volF[0].t[0] });
  s.j = {
    balls: balls.filter((b) => !b.held && !b.auto && b.k !== 2).map((b) => ({ ...b, cr: null })),
    rocks: rocks.map((r) => ({ ...r, g: 1 })),
    holes: [...holes],
    spring: [...spring],
    wet,
  };
  snaps.push(s);
  undoState();
}
function undo() {
  const s = snaps.pop();
  if (!s) return;
  pass(P.backs, st[0], { uS: s.f[0].t[0], uC: s.f[0].t[1] });
  pass(P.backw, wa[0], { uC: s.f[0].t[1] });
  pass(P.copyt, volF[0], { uT: s.f[1].t[0] });
  pass(P.copyh, prevF, { uS: st[0].t[0] });
  pass(P.copyh, prevV, { uS: st[0].t[0] });
  const j = s.j;
  s.f.forEach(drop);
  balls.length = 0;
  balls.push(...j.balls);
  rocks = j.rocks;
  holes.set(j.holes);
  spring = j.spring;
  wet = j.wet;
  stamps = [];
  pic = null;
  boom = null;
  heldBall = null;
  act = null;
  bedDirty = 1;
  for (const f of [...pt, depF]) zero(f);
  wake = 2;
  warm = 6;
  undoState();
}
