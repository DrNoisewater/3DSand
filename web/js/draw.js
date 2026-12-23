'use strict';
/* Draws the picture. */

let rt = null;
function targets() {
  if (rt && rt.w === W && rt.h === H) return;
  if (rt) {
    gl.deleteFramebuffer(rt.ms);
    gl.deleteRenderbuffer(rt.c);
    gl.deleteRenderbuffer(rt.d);
    [rt.h1, ...rt.bl].forEach((f) => {
      gl.deleteTexture(f.t[0].t);
      gl.deleteFramebuffer(f.f);
    });
  }
  const smp = Math.min(4, ...[gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)[0] || 0]);
  rt = { w: W, h: H, ms: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
  gl.bindRenderbuffer(gl.RENDERBUFFER, rt.c);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.RGBA16F, W, H);
  gl.bindRenderbuffer(gl.RENDERBUFFER, rt.d);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.DEPTH_COMPONENT24, W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, rt.ms);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rt.c);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rt.d);
  rt.h1 = fbo(tex(W, H, 'h4', 1));
  rt.bl = [];
  let w = W,
    h = H;
  for (let i = 0; i < 5; i++) {
    w = Math.max(2, w >> 1);
    h = Math.max(2, h >> 1);
    rt.bl.push(fbo(tex(w, h, 'h4', 1)));
  }
}
const PN_ = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ],
  GT = 0.006;
function draw() {
  targets();
  const rT = resF.t[0],
    hp = H * 0.5 * fv,
    a = SX,
    b = SY,
    g = GT;
  gl.bindFramebuffer(gl.FRAMEBUFFER, rt.ms);
  gl.viewport(0, 0, W, H);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  const cm = {
      uVP: VP,
      uCam: eye,
      uRes: [W, H],
      uR: rT,
      uGr: grT,
      uLt: ltF.t[0],
      uC: st[0].t[1],
      uPs: psF.t[0],
      uBed: bedT,
      uVol: volF[0].t[0],
      uWr: wrF.t[0],
      uTime: now,
      uGS: GRAINSCALE,
      uM: M,
      uMs: Math.max(...M),
      uBn: balls.length,
      uBall: ballU,
      uBq: ballQ,
      uBk: ballK,
      uRt: R,
      uUp: U,
      uFw: Fw,
      uHole: holes,
    },
    ms = (Math.max(...M) + 1) * 2;
  use(P.back, cm);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  use(P.plane, { ...cm, uAcc: SANDS[0].c.map((x) => x ** 2.2) });
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  use(P.plinth, { ...cm, uLo: [-0.022, -0.022, -0.05], uHi: [a + 0.022, b + 0.022, -0.002] });
  gl.drawArrays(gl.TRIANGLES, 0, 36);
  if (balls.length) {
    use(P.ball, cm);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, balls.length);
  }
  use(P.side, { ...cm, uM: Math.max(...M) });
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, ms, 4);
  use(P.top, cm);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh);
  gl.drawElements(gl.TRIANGLES, M[0] * M[1] * 6, gl.UNSIGNED_INT, 0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
  gl.depthMask(false);
  if (wet > 0 || watSum > 2) {
    use(P.watt, cm);
    gl.drawElements(gl.TRIANGLES, M[0] * M[1] * 6, gl.UNSIGNED_INT, 0);
    use(P.wsd, cm);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, ms, 4);
  }
  const PANES = [
    [
      [-g, -g, 0],
      [a + g, 0, 0.46],
    ],
    [
      [-g, b, 0],
      [a + g, b + g, 0.46],
    ],
    [
      [-g, 0, 0],
      [0, b, 0.46],
    ],
    [
      [a, 0, 0],
      [a + g, b, 0.46],
    ],
  ];
  const pane = (i) => {
    const [p, q] = PANES[i];
    use(P.glass, { ...cm, uLo: p, uHi: q, uEdge: 0 });
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
    gl.disable(gl.CULL_FACE);
    use(P.glass, { ...cm, uEdge: 1, uLo: [p[0], p[1], 0.4585], uHi: [q[0], q[1], 0.4625] });
    gl.drawArrays(gl.TRIANGLES, 0, 36);
  };
  const post = [
    [-g, -g],
    [a, -g],
    [-g, b],
    [a, b],
  ];
  const front = (i) => {
    const n = PN_[i],
      c = [(0.5 + n[0] * 0.5) * a, (0.5 + n[1] * 0.5) * b];
    return n[0] * (eye[0] - c[0]) + n[1] * (eye[1] - c[1]) > 0;
  };
  for (let i = 0; i < 4; i++) if (!front(i)) pane(i);
  const col = (k) => {
    const p = post[k];
    use(P.glass, { ...cm, uEdge: 1, uLo: [p[0], p[1], 0], uHi: [p[0] + g, p[1] + g, 0.46] });
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
    gl.disable(gl.CULL_FACE);
  };
  const cd = post.map((p, i) => [Math.hypot(p[0] - eye[0], p[1] - eye[1]), i]).sort((x, y) => y[0] - x[0]);
  col(cd[0][1]);
  use(P.grn, { ...cm, uP0: pt[0].t[0], uP1: pt[0].t[1], uP2: pt[0].t[2], uW: PW, uShut: Math.max(0.12, ts) / 280, uPx: hp, uRad: 0.00125 });
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, PN);
  for (let i = 0; i < 4; i++) if (front(i)) pane(i);
  for (let i = 1; i < 4; i++) col(cd[i][1]);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.ms);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.h1.f);
  gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  let s = rt.h1;
  rt.bl.forEach((q, i) => {
    pass(P.down, q, { uT: s.t[0], uPxl: [1 / q.w, 1 / q.h], uFirst: i ? 0 : 1 });
    s = q;
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = 4; i > 0; i--) {
    const p = rt.bl[i - 1],
      q = rt.bl[i];
    pass(P.up, p, { uT: q.t[0], uPxl: [1 / p.w, 1 / p.h], uSrc: [1 / q.w, 1 / q.h], uA: 0.9 });
  }
  gl.disable(gl.BLEND);
  const fp = cam.z > 1.3 ? [cam.tx, cam.ty, cam.tz] : focP || [SX * 0.45, SY * 0.35, 0.14],
    want = Math.hypot(fp[0] - eye[0], fp[1] - eye[1], fp[2] - eye[2]);
  foc += (want - foc) * (Math.abs(want - foc) > 0.4 * want ? 0.4 : 0.09);
  to(null, cv.width, cv.height);
  use(P.post, {
    uT: rt.h1.t[0],
    uB: rt.bl[0].t[0],
    uOut: [cv.width, cv.height],
    uFoc: foc,
    uAp: H * 0.0065 * Math.min(2.4, Math.max(1, 3.6 / dist)),
    uFr: frameNo,
    uBloom: 0.1 + 0.22 * GLB.NIGHT + 0.25 * Math.min(1, flash),
    uExp: 1 + 0.55 * GLB.NIGHT,
  });
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
