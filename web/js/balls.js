'use strict';
/* Steel balls, beach balls, the drawing marble and meteors. Balls sink by Katsuragi and Durian's impact law: a depth term plus speed squared. */

const GR = 5.2,
  rg = {},
  KIND = [
    { sink: 0.3, drag: 1.1, roll: 1, b: 0 },
    { sink: 0.05, drag: 0.1, roll: 0.16, b: 0.62 },
  ];
function spin(b, h) {
  const v = Math.hypot(b.vx, b.vy);
  if (v < 0.004) return;
  const a = (v * h) / b.r / 2,
    s = Math.sin(a),
    x = (-b.vy / v) * s,
    y = (b.vx / v) * s,
    w = Math.cos(a),
    [X, Y, Z, W_] = b.q;
  b.q = [w * X + x * W_ + y * Z, w * Y + y * W_ - x * Z, w * Z + x * Y - y * X, w * W_ - x * X - y * Y];
}
function ballStep(dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    if (b.auto) {
      const o = b.auto;
      o.t += dt / o.p.T;
      if (o.t >= 1) {
        delete b.auto;
        b.vx = b.vy = b.vz = 0;
        continue;
      }
      const q = o.p.f(o.t),
        x = o.x + q[0] * o.R,
        y = o.y + q[1] * o.R,
        k = 1 - Math.exp(-dt * 30);
      b.vx = ((x - b.x) * k) / dt;
      b.vy = ((y - b.y) * k) / dt;
      b.x += (x - b.x) * k;
      b.y += (y - b.y) * k;
      const lv = ringH(b.x, b.y, 0.05);
      b.lv = b.lv === undefined ? lv : b.lv + (lv - b.lv) * Math.min(1, dt * 6);
      b.z = b.lv + b.r - 0.017;
      wake = Math.max(wake, 1);
      slide = Math.max(slide, 0.1);
    }
    if (b.k === 2) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      wake = Math.max(wake, 2);
      const g = [b.x, b.y, b.z];
      emit('m1', { n: 2600 * dt, a: g, rad: b.r * 0.8, vel: [b.vx * 0.12, b.vy * 0.12, 0.1], spread: 0.5, kind: 3, col: [1, 0.42, 0.1] });
      emit('m2', { n: 150 * dt, a: g, rad: b.r * 0.6, vel: [b.vx * 0.1, b.vy * 0.1, 0.05], spread: 0.15, kind: 1, col: [0.3, 0.26, 0.24] });
      if (b.z - b.r * 0.4 < hAt(b.x, b.y) || b.z < 0.02) {
        balls.splice(i, 1);
        if (b.x > 0 && b.x < SX && b.y > 0 && b.y < SY) blast(b);
      }
    }
  }
  for (let s = 0; s < 4; s++) {
    const h = dt / 4;
    for (const b of balls) {
      if (b.held || b.auto || b.k === 2) continue;
      const K = KIND[b.k];
      b.vz -= GR * h;
      b.vx -= tilt0()[0] * GR * h;
      b.vy -= tilt0()[1] * GR * h;
      const lv = ringH(b.x, b.y, b.r * (b.k ? 0.7 : 1.15), rg),
        pen = lv - (b.z - b.r),
        dw = wet > 0 ? dAt(b.x, b.y) : 0;
      if (dw > 0.004) {
        const sub = Math.min(2 * b.r, Math.max(0, lv + dw - (b.z - b.r))) / (2 * b.r);
        if (sub > 0) {
          if (!b.w && b.vz < -0.5) {
            emit('sp', {
              n: 700 * (b.r / 0.055),
              a: [b.x, b.y, lv + dw + 0.01],
              rad: b.r * 0.9,
              radial: -b.vz * 0.45,
              up: -b.vz * 0.9,
              spread: 0.25,
              kind: 2,
              vol: -1e-9,
              col: [1, 1, 1],
            });
            splash(Math.min(1, -b.vz * 0.5));
          }
          b.w = 1;
          if (b.k === 1) {
            b.vz += GR * 5.2 * sub * h;
            b.vz *= Math.exp(-7 * sub * h);
            b.vx *= Math.exp(-1.1 * sub * h);
            b.vy *= Math.exp(-1.1 * sub * h);
          } else {
            b.vz *= Math.exp(-3 * sub * h);
          }
        } else b.w = 0;
      }
      if (pen > 0) {
        const k = Math.min(1.4, pen / b.r);
        if (!b.c && b.vz < -0.45) {
          if (b.k === 1) {
            thud(0.25 * Math.min(1, -b.vz), 190);
            if (!dw || dw < 0.01)
              emit('bb', {
                n: 260 * Math.min(1, -b.vz * 0.5),
                a: [b.x, b.y, 0],
                rad: b.r * 0.6,
                surf: 1,
                radial: -b.vz * 0.35,
                up: -b.vz * 0.25,
                spread: 0.15,
              });
            b.vz = -b.vz * K.b;
            b.z = Math.max(b.z, lv + b.r * 0.97);
            b.c = 1;
            continue;
          } else impact(b, lv);
        }
        b.c = 1;
        let f = (GR * pen) / (K.sink * b.r);
        if (b.vz > 0) f = Math.min(f, GR * (b.k ? 1.5 : 1.02));
        b.vz += f * h;
        const sp = Math.hypot(b.vx, b.vy, b.vz),
          dr = Math.exp(-(((sp * K.drag) / b.r) * k + (b.k ? 16 : 9) * k) * h);
        b.vz *= dr;
        const sl = Math.hypot(rg.gx, rg.gy);
        b.vx -= ((GR * 0.72 * rg.gx) / (1 + sl * sl)) * h;
        b.vy -= ((GR * 0.72 * rg.gy) / (1 + sl * sl)) * h;
        const v = Math.hypot(b.vx, b.vy),
          fr = (1.05 + 1.7 * k) * K.roll * h,
          m = v > fr ? (v - fr) / v : 0;
        b.vx *= m * Math.exp(-k * 1.6 * K.roll * h);
        b.vy *= m * Math.exp(-k * 1.6 * K.roll * h);
      } else if (b.z - b.r > lv + 0.01) b.c = 0;
      if (b.k === 1 && windOn > 0) {
        const q = Math.exp(-((b.x - windAt[0]) ** 2 + (b.y - windAt[1]) ** 2) / (0.24 * big) ** 2) * windOn;
        b.vx += (windV[0] * 1.3 - b.vx) * q * 3.2 * h;
        b.vy += (windV[1] * 1.3 - b.vy) * q * 3.2 * h;
      }
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.z += b.vz * h;
      spin(b, h);
      if (b.z < b.r + 0.008) {
        b.z = b.r + 0.008;
        if (b.vz < -0.3) thud(0.5, 300);
        b.vz = Math.abs(b.vz) * 0.35;
      }
      if (b.z < 0.46 + b.r)
        for (const [i, j, S] of [
          ['x', 'vx', SX],
          ['y', 'vy', SY],
        ]) {
          if (b[i] < b.r + 0.003) {
            b[i] = b.r + 0.003;
            if (b[j] < -0.25) b.k ? thud(0.2, 260) : clink(-b[j]);
            b[j] = Math.abs(b[j]) * 0.5;
          }
          if (b[i] > S - b.r - 0.003) {
            b[i] = S - b.r - 0.003;
            if (b[j] > 0.25) b.k ? thud(0.2, 260) : clink(b[j]);
            b[j] = -Math.abs(b[j]) * 0.5;
          }
        }
      if (Math.hypot(b.vx, b.vy, b.vz) > 0.03) wake = Math.max(wake, 1.2);
    }
    for (let i = 0; i < balls.length; i++)
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i],
          b = balls[j];
        if (a.k === 2 || b.k === 2) continue;
        const dx = b.x - a.x,
          dy = b.y - a.y,
          dz = b.z - a.z,
          l = Math.hypot(dx, dy, dz) || 1e-6,
          o = a.r + b.r - l;
        if (o <= 0) continue;
        const n = [dx / l, dy / l, dz / l],
          M_ = (q) => (q.held || q.auto ? 1e6 : q.r ** 3 * (q.k ? 0.03 : 1)),
          ma = M_(a),
          mb = M_(b),
          t = ma + mb;
        a.x -= (n[0] * o * mb) / t;
        a.y -= (n[1] * o * mb) / t;
        a.z -= (n[2] * o * mb) / t;
        b.x += (n[0] * o * ma) / t;
        b.y += (n[1] * o * ma) / t;
        b.z += (n[2] * o * ma) / t;
        const k = (b.vx - a.vx) * n[0] + (b.vy - a.vy) * n[1] + (b.vz - a.vz) * n[2];
        if (k < 0) {
          const q = (-1.7 * k) / t;
          a.vx -= n[0] * q * mb;
          a.vy -= n[1] * q * mb;
          a.vz -= n[2] * q * mb;
          b.vx += n[0] * q * ma;
          b.vy += n[1] * q * ma;
          b.vz += n[2] * q * ma;
          if (k < -0.2) a.k || b.k ? thud(0.2, 240) : clink(-k * 1.6);
        }
      }
  }
  balls.forEach((b, i) => {
    ballU.set([b.x, b.y, b.z, b.r], i * 4);
    ballV.set([b.vx, b.vy, b.vz], i * 3);
    ballQ.set(b.q, i * 4);
    ballK[i] = b.k;
    if (!b.held && b.k !== 2 && (b.c || b.auto)) seg([b.px ?? b.x, b.py ?? b.y], [b.x, b.y], b.r * 1.01, b.pz ?? b.z, b.z, b.auto ? 1 : 0);
    b.px = b.x;
    b.py = b.y;
    b.pz = b.z;
    if (b.cr) {
      const c = b.cr,
        k = Math.min(1, (c.t += dt) / 0.05),
        r = b.r * (1.35 + 1.1 * c.e),
        d = b.r * (0.18 + 0.42 * c.e) * k;
      seg([c.x, c.y], [c.x, c.y], r, c.z - d + r, c.z - d + r, 2);
      if (c.t > 0.1) b.cr = null;
    }
  });
  const mt = balls.find((b) => b.k === 2);
  if (mt) GLB.FL = [mt.x, mt.y, mt.z, 0.2 * (mt.big || 1)];
  else if (flash > 0) {
    flash = Math.max(0, flash - dt * 3.4);
    GLB.FL = [...flashAt, 0.42 * flash * flash];
  } else GLB.FL = [0, 0, 9, 0];
  if (crater) {
    const c = crater;
    c.t += dt;
    const k = Math.min(1, c.t / 0.06);
    seg([c.x, c.y], [c.x, c.y], c.r, c.z - c.d * k + c.r, c.z - c.d * k + c.r, 2);
    seg([c.x, c.y], [c.x, c.y], c.r * 0.8, c.z - c.d * k + c.r * 0.8, c.z - c.d * k + c.r * 0.8, 3);
    if (c.t > 0.14) {
      boom = [c.x, c.y, c.r * 0.95, 1];
      crater = null;
    }
  }
}
const tilt0 = () => [-tilt[0], -tilt[1]];
let flash = 0,
  flashAt = [0, 0, 0],
  crater = null;
function impact(b, lv) {
  const v = -b.vz,
    e = Math.min(1, v / 2.6);
  b.cr = { x: b.x, y: b.y, z: lv, e, t: 0 };
  const n = (lo ? 2600 : 5200) * e * (b.r / 0.055) ** 2;
  emit('i', {
    n,
    a: [b.x, b.y, 0],
    rad: b.r * 1.15,
    surf: 1,
    vel: [b.vx * 0.25, b.vy * 0.25, 0.12],
    spread: 0.3,
    radial: v * 0.62,
    up: v * 0.8,
    vol: (0.00005 * e) / n,
  });
  emit('i2', { n: n * 0.35, a: [b.x, b.y, 0], rad: b.r * 1.25, surf: 1, spread: 0.35, radial: v * 0.95, up: v * 0.45 });
  emit('id', { n: 22 * e, a: [b.x, b.y, 0], rad: b.r * 1.3, surf: 1, spread: 0.12, radial: 0.4 * v, up: 0.1 * v, kind: 1 });
  thud((Math.min(1, 0.25 + e * 0.9) * b.r) / 0.055, 78);
  if (!calm) cam.shake = Math.max(cam.shake, 0.35 * e);
  if (navigator.vibrate)
    try {
      navigator.vibrate(12);
    } catch {}
}
function blast(b) {
  const g = b.big || 1,
    z = hAt(b.x, b.y),
    a = [b.x, b.y, 0];
  crater = { x: b.x, y: b.y, z, r: 0.19 * g, d: 0.105 * Math.sqrt(g), t: 0 };
  flash = 1.6;
  flashAt = [b.x, b.y, z + 0.13];
  const n = lo ? 9000 : 20000;
  emit('b1', {
    n,
    a,
    rad: 0.13 * g,
    surf: 1,
    vel: [b.vx * 0.12, b.vy * 0.12, 0.3],
    spread: 0.6,
    radial: 1.15 * g,
    up: 2.3 * Math.sqrt(g),
    vol: (0.0011 * g * g) / n,
  });
  emit('b2', { n: n * 0.4, a, rad: 0.15 * g, surf: 1, vel: [b.vx * 0.1, b.vy * 0.1, 0.1], spread: 0.5, radial: 1.9 * g, up: 0.8 });
  emit('b3', { n: n * 0.22, a, rad: 0.07 * g, surf: 1, vel: [0, 0, 0.4], spread: 0.7, radial: 1.0, up: 2.1, kind: 3, col: [1, 0.38, 0.08] });
  emit('b4', { n: 90, a, rad: 0.12 * g, surf: 1, spread: 0.25, radial: 0.6, up: 0.55, kind: 1, col: [0.42, 0.36, 0.3] });
  if (!calm) cam.shake = 1.4;
  boomSound();
  for (const q of balls) {
    if (q.k === 2) continue;
    const dx = q.x - b.x,
      dy = q.y - b.y,
      d = Math.hypot(dx, dy) + 0.05,
      f = (((q.k ? 1.5 : 0.65) * g * Math.exp(-d * 2.2)) / d) * 0.25;
    q.vx += (dx / d) * f * 3;
    q.vy += (dy / d) * f * 3;
    q.vz += f * 3;
    q.c = 0;
  }
  rocks = rocks.filter((r) => {
    if (Math.hypot(r.x - b.x, r.y - b.y) < 0.11 * g + r.r * 0.3) {
      unrock = [r.x, r.y, r.r * 1.2, r.b];
      bedDirty = 1;
      return false;
    }
    return true;
  });
  if (navigator.vibrate)
    try {
      navigator.vibrate([40, 30, 60]);
    } catch {}
}
