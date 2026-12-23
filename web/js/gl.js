'use strict';
/* Starts the graphics chip and wraps the few WebGL calls the rest uses. */

const $ = (i) => document.getElementById(i),
  cv = $('view'),
  root = document.documentElement;
const fail = (m) => {
  $('why').textContent = m;
  $('fail').hidden = false;
};
const Q = new URLSearchParams(location.search),
  coarse = matchMedia('(pointer:coarse)').matches || Q.has('phone'),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const keep = {
  get(k, d) {
    try {
      return localStorage.getItem('sand.' + k) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('sand.' + k, v);
    } catch {}
  },
};
const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
if (!gl || !gl.getExtension('EXT_color_buffer_float')) {
  fail(
    'This sand needs WebGL 2 with float textures, and this browser doesn’t offer it. A recent Chrome, Safari or Firefox on a phone or computer will run it.',
  );
  throw new Error('no webgl2');
}
gl.getExtension('EXT_float_blend');
gl.getExtension('OES_texture_float_linear');
const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  fail('The graphics chip dropped the page, usually after a long time in the background.');
});
const lo = coarse,
  PW = lo ? 256 : 384,
  PN = PW * PW,
  NE = Math.floor(PN * 0.72),
  ITS = lo ? 560 : 620;
function sh(t, s, n) {
  const o = gl.createShader(t);
  gl.shaderSource(o, s);
  gl.compileShader(o);
  return o;
}
function prog(vs, fs, n) {
  const p = gl.createProgram(),
    a = sh(gl.VERTEX_SHADER, vs),
    b = sh(gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, a);
  gl.attachShader(p, b);
  gl.linkProgram(p);
  return { p, a, b, n, u: null };
}
function ready(o) {
  if (o.u) return;
  if (!gl.getProgramParameter(o.p, gl.LINK_STATUS))
    throw new Error(o.n + ': ' + (gl.getShaderInfoLog(o.a) || '') + (gl.getShaderInfoLog(o.b) || '') + gl.getProgramInfoLog(o.p));
  o.u = {};
  let t = 0;
  const k = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < k; i++) {
    const a = gl.getActiveUniform(o.p, i),
      n = a.name.replace('[0]', '');
    o.u[n] = { l: gl.getUniformLocation(o.p, a.name), t: a.type, s: a.size, k: a.type === gl.SAMPLER_2D ? t++ : 0 };
  }
}
const P = {};
for (const k of [
  'grain',
  'bed',
  'init',
  'volinit',
  'winit',
  'edit',
  'sim',
  'wat',
  'wres',
  'vol',
  'copyh',
  'copys',
  'copyt',
  'backs',
  'backw',
  'resolve',
  'light',
  'read',
  'part',
  'down',
  'up',
  'back',
  'post',
])
  P[k] = prog(QUAD, F[k], k);
P.dep = prog(PV.dep, F.dep, 'dep');
P.psh = prog(PV.psh, F.psh, 'psh');
P.top = prog(VTOP, F.top, 'top');
P.side = prog(VSIDE, F.side, 'side');
P.plane = prog(VPLANE, F.plane, 'plane');
P.plinth = prog(VBOX, F.plinth, 'plinth');
P.glass = prog(VBOX, F.glass, 'glass');
P.ball = prog(VBALL, F.ball, 'ball');
P.grn = prog(VGRN, F.grn, 'grn');
P.watt = prog(VWAT, F.watt, 'watt');
P.wsd = prog(VWSD, F.wsd, 'wsd');
/* values every shader may ask for */
const GLB = { SZ: [1, 1], TV: [128, 128], L: [0, 0, 1], SUN: [1, 1, 1], SKY: [1, 1, 1], BG0: [0, 0, 0], BG1: [0, 0, 0], NIGHT: 0, FL: [0, 0, 9, 0] };
let cur;
function setU(o, n, x) {
  const u = o.u[n];
  if (!u || x === undefined) return;
  switch (u.t) {
    case gl.SAMPLER_2D:
      gl.activeTexture(gl.TEXTURE0 + u.k);
      gl.bindTexture(gl.TEXTURE_2D, x.t);
      gl.uniform1i(u.l, u.k);
      break;
    case gl.FLOAT:
      u.s > 1 ? gl.uniform1fv(u.l, x) : gl.uniform1f(u.l, x);
      break;
    case gl.INT:
      gl.uniform1i(u.l, x);
      break;
    case gl.FLOAT_VEC2:
      gl.uniform2fv(u.l, x);
      break;
    case gl.FLOAT_VEC3:
      gl.uniform3fv(u.l, x);
      break;
    case gl.FLOAT_VEC4:
      gl.uniform4fv(u.l, x);
      break;
    case gl.INT_VEC2:
      gl.uniform2iv(u.l, x);
      break;
    case gl.FLOAT_MAT4:
      gl.uniformMatrix4fv(u.l, false, x);
      break;
  }
}
function use(o, v) {
  ready(o);
  if (cur !== o) {
    gl.useProgram(o.p);
    cur = o;
  }
  for (const n in GLB) setU(o, n, GLB[n]);
  for (const n in v) setU(o, n, v[n]);
}
const FM = {
  f4: [gl.RGBA32F, gl.RGBA, gl.FLOAT],
  f1: [gl.R32F, gl.RED, gl.FLOAT],
  h4: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
  b4: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
};
function tex(w, h, f, lin, mip, rep) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  const m = mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
  gl.texStorage2D(gl.TEXTURE_2D, m, FM[f][0], w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
  const r = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r);
  return { t, w, h };
}
function fbo(...ts) {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  ts.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x.t, 0));
  gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  return { f, w: ts[0].w, h: ts[0].h, t: ts };
}
const vao = gl.createVertexArray();
gl.bindVertexArray(vao);
function to(f, w, h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null);
  gl.viewport(0, 0, f ? f.w : w, f ? f.h : h);
}
function pass(o, f, v) {
  to(f);
  use(o, v);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
