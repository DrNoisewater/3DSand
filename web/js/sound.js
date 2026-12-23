'use strict';
/* Sound. All of it is filtered noise, made on the spot. */

let ac = null,
  mute = false,
  nd = {};
function audio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nd.b = b;
    nd.m = ac.createGain();
    nd.m.gain.value = mute ? 0 : 0.55;
    nd.m.connect(ac.destination);
    const mk = (f, q, t = 'bandpass') => {
      const s = ac.createBufferSource();
      s.buffer = b;
      s.loop = true;
      const l = ac.createBiquadFilter();
      l.type = t;
      l.frequency.value = f;
      l.Q.value = q;
      const g = ac.createGain();
      g.gain.value = 0;
      s.connect(l).connect(g).connect(nd.m);
      s.start(0, Math.random() * 2);
      return { l, g: g.gain };
    };
    nd.pour = mk(5200, 0.5);
    nd.slide = mk(2100, 0.45);
    nd.wind = mk(420, 1.4);
    nd.water = mk(3000, 0.9);
  } catch {
    ac = null;
  }
}
function hum() {
  if (!ac) return;
  const t = ac.currentTime,
    s = (n, v) => nd[n].g.setTargetAtTime(v, t, 0.06);
  s('pour', pouring * (0.13 + 0.03 * Math.random()));
  s('slide', Math.min(0.2, Math.max(0, flowSum - (pouring ? 120 : 10)) * 0.00022 + slide * 0.13 + (quake > 0 ? 0.22 : 0)));
  s('wind', windOn * (0.35 + 0.15 * Math.sin(now * 2.3)));
  nd.wind.l.frequency.setTargetAtTime(420 + 220 * Math.sin(now * 1.7) * Math.sin(now * 0.9), t, 0.2);
  s('water', Math.max(streaming * 0.13, Math.min(0.07, watSum * 0.00004 * (spring[3] ? 2 : 1))));
}
function thud(v, f) {
  if (!ac) return;
  const t = ac.currentTime,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.frequency.setValueAtTime(f * 1.6, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.13);
  g.gain.setValueAtTime(Math.min(1, v) * 0.8, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
  o.connect(g).connect(nd.m);
  o.start(t);
  o.stop(t + 0.26);
  const s = ac.createBufferSource(),
    l = ac.createBiquadFilter(),
    q = ac.createGain();
  s.buffer = nd.b;
  l.type = 'lowpass';
  l.frequency.value = 2600;
  q.gain.setValueAtTime(v * 0.35, t);
  q.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
  s.connect(l).connect(q).connect(nd.m);
  s.start(t, Math.random() * 2);
  s.stop(t + 0.4);
}
function clink(v) {
  if (!ac) return;
  const t = ac.currentTime;
  for (const [f, a] of [
    [2350, 1],
    [3790, 0.6],
    [5480, 0.35],
  ]) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.value = f * (1 + Math.random() * 0.02);
    g.gain.setValueAtTime(Math.min(0.16, v * 0.1) * a, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.35);
    o.connect(g).connect(nd.m);
    o.start(t);
    o.stop(t + 0.4);
  }
}

function whoosh() {
  if (!ac) return;
  const t = ac.currentTime,
    s = ac.createBufferSource(),
    l = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = nd.b;
  l.type = 'bandpass';
  l.Q.value = 1.1;
  l.frequency.setValueAtTime(2600, t);
  l.frequency.exponentialRampToValueAtTime(420, t + 0.55);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.48);
  g.gain.linearRampToValueAtTime(0, t + 0.62);
  s.connect(l).connect(g).connect(nd.m);
  s.start(t);
  s.stop(t + 0.7);
}
function boomSound() {
  thud(1.2, 46);
  if (!ac) return;
  const t = ac.currentTime,
    s = ac.createBufferSource(),
    l = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = nd.b;
  s.loop = true;
  l.type = 'lowpass';
  l.frequency.setValueAtTime(1900, t);
  l.frequency.exponentialRampToValueAtTime(90, t + 1.4);
  g.gain.setValueAtTime(1.1, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.7);
  s.connect(l).connect(g).connect(nd.m);
  s.start(t);
  s.stop(t + 1.8);
}
function splash(v) {
  if (!ac) return;
  const t = ac.currentTime,
    s = ac.createBufferSource(),
    l = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = nd.b;
  l.type = 'bandpass';
  l.Q.value = 0.8;
  l.frequency.setValueAtTime(900, t);
  l.frequency.exponentialRampToValueAtTime(3200, t + 0.18);
  g.gain.setValueAtTime(v * 0.5, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  s.connect(l).connect(g).connect(nd.m);
  s.start(t, Math.random() * 2);
  s.stop(t + 0.5);
}
