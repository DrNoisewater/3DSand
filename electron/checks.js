// Runs inside the page (it opens with ?test, so nothing moves until this says so) and answers {ok, checks}.
// Used by `npm test` and by the release robot. The page's own names (step, sand heights, tools) are all in reach here.
(async quick => {
  const checks = [], add = (name, ok, info) => checks.push({ name, ok: !!ok, info });
  const read = f => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.f);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    const a = new Float32Array(f.w * f.h * 4);
    gl.readPixels(0, 0, f.w, f.h, gl.RGBA, gl.FLOAT, a);
    return a;
  };
  /* average depth of sand and water, how much sand is moving, and any broken numbers */
  const look = () => {
    const s = read(st[0]), w = read(wa[0]), n = s.length / 4, r = { sand: 0, moving: 0, water: 0, top: 0, bad: 0 };
    for (let i = 0; i < s.length; i += 4) {
      const h = s[i] + s[i + 1];
      if (!(h > -0.01 && h < 1) || !(w[i] >= 0 && w[i] < 1)) r.bad++;
      r.sand += (h + w[i + 3]) / n;
      r.moving += s[i + 1] / n;
      r.water += w[i] / n;
      r.top = Math.max(r.top, h);
    }
    return r;
  };
  const run = async (n, dt = 1 / 60) => {
    blind = true;
    for (let i = 0; i < n; i++) {
      frame(dt);
      if (gl.isContextLost()) throw new Error('the graphics context was lost');
      if (i % 4 === 3) {
        /* wait for the graphics to catch up, or a slow machine falls minutes behind */
        gl.bindFramebuffer(gl.FRAMEBUFFER, st[0].f);
        gl.readBuffer(gl.COLOR_ATTACHMENT0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
        await new Promise(r => setTimeout(r, 0));
      }
    }
    blind = false;
  };
  const start = (t, x, y) => {
    const g = TOOLS.find(g => g.o.some(o => o[0] === t));
    setGroup(g.k);
    setTool(t, 1);
    act = { id: 1, hit: { x, y, z: hAt(x, y) }, tilt: t === 'tilt' ? [0.5, 0.2] : null };
    if (!startTool(act) && t !== 'tilt') act = null;
  };
  try {
    touched = true;
    let broken = [];
    for (const k in P)
      try {
        ready(P[k]);
      } catch (e) {
        broken.push(String(e.message).slice(0, 300));
      }
    add('every shader builds', !broken.length, broken);

    /* pour one colour on flat ground: nothing lost, a natural slope, and it comes to rest */
    setScene('flat');
    setSand(0);
    await run(4);
    const a = look();
    start('pour', SX / 2, SY / 2);
    await run(150);
    endTool();
    await run(150);
    const b = look(), want = (150 / 60) * 0.00095 / (SX * SY), got = b.sand - a.sand, cone = (hAt(SX / 2 + 0.03, SY / 2) - hAt(SX / 2 + 0.09, SY / 2)) / 0.06, slope = (Math.atan(cone) * 180) / Math.PI;
    add('pouring adds the right amount of sand', Math.abs(got / want - 1) < 0.12, { got, want });
    add('the pile has a natural slope', slope > 20 && slope < 38, { slope });
    add('the pile comes to rest', b.moving < 2e-6 && !b.bad, b);
    await run(60);
    add('no sand goes missing at rest', Math.abs(look().sand - b.sand) < 1e-5, { before: b.sand, after: look().sand });

    /* undo gives back the tank from before the pour */
    undo();
    await run(3);
    add('undo works', Math.abs(look().sand - a.sand) < 2e-5, { before: a.sand, after: look().sand });

    if (!quick) {
      for (const k in SCENES) {
        setScene(k);
        await run(12);
        const r = look();
        add('landscape: ' + k, !r.bad && r.sand > 0.03 && (k === 'island' || k === 'river') === r.water > 0, r);
      }
      /* mandalas are random, so draw plenty: nearly one in three used to fail */
      let odd = [];
      for (let i = 0; i < 300; i++)
        try {
          mandala();
        } catch (e) {
          odd.push(String(e.message));
        }
      add('300 mandalas, each different', !odd.length, { failed: odd.length, first: odd[0] });
      setScene('dunes');
      await run(4);
      for (const g of TOOLS)
        for (const [t] of g.o) {
          if (t === 'photo') continue; /* opens a file window */
          start(t, SX * 0.55, SY * 0.45);
          for (let i = 0; i < 3 && act && act.hit; i++) {
            act.hit = { x: SX * (0.55 - i * 0.05), y: SY * 0.45, z: act.hit.z };
            await run(4);
          }
          endTool();
          await run(14);
          const r = look();
          add('tool: ' + t, !r.bad && r.sand > 0.02, r);
        }
      for (const k in TANKS) {
        buildTank(k);
        setScene('dunes');
        await run(6);
        add('tank: ' + k, !look().bad, D);
      }
      buildTank('large');
    }

    /* leave something nice for the picture */
    setScene('island');
    home();
    [cam.az, cam.el] = cam.home;
    setSand(1);
    start('castle', SX * 0.5, SY * 0.52);
    await run(60);
    start('ball', SX * 0.72, SY * 0.4);
    await run(12);
    endTool();
    await run(60);
    hideHint();
    dirty = 24;
    frame(1 / 60);
    /* look at the finished picture: sand should be warm, bright and full of grain, not one flat colour */
    const w = cv.width >> 2, h = cv.height >> 2, px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels((cv.width - w) >> 1, (cv.height - h) >> 1, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let red = 0, blue = 0, light = 0, rough = 0;
    for (let i = 0; i < px.length; i += 4) {
      red += px[i];
      blue += px[i + 2];
      light += px[i + 1];
      if (i > 3) rough += Math.abs(px[i + 1] - px[i - 3]);
    }
    const n = px.length / 4, pic = { red: red / n, green: light / n, blue: blue / n, grain: rough / n };
    add('the picture shows sand', pic.green > 40 && pic.red > pic.blue * 1.05 && pic.grain > 2, pic);
    const g = gl.getError();
    add('no graphics errors', g === 0 && !gl.isContextLost(), g);
  } catch (e) {
    add('ran to the end', false, String((e && e.stack) || e));
  }
  /* a few ordinary frames, so there is something to photograph */
  for (let i = 0; i < 4; i++)
    await new Promise(r =>
      requestAnimationFrame(() => {
        dirty = 24;
        frame(1 / 60);
        r();
      }),
    );
  return { ok: checks.every(c => c.ok), checks };
})
