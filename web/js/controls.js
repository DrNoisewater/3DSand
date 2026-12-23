'use strict';
/* Buttons, panel, keyboard, mouse and touch. */

let hintT = 0;
function hint(s, ms = 3600) {
  $('hint').textContent = s;
  $('hint').style.opacity = 1;
  clearTimeout(hintT);
  if (ms) hintT = setTimeout(hideHint, ms);
}
function hideHint() {
  $('hint').style.opacity = 0;
}
const mark = (box, f) => [...box.children].forEach((b) => b.setAttribute('aria-checked', !!f(b)));
function setGroup(k) {
  group = TOOLS.find((g) => g.k === k);
  mark($('tools'), (b) => b.dataset.k === k);
  $('sands').hidden = !group.sw;
  const o = group.o;
  $('opts').hidden = o.length < 2;
  (group.sw ? $('swr') : $('row')).append($('size'));
  $('row').hidden = o.length < 2 && !!group.sw;
  $('opts').innerHTML = o.map(([t, n]) => `<button role="radio" id="o-${t}" data-t="${t}">${n}</button>`).join('');
  $('size').hidden = ['pic'].includes(k) || tool === 'tilt';
  setTool(pickd[k] || o[0][0], 1);
}
function setTool(t, quiet) {
  tool = t;
  pickd[group.k] = t;
  mark($('opts'), (b) => b.dataset.t === t);
  $('word').hidden = t !== 'word';
  $('size').hidden = group.k === 'pic' || t === 'tilt';
  hint(group.o.find((x) => x[0] === t)[2]);
  if (touched) audio();
  if (t === 'mandala' && !quiet) {
    touched = true;
    rainPicture(mandala());
  }
  if (t === 'photo' && !quiet) $('file').click();
}
function setSand(i) {
  sand = i;
  mixClock = 0;
  mark($('sw'), (b) => +b.dataset.i === i);
  $('name').textContent = i < 7 ? SANDS[i].n : 'All seven, in layers';
  const c = i < 7 ? SANDS[i].c : SANDS[0].c,
    l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  root.style.setProperty('--sand', css(c));
  root.style.setProperty('--on', l > 0.42 ? '#1c1812' : '#fff');
}
const SIZES = [
  ['Small', 0.62],
  ['Medium', 1],
  ['Large', 1.55],
];
let sizeI = 1;
function setSize(i) {
  sizeI = i % 3;
  big = SIZES[sizeI][1];
  $('size').innerHTML = `<i style="--d:${[7, 12, 18][sizeI]}px"></i>`;
  $('size').setAttribute('aria-label', 'Tool size: ' + SIZES[sizeI][0]);
}
function undoState() {
  $('undo').disabled = !snaps.length;
}
const chips = (id, list, on, pick) => {
  const b = $(id);
  b.innerHTML = list.map(([k, n]) => `<button role="radio" id="${id}-${k}" data-k="${k}">${n}</button>`).join('');
  mark(b, (x) => x.dataset.k === on);
  b.onclick = (e) => {
    const x = e.target.closest('button');
    if (!x) return;
    mark(b, (y) => y === x);
    pick(x.dataset.k);
  };
};
$('tools').innerHTML = TOOLS.map((g) => `<button role="radio" data-k="${g.k}" id="t-${g.k}">${I(g.i)}${g.n}</button>`).join('');
$('sw').innerHTML = [
  ...SANDS.map((s) => css(s.c)),
  'conic-gradient(' + MIX.map((m, i) => `${css(SANDS[m].c)} ${(i / 7) * 360}deg ${((i + 1) / 7) * 360}deg`).join(',') + ')',
]
  .map(
    (b, i) =>
      `<button role="radio" id="s-${i}" data-i="${i}" aria-label="${i < 7 ? SANDS[i].n : 'All seven, in layers'}"><i style="background:${b}"></i></button>`,
  )
  .join('');
$('tools').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    sheet(0);
    audio();
    setGroup(b.dataset.k);
  }
};
$('opts').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    audio();
    setTool(b.dataset.t);
  }
};
$('sw').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) setSand(+b.dataset.i);
};
$('size').onclick = () => {
  setSize(sizeI + 1);
  hint('Tool size: ' + SIZES[sizeI][0].toLowerCase(), 1400);
};
$('word').oninput = (e) => {
  word = e.target.value.trim() || 'SAND';
};
$('word').onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') e.target.blur();
};
$('file').onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const u = URL.createObjectURL(f),
    i = new Image();
  i.onload = () => {
    touched = true;
    rainPicture(i);
    URL.revokeObjectURL(u);
  };
  i.onerror = () => {
    hint('That file didn’t open as a picture. Try a JPEG or PNG');
    URL.revokeObjectURL(u);
  };
  i.src = u;
};
$('undo').onclick = () => {
  undo();
  dirty = 24;
};
$('quake').onclick = () => {
  audio();
  touched = true;
  snap();
  quake = 1.5;
  thud(0.7, 60);
};
$('slow').onclick = () => {
  slowmo = !slowmo;
  $('slow').setAttribute('aria-pressed', slowmo);
  hint(slowmo ? 'Slow motion on' : 'Normal speed', 1500);
};
/* the panel */
function sheet(on) {
  const p = $('panel');
  p.hidden = !on;
  $('more').setAttribute('aria-expanded', !!on);
  document.body.classList.toggle('open', !!on);
}
$('more').onclick = () => sheet($('panel').hidden);
$('close').onclick = () => sheet(0);
$('light').value = light;
$('light').oninput = (e) => {
  touched = true;
  setLight(+e.target.value);
  keep.set('light', light);
  lightName();
};
for (const [e, o] of [
  ['pointerdown', 1],
  ['pointerup', 0],
  ['pointercancel', 0],
  ['blur', 0],
])
  $('light').addEventListener(e, () => $('panel').classList.toggle('peek', !!o));
function lightName() {
  $('lname').textContent =
    light < 0.12 ? 'Sunrise' : light < 0.38 ? 'Morning' : light < 0.6 ? 'Midday' : light < 0.83 ? 'Sunset' : 'Moonlight, and moving sand glows';
}
chips(
  'scene',
  Object.entries(SCENES).map(([k, v]) => [k, v[0]]),
  scene,
  (k) => {
    touched = true;
    snap();
    setScene(k);
    dirty = 24;
    hint(
      k === 'river' ? 'Water springs at one end and drains at the other' : k === 'island' ? 'Dig a channel and let the sea in' : SCENES[k][0],
      2600,
    );
  },
);
chips(
  'tank',
  [
    ['small', 'Small'],
    ['large', 'Large'],
    ['huge', 'Huge'],
  ],
  keep.get('tank', 'large'),
  (k) => {
    touched = true;
    buildTank(k);
    setScene(scene);
    undoState();
    keep.set('tank', k);
    home();
    dirty = 24;
  },
);
function setMute(m) {
  mute = m;
  if (nd.m) nd.m.gain.value = m ? 0 : 0.55;
  $('sound').setAttribute('aria-pressed', !m);
  $('sound').textContent = m ? 'Sound off' : 'Sound on';
  keep.set('mute', m ? 1 : 0);
}
$('sound').onclick = () => {
  audio();
  setMute(!mute);
};
let rs = 0;
$('reset').onclick = () => {
  touched = true;
  if (performance.now() - rs < 3000) {
    rs = 0;
    $('reset').textContent = 'Start over';
    snap();
    setScene(scene);
    dirty = 24;
    sheet(0);
    hint('Fresh tank. Undo brings the old one back');
  } else {
    rs = performance.now();
    $('reset').textContent = 'Tap again to clear';
    setTimeout(() => {
      $('reset').textContent = 'Start over';
    }, 3000);
  }
};
function home() {
  cam.az2 = cam.home[0];
  cam.el2 = cam.home[1];
  cam.z2 = 1;
  aimZoom.h = null;
  dirty = 24;
}
$('center').onclick = () => {
  home();
  sheet(0);
};
/* bigger still: nothing on screen but the tank */
function bare(on) {
  sheet(0);
  document.body.classList.toggle('bare', on);
  const e = root;
  try {
    if (on && e.requestFullscreen) e.requestFullscreen().catch(() => {});
    else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch {}
  frameTank();
  dirty = 24;
}
$('full').onclick = () => bare(true);
$('unfull').onclick = () => bare(false);
$('save').onclick = () => {
  sheet(0);
  draw();
  cv.toBlob((b) => {
    const u = URL.createObjectURL(b),
      a = document.createElement('a');
    a.href = u;
    a.download = '3d-sand.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  }, 'image/png');
};
$('again').onclick = () => location.reload();
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey) {
    if (e.key === 'z') {
      e.preventDefault();
      $('undo').click();
    }
    return;
  }
  if (e.altKey || /INPUT/.test(e.target.tagName)) return;
  const k = +e.key;
  if (k >= 1 && k <= 8) setGroup(TOOLS[k - 1].k);
  else if (e.key === 'q') $('quake').click();
  else if (e.key === 's') $('slow').click();
  else if (e.key === 'm') $('sound').click();
  else if (e.key === 'f') bare(!document.body.classList.contains('bare'));
  else if (e.key === 'Escape') {
    sheet(0);
    if (document.body.classList.contains('bare')) bare(false);
  } else if (e.key === 'ArrowLeft') cam.az2 -= 0.15;
  else if (e.key === 'ArrowRight') cam.az2 += 0.15;
  else if (e.key === 'ArrowUp') cam.el2 = Math.min(1.5, cam.el2 + 0.08);
  else if (e.key === 'ArrowDown') cam.el2 = Math.max(0.12, cam.el2 - 0.08);
  else return;
  dirty = 24;
});
const lift = (e) => (e.pointerType === 'touch' && ['pour', 'wet', 'stream'].includes(tool) ? 30 : 0);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  document.activeElement?.blur?.();
  if (!$('panel').hidden) {
    sheet(0);
    return;
  }
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {}
  ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  dirty = 24;
  if (ptr.size >= 2) {
    if (act) {
      if (heldBall) {
        balls.splice(balls.indexOf(heldBall), 1);
        heldBall = null;
      }
      act = null;
    }
    orbit = { two: 1 };
    return;
  }
  const h = e.button || e.shiftKey ? null : pick(e.clientX, e.clientY - lift(e));
  if (!h) {
    orbit = {};
    if (!e.button) {
      touched = true;
      hideHint();
      audio();
    }
    return;
  }
  act = { id: e.pointerId, hit: h, x0: e.clientX, y0: e.clientY, tilt: tool === 'tilt' ? [0, 0] : null };
  if (!startTool(act) && tool !== 'tilt') act = null;
});
cv.addEventListener('pointermove', (e) => {
  const p = ptr.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  if (orbit) {
    dirty = 24;
    told = 2;
    if (ptr.size >= 2) {
      const o = [...ptr.entries()].find(([k]) => k !== e.pointerId)[1],
        d0 = Math.hypot(p.x - o.x, p.y - o.y),
        d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      cam.z2 = Math.min(5.5, Math.max(0.75, cam.z2 * (d1 / Math.max(d0, 20))));
      turn(dx / 2, dy / 2);
    } else turn(dx, dy);
  } else if (act && act.id === e.pointerId) {
    if (act.tilt) {
      let x = (e.clientX - act.x0) / 150,
        y = (act.y0 - e.clientY) / 150;
      const l = Math.hypot(x, y),
        m = l > 0.8 ? 0.8 / l : 1;
      x *= m;
      y *= m;
      const F2 = [Math.cos(cam.az + Math.PI), Math.sin(cam.az + Math.PI)],
        R2 = [F2[1], -F2[0]];
      act.tilt = [R2[0] * x + F2[0] * y, R2[1] * x + F2[1] * y];
    } else {
      const h = pick(e.clientX, e.clientY - lift(e));
      if (h) act.hit = h;
    }
  }
  p.x = e.clientX;
  p.y = e.clientY;
});
function turn(dx, dy) {
  const k = 0.0062 / Math.sqrt(cam.z2);
  cam.az2 -= dx * k;
  cam.el2 = Math.min(1.5, Math.max(0.12, cam.el2 + dy * k * 0.8));
}
const up = (e) => {
  if (touched) audio();
  ptr.delete(e.pointerId);
  if (act && act.id === e.pointerId) endTool();
  if (!ptr.size) orbit = null;
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    cam.z2 = Math.min(5.5, Math.max(0.75, cam.z2 * Math.exp(-e.deltaY * 0.0012)));
    dirty = 24;
  },
  { passive: false },
);
function aimZoom() {
  /* zoom in towards the last place touched */ const k = Math.min(1, Math.max(0, (cam.z - 1) / 1.2)),
    h = (act && act.hit) || aimZoom.h;
  if (act && act.hit) aimZoom.h = act.hit;
  const c = [SX / 2, SY / 2],
    t = h ? [c[0] + (h.x - c[0]) * k, c[1] + (h.y - c[1]) * k, 0.13 + (h.z - 0.09) * k * 0.6] : [...c, 0.13];
  cam.tx += (t[0] - cam.tx) * 0.05;
  cam.ty += (t[1] - cam.ty) * 0.05;
  cam.tz += (t[2] - cam.tz) * 0.05;
}
