'use strict';
/* The tools along the bottom, and what each one does to the sand. */

const I = (p) => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
const TOOLS = [
  {
    k: 'pour',
    n: 'Pour',
    sw: 1,
    i: '<path d="M12 3v9M9.500 4.500V9M14.500 4.500V9"/><path d="M3.500 20c3.500-.8 5.500-5.500 8.500-5.500s5 4.700 8.500 5.500z"/>',
    o: [['pour', '', 'Press and hold on the sand to pour']],
  },
  {
    k: 'dig',
    n: 'Dig',
    i: '<path d="M12 3v8M9.500 3h5M7.500 11h9v3.500c0 3-2.500 5.500-4.500 6.500-2-1-4.500-3.500-4.500-6.500z"/>',
    o: [
      ['dig', 'Spade', 'Drag to dig. Something is buried down there'],
      ['rake', 'Rake', 'Drag to comb lines into the sand'],
      ['smooth', 'Smooth', 'Rub to flatten the sand'],
      ['draw', 'Marble', 'Tap, and a marble draws a pattern by itself'],
    ],
  },
  {
    k: 'drop',
    n: 'Drop',
    i: '<circle cx="12" cy="13.500" r="6.500"/><path d="M8.800 11.500a3.600 3.600 0 0 1 2.400-2M12 2v2.500M8 3.500V5M16 3.500V5"/>',
    o: [
      ['ball', 'Steel', 'Hold to aim, let go to drop. Flick to throw'],
      ['beach', 'Beach ball', 'Light and bouncy. It floats, and wind rolls it'],
      ['stone', 'Stone', 'Tap to set a stone. Tap a stone to lift it out'],
      ['meteor', 'Meteor', 'Tap where it should hit'],
    ],
  },
  {
    k: 'build',
    n: 'Build',
    sw: 1,
    i: '<path d="M4 20V9h2.700v2h2.600V9h5.400v2h2.600V9H20v11zM10 20v-3a2 2 0 0 1 4 0v3M12 9V4l3 1.300-3 1.200"/>',
    o: [
      ['castle', 'Castle', 'Tap to press out a sandcastle. It crumbles as it dries'],
      ['pyramid', 'Pyramid', 'Tap to press out a pyramid'],
      ['tower', 'Tower', 'Tap to turn out a tower'],
      ['word', 'Word', 'Type a word, then tap the sand to press it in'],
    ],
  },
  {
    k: 'water',
    n: 'Water',
    i: '<path d="M12 3.500c3.600 4.400 5.700 7.200 5.700 10.300a5.700 5.700 0 0 1-11.400 0C6.300 10.700 8.400 7.900 12 3.500z"/>',
    o: [
      ['stream', 'Stream', 'Hold to pour water. It runs downhill, pools and carves'],
      ['wet', 'Mist', 'Hold to dampen the sand. Damp sand holds a steep wall'],
    ],
  },
  {
    k: 'wind',
    n: 'Wind',
    i: '<path d="M3 9h10.500A2.500 2.500 0 1 0 11 6.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7"/>',
    o: [
      ['wind', 'Wind', 'Drag the way the wind should blow, then hold'],
      ['tilt', 'Tip the tank', 'Drag to tip the tank. Let go and it settles level'],
    ],
  },
  {
    k: 'drain',
    n: 'Drain',
    i: '<path d="M4 5h16l-6 7.500V20l-4-2.500v-5z"/>',
    o: [['drain', '', 'Tap to open a hole in the floor. Tap it again to plug it']],
  },
  {
    k: 'pic',
    n: 'Picture',
    i: '<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><path d="m4 16.500 4.500-4.500 4 4 2.500-2.500 5 4.500"/><circle cx="15.500" cy="9" r="1.400"/>',
    o: [
      ['mandala', 'Mandala', 'A new sand mandala every time'],
      ['photo', 'Your photo', 'Pick a photo and it rains down as sand'],
    ],
  },
];
const pickd = {};
let group = TOOLS[0],
  tool = 'pour',
  ptr = new Map(),
  act = null,
  touched = false,
  orbit = null,
  now = 0,
  quake = 0,
  heldBall = null,
  windV = [0.92, 0.38],
  windOn = 0,
  windAt = [0.5, 0.5],
  big = 1,
  slowmo = 0,
  ts = 1,
  word = 'SAND';
const tA = new Float32Array(64),
  tB = new Float32Array(64);
let tn = 0,
  pouring = 0,
  streaming = 0,
  slide = 0,
  smo = [0, 0, 1, 0];
function seg(a, b, r, z0, z1, m = 0) {
  if (tn > 15) return;
  tA.set([a[0], a[1], b[0], b[1]], tn * 4);
  tB.set([r, z0, z1, m], tn * 4);
  tn++;
}
const clampIn = (p, m) => [Math.min(SX - m, Math.max(m, p[0])), Math.min(SY - m, Math.max(m, p[1]))];
const HTOP = 0.68,
  HSKY = 2.0,
  rnd = (a, b) => a + Math.random() * (b - a);
function pour(x, y, dt, rate = 1) {
  const n = (lo ? 17000 : 27000) * dt * Math.sqrt(rate),
    c = curCol(),
    q = [x + rnd(-0.002, 0.002), y + rnd(-0.002, 0.002), HSKY];
  emit('p', { n, a: q, rad: 0.011 * Math.sqrt(rate), vel: [0, 0, -2.5], spread: 0.05, vol: (0.00095 * dt * rate) / Math.max(n, 1), col: c });
  emit('pd', { n: 26 * dt, a: [x, y, 0], rad: 0.03, surf: 1, spread: 0.12, radial: 0.3, up: 0.1, kind: 1, col: c });
  mixClock += dt;
  pouring = 1;
}
function runTool(dt) {
  tn = 0;
  pouring = 0;
  streaming = 0;
  smo[3] = 0;
  windOn = Math.max(0, windOn - dt * 4);
  const tg = (act && tool === 'tilt' && act.tilt) || [0, 0],
    k0 = 1 - Math.exp(-dt * (act && act.tilt ? 9 : 4.5));
  tilt = tilt.map((v, i) => v + (tg[i] - v) * k0);
  if (Math.hypot(...tilt) > 0.004) wake = Math.max(wake, 1);
  else if (!act) tilt = [0, 0];
  if (!touched && now > 0.4 && now < 9.5 && !calm) {
    const a = now * 0.9;
    pour(0.27 * SX + 0.03 * Math.cos(a), 0.22 * SY + 0.03 * Math.sin(a), dt, 1.1);
  }
  if (!act || tool === 'tilt') return;
  const p = act;
  const h = p.hit;
  if (!h) return;
  wake = Math.max(wake, 2);
  focP = [h.x, h.y, h.z];
  const pv = p.prev || [h.x, h.y],
    cu = [h.x, h.y],
    mv = [cu[0] - pv[0], cu[1] - pv[1]],
    ml = Math.hypot(...mv);
  if (ml > 0.002) {
    const k = Math.min(1, ml * 14);
    p.dir = p.dir || [mv[0] / ml, mv[1] / ml];
    p.dir = [p.dir[0] * (1 - k) + (mv[0] / ml) * k, p.dir[1] * (1 - k) + (mv[1] / ml) * k];
  }
  if (tool === 'pour') {
    const q = clampIn(cu, 0.022);
    pour(q[0], q[1], dt, big * big);
  } else if (tool === 'dig') {
    const r = 0.066 * big;
    const lv = 0.35 * ringH(cu[0], cu[1], r * 1.25) + 0.65 * hAt(cu[0], cu[1]);
    p.lv = p.lv === undefined ? lv : p.lv + (lv - p.lv) * Math.min(1, dt * 7);
    const z = p.lv - 0.058 * Math.sqrt(big) + r,
      z0 = p.z === undefined ? z : p.z;
    seg(pv, cu, r, z0, z, 3);
    p.z = z;
    if (ml > 0.003) {
      emit('d', {
        n: ml * 1800 * big,
        a: [...pv, 0],
        b: [...cu, 0],
        rad: r * 0.8,
        surf: 1,
        vel: [(mv[0] / ml) * 0.3, (mv[1] / ml) * 0.3, 0.18],
        spread: 0.4,
        up: 0.25,
        radial: 0.2,
      });
      slide = Math.max(slide, Math.min(1, ml * 40));
    }
  } else if (tool === 'rake') {
    const nT = big < 0.8 ? 3 : big > 1.3 ? 8 : 5,
      d = p.dir || [Fw[0], Fw[1]],
      l = Math.hypot(...d) || 1,
      n = [-d[1] / l, d[0] / l],
      r = 0.0185,
      sp = 0.041;
    const lv = (c) => ringH(c[0], c[1], 0.045);
    p.ra = p.ra === undefined ? [...n] : p.ra;
    const m = p.ra,
      k = Math.min(1, ml * 20);
    let s = m[0] * n[0] + m[1] * n[1] < 0 ? -1 : 1;
    const nn = [m[0] + (n[0] * s - m[0]) * k, m[1] + (n[1] * s - m[1]) * k],
      nl = Math.hypot(...nn) || 1;
    nn[0] /= nl;
    nn[1] /= nl;
    if (ml > 0.0006 || !p.st) {
      for (let i = 0; i < nT; i++) {
        const o = (i - (nT - 1) / 2) * sp,
          a = [pv[0] + m[0] * o, pv[1] + m[1] * o],
          b = [cu[0] + nn[0] * o, cu[1] + nn[1] * o];
        if (b[0] < 0.004 || b[0] > SX - 0.004 || b[1] < 0.004 || b[1] > SY - 0.004) continue;
        seg(a, b, r, lv(a) - 0.02 + r, lv(b) - 0.02 + r, 1);
      }
      p.st = 1;
      slide = Math.max(slide, Math.min(0.6, ml * 30));
    }
    p.ra = nn;
  } else if (tool === 'smooth') {
    smo = [cu[0], cu[1], 0.13 * big, Math.min(1, dt * (ml > 0.0008 ? 11 : 3))];
    slide = Math.max(slide, Math.min(0.35, ml * 20));
  } else if (tool === 'wet') {
    const q = clampIn(cu, 0.05);
    emit('w', {
      n: (lo ? 1500 : 2400) * dt * big,
      a: [...q, HTOP],
      rad: 0.055 * big,
      vel: [0, 0, -0.8],
      spread: 0.25,
      vol: 0.085,
      kind: 2,
      col: [1, 1, 1],
    });
    streaming = 0.5;
  } else if (tool === 'stream') {
    const q = clampIn(cu, 0.03),
      n = (lo ? 4200 : 7000) * dt * big;
    emit('s', {
      n,
      a: [...q, HSKY],
      rad: 0.01 * big,
      vel: [0, 0, -2.3],
      spread: 0.035,
      vol: (-0.0042 * big * big * dt) / Math.max(n, 1),
      kind: 2,
      col: [1, 1, 1],
    });
    wet = 6;
    streaming = 1;
  } else if (tool === 'wind') {
    if (p.dir) {
      const l = Math.hypot(...p.dir) || 1,
        k = Math.min(1, dt * 8);
      windV = [windV[0] + (p.dir[0] / l - windV[0]) * k, windV[1] + (p.dir[1] / l - windV[1]) * k];
      const m = Math.hypot(...windV) || 1;
      windV = windV.map((v) => v / m);
    }
    windAt = cu;
    windOn = Math.min(1, windOn + dt * 7);
    const g = 0.7 + 0.3 * Math.sin(now * 3.1) * Math.sin(now * 1.3);
    emit('v', {
      n: (lo ? 2600 : 4200) * dt * g * big,
      a: [...cu, 0],
      rad: 0.17 * big,
      surf: 1,
      vel: [windV[0], windV[1], 0.1],
      spread: 0.35,
      up: 0.32,
    });
    emit('vd', { n: 9 * dt, a: [...cu, 0], rad: 0.13 * big, surf: 1, vel: [windV[0] * 0.8, windV[1] * 0.8, 0.05], spread: 0.1, kind: 1 });
  } else if (heldBall) {
    const b = heldBall,
      q = clampIn(cu, b.r + 0.004),
      k = Math.min(1, dt * 16);
    const ox = b.x,
      oy = b.y;
    b.x += (q[0] - b.x) * k;
    b.y += (q[1] - b.y) * k;
    b.z += (HTOP - 0.04 - b.z) * k;
    const vx = (b.x - ox) / dt,
      vy = (b.y - oy) / dt;
    b.vx += (vx - b.vx) * 0.3;
    b.vy += (vy - b.vy) * 0.3;
    b.vz = 0;
  }
  p.prev = cu;
}
const newBall = (k, x, y, z, r) => {
  while (balls.length >= 8)
    balls.splice(
      balls.findIndex((b) => b !== heldBall),
      1,
    );
  const b = { k, x, y, z, r, vx: 0, vy: 0, vz: 0, c: 0, q: [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, 1] };
  const l = Math.hypot(...b.q);
  b.q = b.q.map((v) => v / l);
  balls.push(b);
  return b;
};
const SHAPES = { castle: [0, 0.165, 0.2], pyramid: [1, 0.15, 0.23], tower: [2, 0.12, 0.14], word: [3, 0.2, 0.6] };
let told = 0;
function startTool(p) {
  touched = true;
  if (!told) {
    told = 1;
    setTimeout(() => {
      if (told < 2) hint(coarse ? 'Drag outside the tank to turn it. Pinch to zoom' : 'Drag outside the tank to turn it. Scroll to zoom', 4500);
    }, 15000);
  }
  audio();
  hideHint();
  const h = p.hit;
  if (!h || tool === 'tilt') return false;
  if (tool !== 'photo' && tool !== 'mandala') snap();
  if (tool === 'ball' || tool === 'beach') {
    const s = tool === 'beach',
      r = (s ? 0.078 : rnd(0.044, 0.068)) * Math.min(1.7, big),
      q = clampIn([h.x, h.y], r + 0.004);
    heldBall = newBall(s ? 1 : 0, q[0], q[1], HTOP - 0.04, r);
    heldBall.held = 1;
    return true;
  }
  if (tool === 'meteor') {
    const r = 0.05 * big,
      q = clampIn([h.x, h.y], 0.05),
      a = Math.atan2(R[1], R[0]) + rnd(2.2, 3.9),
      sp = 3.4,
      T = 0.52,
      b = newBall(2, 0, 0, 0, r);
    b.vx = Math.cos(a + Math.PI) * sp * 0.62;
    b.vy = Math.sin(a + Math.PI) * sp * 0.62;
    b.vz = -sp * 0.78;
    b.x = q[0] - b.vx * T;
    b.y = q[1] - b.vy * T;
    b.z = h.z - b.vz * T;
    b.big = big;
    whoosh();
    return false;
  }
  if (tool === 'stone') {
    const i = rocks.findIndex((r) => Math.hypot(r.x - h.x, r.y - h.y) < r.r * 0.95);
    if (i >= 0) {
      const r = rocks.splice(i, 1)[0];
      unrock = [r.x, r.y, r.r * 1.2, r.b];
      thud(0.3, 200);
    } else {
      if (rocks.length >= 10) rocks.shift();
      const r = rnd(0.06, 0.09) * big,
        q = clampIn([h.x, h.y], r * 0.8);
      rocks.push({ x: q[0], y: q[1], r, s: Math.random(), b: ringH(q[0], q[1], r * 0.9), g: 0.02 });
      thud(0.55, 120);
      emit('sd', { n: 14, a: [...q, 0], rad: r * 1.2, surf: 1, radial: 0.4, up: 0.1, spread: 0.1, kind: 1 });
    }
    bedDirty = 1;
    return false;
  }
  if (tool === 'draw') {
    const i = balls.findIndex((b) => b.auto);
    if (i >= 0) {
      balls.splice(i, 1);
      return false;
    }
    const m = Math.min(SX, SY) / 2 - 0.035,
      q = clampIn([h.x, h.y], Math.min(m, 0.4 * big) + 0.03),
      b = newBall(0, q[0], q[1], hAt(...q) + 0.02, 0.021);
    b.auto = { x: q[0], y: q[1], R: Math.min(m, 0.4 * big), t: 0, p: pattern() };
    return false;
  }
  if (SHAPES[tool]) {
    const isW = tool === 'word',
      wd = isW ? drawWord() : 0,
      [id, ex0, bd] = SHAPES[tool],
      ex = isW ? wd / 2 : ex0,
      s = isW ? Math.min(big, (Math.min(SX, SY) - 0.05) / wd) : rnd(0.86, 1.12) * big,
      m = Math.min(ex * s, Math.min(SX, SY) / 2 - 0.01),
      q = clampIn([h.x, h.y], m),
      b = (ringH(q[0], q[1], 0.08) + hAt(...q)) / 2;
    stamps.push({
      id,
      bd,
      w: wd,
      x: q[0],
      y: q[1],
      a: Math.PI / 2 - Math.atan2(Fw[1], Fw[0]) + (tool === 'word' ? 0 : rnd(-0.3, 0.3)),
      b: Math.min(b, 0.24),
      s,
      t: 0,
      c: SANDS[sand % 7].c,
    });
    thud(0.35, 140);
    return false;
  }
  if (tool === 'drain') {
    let k = -1;
    for (let i = 0; i < 4; i++) if (holes[i * 4 + 3] && Math.hypot(holes[i * 4] - h.x, holes[i * 4 + 1] - h.y) < 0.07) k = i;
    if (k >= 0) holes.fill(0, k * 4, k * 4 + 4);
    else {
      const q = clampIn([h.x, h.y], 0.04);
      k = 0;
      while (k < 3 && holes[k * 4 + 3]) k++;
      holes.set([q[0], q[1], 0.019 * Math.sqrt(big), 1], k * 4);
    }
    return false;
  }
  if (tool === 'mandala') {
    rainPicture(mandala());
    return false;
  }
  if (tool === 'photo') {
    $('file').click();
    return false;
  }
  return true;
}
function endTool() {
  if (heldBall) {
    heldBall.held = 0;
    const s = Math.hypot(heldBall.vx, heldBall.vy),
      m = Math.min(1, 1.6 / (s + 1e-6));
    heldBall.vx *= m;
    heldBall.vy *= m;
    heldBall = null;
  }
  act = null;
}

/* a marble's path, in a unit circle, t from 0 to 1 */
let patN = Math.floor(Math.random() * 4);
function pattern() {
  const P2 = Math.PI * 2,
    k = patN++ % 4,
    n = 5 + Math.floor(Math.random() * 4);
  if (k === 0) {
    const m = 9 + Math.floor(Math.random() * 5);
    return {
      T: 46,
      f: (t) => {
        const r = 1 - t,
          a = t * P2 * m;
        const w = 1 - 0.1 * Math.cos(a * n);
        return [r * w * Math.cos(a), r * w * Math.sin(a)];
      },
    };
  }
  if (k === 1) {
    const a = n,
      b = [3, 4, 3, 5][n % 4];
    return {
      T: 40,
      f: (t) => {
        const q = t * P2 * b,
          r = Math.cos((q * a) / b);
        return [r * Math.cos(q), r * Math.sin(q)];
      },
    };
  }
  if (k === 2) {
    const a = 0.62,
      m = n * 2 + 1;
    return {
      T: 46,
      f: (t) => {
        const q = t * P2 * 2;
        return [a * Math.cos(q) + (1 - a) * Math.cos((q * m) / 2), a * Math.sin(q) - (1 - a) * Math.sin((q * m) / 2)];
      },
    };
  }
  return {
    T: 44,
    f: (t) => {
      const m = 16,
        q = t * m,
        i = Math.floor(q),
        s = q - i,
        g = (j) => {
          const r = 1 - 0.052 * j,
            a = (j * P2 * 2) / 5 + j * 0.075 - Math.PI / 2;
          return [r * Math.cos(a), r * Math.sin(a)];
        },
        A = g(i),
        B = g(i + 1);
      return [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s];
    },
  };
}
