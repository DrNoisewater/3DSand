'use strict';
/* The camera, and working out where a finger or the mouse is pointing. */

const TBL = -0.05,
  AZ = -1.44;
const cam = { az: AZ, el: 0.86, z: 1, tx: 0.5, ty: 0.5, tz: 0.13, az2: AZ, el2: 0.86, z2: 1, shake: 0 };
let VP = new Float32Array(16),
  eye = [0, 0, 0],
  R = [1, 0, 0],
  U = [0, 0, 1],
  Fw = [0, 1, 0],
  foc = 5,
  focP = null,
  fv = 1,
  asp = 1,
  shift = 0,
  dist = 5,
  base = 5,
  base2 = 5,
  shift2 = 0;
let W = 1,
  H = 1,
  scale = 1,
  tilt = [0, 0];
const maxDpr = +Q.get('dpr') || 2;
function basis(a, e) {
  const ce = Math.cos(e),
    se = Math.sin(e),
    F = [-Math.cos(a) * ce, -Math.sin(a) * ce, -se],
    l = Math.hypot(F[0], F[1]),
    r = [F[1] / l, -F[0] / l, 0];
  return [F, r, [r[1] * F[2] - r[2] * F[1], r[2] * F[0] - r[0] * F[2], r[0] * F[1] - r[1] * F[0]]];
}
/* stand as close as the whole tank allows, between the title and the tools */
function frameTank() {
  const w = cv.clientWidth || innerWidth,
    h = cv.clientHeight || innerHeight;
  if (!w || !h) return;
  const a = w / h,
    tall = a < 0.9;
  cam.home = [tall ? AZ : -1.32, tall ? 0.86 : 0.62];
  const v = 1 / Math.tan((tall ? 0.5 : 0.44) / 2);
  const bare = document.body.classList.contains('bare'),
    top = 1 - (2 * (bare ? 8 : tall ? 66 : 30)) / h,
    bot = -1 + (2 * (bare ? 8 : tall ? 128 : 98)) / h,
    [F, r, u] = basis(...cam.home),
    T = [SX / 2, SY / 2, 0.13];
  let lo_ = 1,
    hi = 40,
    mid = 0;
  for (let i = 0; i < 26; i++) {
    const d = (lo_ + hi) / 2,
      e = T.map((x, j) => x - F[j] * d);
    let mx = 0,
      y0 = 9,
      y1 = -9;
    for (let c = 0; c < 8; c++) {
      const p = [(c & 1) * SX, ((c >> 1) & 1) * SY, c & 4 ? 0.46 : TBL].map((x, j) => x - e[j]),
        q = p[0] * F[0] + p[1] * F[1] + p[2] * F[2],
        X = (((p[0] * r[0] + p[1] * r[1]) / q) * v) / a,
        Y = ((p[0] * u[0] + p[1] * u[1] + p[2] * u[2]) / q) * v;
      mx = Math.max(mx, Math.abs(X));
      y0 = Math.min(y0, Y);
      y1 = Math.max(y1, Y);
    }
    if (mx <= 0.985 && y1 - y0 <= top - bot) {
      hi = d;
      mid = (top + bot - y0 - y1) / 2;
    } else lo_ = d;
  }
  base2 = hi;
  shift2 = mid;
}
function camera(t) {
  cam.az += (cam.az2 - cam.az) * 0.16;
  cam.el += (cam.el2 - cam.el) * 0.16;
  cam.z += (cam.z2 - cam.z) * 0.16;
  base += (base2 - base) * 0.12;
  shift += (shift2 - shift) * 0.12;
  asp = W / H;
  const tall = asp < 0.9;
  fv = 1 / Math.tan((tall ? 0.5 : 0.44) / 2);
  dist = base / cam.z;
  let a = cam.az,
    e = cam.el;
  if (cam.shake > 0 && !calm) {
    a += Math.sin(t * 61) * 0.012 * cam.shake;
    e += Math.sin(t * 73 + 1) * 0.008 * cam.shake;
  }
  [Fw, R, U] = basis(a, e);
  const T = [cam.tx, cam.ty, cam.tz];
  let off = Fw.map((x) => -x * dist);
  const tl = Math.hypot(...tilt);
  if (tl > 1e-3) {
    /* tipping the tank is turning the room the other way */ const x = -tilt[1] / tl,
      y = tilt[0] / tl,
      g = -Math.atan(tl) * 0.62,
      c = Math.cos(g),
      s = Math.sin(g),
      rot = (v) => {
        const d = (x * v[0] + y * v[1]) * (1 - c);
        return [v[0] * c + y * v[2] * s + x * d, v[1] * c - x * v[2] * s + y * d, v[2] * c + (x * v[1] - y * v[0]) * s];
      };
    Fw = rot(Fw);
    R = rot(R);
    U = rot(U);
    off = rot(off);
  }
  eye = T.map((x, i) => x + off[i]);
  const n = Math.max(0.05, dist - 2.2),
    f = dist + 11,
    A = (f + n) / (n - f),
    B = (2 * f * n) / (n - f),
    fx = fv / asp,
    d = (v) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2],
    r = d(R),
    u = d(U),
    w = d(Fw);
  for (let i = 0; i < 3; i++) {
    VP[i * 4] = R[i] * fx;
    VP[i * 4 + 1] = U[i] * fv + shift * Fw[i];
    VP[i * 4 + 2] = -Fw[i] * A;
    VP[i * 4 + 3] = Fw[i];
  }
  VP[12] = -r * fx;
  VP[13] = -u * fv - shift * w;
  VP[14] = w * A + B;
  VP[15] = -w;
}
function ray(px, py) {
  const b = cv.getBoundingClientRect(),
    x = ((px - b.left) / b.width) * 2 - 1,
    y = 1 - ((py - b.top) / b.height) * 2;
  const d = Fw.map((f, i) => f + (R[i] * x * asp) / fv + (U[i] * (y - shift)) / fv),
    l = Math.hypot(...d);
  return d.map((v) => v / l);
}
/* where a finger lands: on the sand, or inside the tank above it */
function pick(px, py) {
  const d = ray(px, py);
  let a = 0,
    b = 99;
  const l = [0, 0, TBL],
    h = [SX, SY, 0.62];
  for (let i = 0; i < 3; i++) {
    let p = (l[i] - eye[i]) / d[i],
      q = (h[i] - eye[i]) / d[i];
    if (p > q) [p, q] = [q, p];
    a = Math.max(a, p);
    b = Math.min(b, q);
  }
  if (a >= b) return null;
  for (let t = a; t < b; t += 0.006) {
    const x = eye[0] + d[0] * t,
      y = eye[1] + d[1] * t,
      z = eye[2] + d[2] * t;
    if (z <= hAt(x, y)) return { x, y, z, t };
  }
  const q = clampIn([eye[0] + d[0] * b, eye[1] + d[1] * b], 0.04);
  return { x: q[0], y: q[1], z: hAt(...q), t: b, air: 1 };
}
