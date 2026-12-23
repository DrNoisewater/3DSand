// Used by the tests and the release robot, never by players.
// SAND_SMOKE=full or start: opens the app and runs electron/checks.js (start skips the long part).
// SAND_SMOKE=update: pretends to be an old copy and checks that the newest release is found and downloaded;
// with SAND_SMOKE_INSTALL=1 a real old copy goes on to install it.
// The answer goes to the file in SAND_SMOKE_OUT, with a picture beside it.
const fs = require('fs');
const path = require('path');

module.exports = async ({ app, win, up }) => {
  const kind = process.env.SAND_SMOKE, out = process.env.SAND_SMOKE_OUT, errors = [];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const end = (ok, info) => {
    const r = JSON.stringify({ ok, kind, version: app.getVersion(), ...info, errors }, null, 2);
    console.log(r);
    if (out) fs.writeFileSync(out, r);
    app.exit(ok ? 0 : 1);
  };
  setTimeout(() => end(false, { why: 'it took too long', update: up.state }), kind === 'full' ? 1500000 : 540000);
  try {
    if (kind === 'update') {
      const u = up.updater, want = process.env.SAND_SMOKE_WANT || app.getVersion(), real = !!process.env.SAND_SMOKE_INSTALL;
      if (!real) u.currentVersion = new u.currentVersion.constructor('0.0.1');
      const there = () => up.state.status === 'ready' && up.state.next === want;
      // a new release can take a moment to show up
      for (let i = 0; i < 12 && !there(); i++) {
        if (i) await wait(8000);
        up.check();
        await wait(500);
        while (['checking', 'downloading'].includes(up.state.status)) await wait(250);
      }
      if (!there() || !real) return end(there(), { want, update: up.state });
      if (out) fs.writeFileSync(out, JSON.stringify({ ok: true, kind, version: app.getVersion(), want, installing: true }, null, 2));
      return u.quitAndInstall(true, false);
    }
    win.webContents.on('console-message', e => {
      if (e.level === 'error' && !/navigator\.vibrate/.test(e.message)) errors.push(String(e.message).slice(0, 400));
    });
    const js = s => win.webContents.executeJavaScript(s);
    while (!(await js('!!window.__ready || !document.getElementById("fail").hidden').catch(() => false))) await wait(250);
    if (!(await js('!!window.__ready'))) return end(false, { why: await js('document.getElementById("why").textContent') });
    const r = await js(`${fs.readFileSync(path.join(__dirname, 'checks.js'), 'utf8').trim()}(${kind !== 'full'})`);
    if (out) {
      await wait(4000);
      const pic = await win.webContents.capturePage().catch(() => null);
      if (pic) fs.writeFileSync(out.replace(/\.json$/, '') + '.png', pic.toPNG());
    }
    end(r.ok && !errors.length, { ...r, title: await js('document.title'), app: await js('!!window.sandApp') });
  } catch (e) {
    end(false, { why: String((e && e.stack) || e) });
  }
};
