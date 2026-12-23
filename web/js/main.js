'use strict';
/* Starts everything, then runs it. Resolution follows the frame rate. */

let dirty = 24,
  last = 0,
  ft = 16,
  slow = 0,
  thin = 1,
  trial = null;
/* the tests set this to step the world without drawing it */
let blind = false;
function size() {
  const d = Math.min(devicePixelRatio || 1, maxDpr),
    w = Math.max(2, Math.round(cv.clientWidth * d)),
    h = Math.max(2, Math.round(cv.clientHeight * d));
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
    dirty = 24;
    frameTank();
  }
  W = Math.max(2, Math.round(w * scale));
  H = Math.max(2, Math.round(h * scale));
}
function tick(t) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  let dt = Math.min(0.034, Math.max(0.004, (t - last) / 1000 || 0.016));
  const raw = t - last;
  last = t;
  /* drop resolution only while that buys speed: a phone in low power mode is capped at 30 whatever we draw */
  if (raw < 200) {
    ft += (raw - ft) * 0.05;
    if (trial && --trial.n <= 0) {
      if (ft > trial.ft * 0.93) {
        scale = trial.s;
        thin = trial.k;
        trial = { n: 1e9 };
      } else trial = null;
      slow = 0;
    } else if (!trial && ft > 22.5 && now > 1.5) {
      if (++slow > 40 && (scale > 0.55 || thin > 0.7)) {
        trial = { n: 50, ft, s: scale, k: thin };
        if (scale > 0.55) scale = Math.max(0.55, scale * 0.8);
        else thin = 0.65;
        slow = 0;
      }
    } else slow = 0;
  }
  frame(dt);
}
function frame(dt) {
  size();
  readPoll();
  aimZoom();
  const ca = [cam.az, cam.el, cam.z, cam.tx, cam.ty, cam.tz, base, shift].reduce((a, b) => a + b);
  const live = step(dt);
  if (puff) {
    puff = null;
    thud(0.55, 95);
  }
  camera(now);
  const cb = [cam.az, cam.el, cam.z, cam.tx, cam.ty, cam.tz, base, shift].reduce((a, b) => a + b);
  hum();
  const moved = Math.abs(ca - cb) > 1e-5;
  if (live || cam.shake || moved || dirty > 0) {
    dirty = live || moved ? 24 : dirty - 1;
    if (!blind) draw();
  }
}
try {
  boot();
  setSand(7);
  setSize(1);
  setGroup('pour');
  undoState();
  lightName();
  $('light').value = light;
  setMute(keep.get('mute', '0') === '1');
  if (calm) touched = true;
  hint('Press and hold on the sand to pour', 0);
  size();
  [cam.az, cam.el] = cam.home;
  cam.az2 = cam.az;
  cam.el2 = cam.el;
  cam.tx = SX / 2;
  cam.ty = SY / 2;
  base = base2;
  shift = shift2;
  camera(0);
  startUpdates();
  window.__ready = true;
  if (!Q.has('test')) requestAnimationFrame(tick);
} catch (e) {
  console.error(e);
  fail('The sand couldn’t start on this device’s graphics chip. ' + String(e.message || e).slice(0, 160));
}
