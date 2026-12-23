'use strict';
/* One step of the world: tools, grains, sand and water, in order. */

/* the volcano clears its throat every so often */
let lava = 0;
function erupt(dt) {
  const c = [SX / 2, SY / 2],
    z = hAt(...c),
    p = (now % 9) / 2.6;
  if (p < 1 && hAt(c[0] + 0.12, c[1]) > z + 0.015) {
    const k = Math.sin(p * Math.PI),
      g = 0.6 + 0.4 * Math.sin(now * 23) * Math.sin(now * 9.1);
    emit('v1', {
      n: (lo ? 2600 : 5200) * dt * k * g,
      a: [...c, 0],
      rad: 0.03,
      surf: 1,
      vel: [0, 0, 1.15 * k + 0.35],
      spread: 0.75,
      up: 0.5,
      radial: 0.28,
      kind: 3,
      col: [1, 0.34, 0.06],
    });
    const n = (lo ? 2600 : 4200) * dt * k;
    emit('v2', {
      n,
      a: [...c, 0],
      rad: 0.035,
      surf: 1,
      vel: [0, 0, 1.1 * k + 0.3],
      spread: 0.7,
      up: 0.4,
      radial: 0.34,
      vol: (0.00012 * dt * k) / Math.max(n, 1),
      col: SANDS[6].c,
    });
    emit('v3', { n: 16 * dt * k, a: [...c, 0], rad: 0.04, surf: 1, vel: [0, 0, 0.7], spread: 0.2, kind: 1, col: [0.3, 0.26, 0.25] });
    lava = k * g;
    slide = Math.max(slide, 0.22 * k);
  } else lava *= Math.exp(-4 * dt);
  if (lava > 0.02) {
    GLB.FL = [c[0], c[1], z + 0.07, 0.03 * lava];
    wake = Math.max(wake, 0.4);
  }
}

let frameNo = 0,
  volTick = 0,
  itA = 0,
  puff = null;
function step(dt0) {
  frameNo++;
  ts += ((slowmo ? 0.16 : 1) - ts) * 0.12;
  const dt = dt0 * ts;
  now += dt;
  emits = [];
  if (mixClock > 1e4) mixClock = 0;
  slide *= Math.exp(-6 * dt0);
  wet = Math.max(0, wet - dt0);
  if (spring[3] > 0) wet = Math.max(wet, 2);
  runTool(dt);
  quake = Math.max(0, quake - dt);
  const fl = Math.min(1, quake * 2.2) * (quake > 0 ? 0.75 + 0.25 * Math.sin(now * 40) : 0);
  if (quake > 0) {
    cam.shake = Math.max(cam.shake, Math.min(1, quake));
    wake = 3;
    emit('q', { n: (lo ? 9000 : 20000) * dt, a: [0, 0, 0], surf: 2, spread: 0.5, up: 1.05 });
    emit('qd', { n: 14 * dt, a: [0, 0, 0], surf: 2, up: 0.2, spread: 0.2, kind: 1 });
    for (const b of balls)
      if (b.c) {
        b.vx += rnd(-0.18, 0.18) * (b.k ? 2 : 1);
        b.vy += rnd(-0.18, 0.18) * (b.k ? 2 : 1);
        b.vz += Math.random() * 0.32 * (b.k ? 2.5 : 1);
      }
  }
  cam.shake *= Math.exp(-5 * dt0);
  if (cam.shake < 0.01) cam.shake = 0;
  for (const r of rocks)
    if (r.g < 1) {
      r.g = Math.min(1, r.g + dt0 * 5.5);
      bedDirty = 1;
    }
  let pu = [0, 0, 0, 0];
  if (pic) {
    const a = pic.t;
    pic.t += dt / 5.2;
    const e = (x) => Math.min(1.01, Math.max(0, (x - 0.16) / 0.84));
    if (pic.t < 1.04) emit('pi', { n: (lo ? 26000 : 52000) * dt, a: [0, 0, 1.22], surf: 3, vel: [0, 0, -1.6], spread: 0.1, col: 'pic' });
    pu = [e(a), e(pic.t), 0, 1];
    if (pic.t > 1.2) pic = null;
    wake = 2;
  }
  ballStep(dt);
  if (smoothT > 0) {
    smoothT -= dt;
    smo = [SX / 2, SY / 2, 9, Math.min(1, dt * 3.2)];
  }
  wake -= dt0;
  if (warm > 0) {
    warm--;
    wake = Math.max(wake, 1);
  }
  if (wetSum > 12 && scene !== 'zen') wake = Math.max(wake, 0.05);
  if (scene === 'volcano') erupt(dt);
  if (spring[3] > 0) wake = 1;
  if (wake <= 0 && !emits.length) return false;
  if (bedDirty) makeBed();
  const n = emits.length,
    fi = new Int32Array(16),
    q = { a: new Float32Array(32), b: new Float32Array(32), v: new Float32Array(32), r: new Float32Array(32), c: new Float32Array(32) };
  emits.forEach((e, i) => {
    fi.set(e.i, i * 2);
    for (const k in q) q[k].set(e[k], i * 4);
  });
  const rT = resF.t[0],
    tl = tilt0(),
    wT = wa[0].t[0];
  pass(P.part, pt[1], {
    uP0: pt[0].t[0],
    uP1: pt[0].t[1],
    uP2: pt[0].t[2],
    uR: rT,
    uC: st[0].t[1],
    uImg: imT,
    uDt: dt,
    uG: GR,
    uHopV: fl * 1.6,
    uTilt: tl,
    uW: PW,
    uNE: NE,
    uFrame: frameNo,
    uEn: n,
    uEI: fi,
    uEA: q.a,
    uEB: q.b,
    uEV: q.v,
    uER: q.r,
    uEC: q.c,
    uBn: balls.length,
    uBall: ballU,
    uBv: ballV,
  });
  swap2(pt);
  to(depF);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  use(P.dep, { uP0: pt[0].t[0], uP1: pt[0].t[1], uP2: pt[0].t[2], uW: PW, uN: N });
  gl.drawArrays(gl.POINTS, 0, PN);
  gl.disable(gl.BLEND);
  let s = stamps[0],
    u1 = [0, 0, 0, 0],
    u2 = [0, 1, 0.2, 0];
  if (s) {
    s.t += dt0 / 0.55;
    const g = Math.min(1, s.t);
    u1 = [s.x, s.y, s.a, 1 - (1 - g) ** 3];
    u2 = [s.b, s.s, s.bd, s.w || 1];
    wake = 2;
    if (s.t >= 1.05) {
      stamps.shift();
      puff = s;
    }
  }
  const er = Math.min(0.5, dt * 7);
  pass(P.edit, st[1], {
    uS: st[0].t[0],
    uC: st[0].t[1],
    uU: st[0].t[2],
    uPrev: prevF.t[0],
    uDep: depF.t[0],
    uDepC: depF.t[1],
    uBed: bedT,
    uVol: volF[0].t[0],
    uW: wT,
    uR: rT,
    uImg: imT,
    uStT: stT,
    uD: D,
    uN: N,
    uDt: dt,
    uDry: fl > 0 ? 0.5 : scene === 'zen' ? 0 : 0.0065,
    uWet: wet,
    uEr: er,
    uRise: (act && tool === 'rake') || balls.some((b) => b.auto) ? 9 : 0.3 * dt,
    uTime: now,
    uTn: tn,
    uTA: tA,
    uTB: tB,
    uHole: holes,
    uStamp: u1,
    uStamp2: u2,
    uShape: s ? s.id : 0,
    uStampC: s ? s.c.map((x) => x ** 2.2) : [0, 0, 0],
    uSm: smo,
    uPic: pu,
    uBoom: boom || [0, 0, 0, 0],
    uUnrock: unrock || [0, 0, 0, 0],
    uWind: [windAt[0], windAt[1], 0.17 * big, windOn],
    uWdir: windV,
    uHop: 0.0125,
  });
  swap2(st);
  boom = null;
  unrock = null;
  if (holes[3] || holes[7] || holes[11] || holes[15]) wake = Math.max(wake, 0.3);
  const uG = Math.min(0.0085, (GR * N) / ITS / ITS);
  if (wet > 0) {
    const m = ts < 0.5 ? 1 : lo ? 4 : 5;
    for (let i = 0; i < m; i++) {
      pass(P.wat, wa[1], {
        uS: st[0].t[0],
        uW: wa[0].t[0],
        uBed: bedT,
        uDep: depF.t[0],
        uD: D,
        uDx: 1 / N,
        uN: N,
        uG: Math.min(0.017, uG * 2.2),
        uDt: dt,
        uFirst: i ? 0 : 1,
        uEr: er,
        uTilt: tl,
        uHole: holes,
        uSpring: spring,
      });
      swap2(wa);
    }
  }
  if (!(lo && volTick++ & 1)) {
    pass(P.vol, volF[1], { uVo: volF[0].t[0], uC: st[0].t[1], uPrev: prevV.t[0] });
    swap2(volF);
    pass(P.copyh, prevV, { uS: st[0].t[0] });
  }
  pass(P.copyh, prevF, { uS: st[0].t[0] });
  itA = Math.min(14, itA + dt * ITS * thin);
  const it = Math.floor(itA);
  itA -= it;
  for (let i = 0; i < it; i++) {
    pass(P.sim, st[1], { uS: st[0].t[0], uC: st[0].t[1], uU: st[0].t[2], uBed: bedT, uD: D, uDx: 1 / N, uFluid: fl, uG, uTilt: tl });
    swap2(st);
  }
  pass(P.resolve, resF, { uS: st[0].t[0], uD: D, uN: N });
  gl.bindTexture(gl.TEXTURE_2D, rT.t);
  gl.generateMipmap(gl.TEXTURE_2D);
  if (wet > 0) pass(P.wres, wrF, { uS: st[0].t[0], uW: wa[0].t[0], uD: D, uN: N });
  pass(P.light, ltF, { uR: rT, uS: st[0].t[0], uBed: bedT, uW: wa[0].t[0], uWet: wet, uN: N, uBn: balls.length, uBall: ballU });
  to(psF);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  use(P.psh, { uP0: pt[0].t[0], uP2: pt[0].t[2], uR: rT, uW: PW });
  gl.drawArrays(gl.POINTS, 0, PN);
  gl.disable(gl.BLEND);
  if (frameNo & 1) readStart();
  return true;
}
