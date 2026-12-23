// The Windows app: one window showing web/ from the app's own files, plus the update check.
const { app, BrowserWindow, Menu, protocol, net, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const updates = require('./updates.cjs');
const smoke = process.env.SAND_SMOKE ? require('./smoke.cjs') : null;

const WEB = path.join(__dirname, '..', 'web');
// app:// behaves like a normal website, so saved settings and pictures all work
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const CSP = "default-src 'self' blob: data:; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'";
app.commandLine.appendSwitch('force_high_performance_gpu'); // laptops with two graphics chips: use the fast one
if (smoke) {
  // the robot has no graphics card
  for (const [k, v] of [['use-gl', 'angle'], ['use-angle', 'swiftshader'], ['enable-unsafe-swiftshader'], ['ignore-gpu-blocklist'], ['disable-gpu-watchdog']]) app.commandLine.appendSwitch(k, v || '');
  app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'sand-smoke-')));
}

const keep = () => path.join(app.getPath('userData'), 'window.json');
function lastWindow() {
  try {
    const w = JSON.parse(fs.readFileSync(keep(), 'utf8'));
    return { width: Math.max(480, w.width | 0), height: Math.max(560, w.height | 0), max: !!w.max };
  } catch {
    return { width: 1440, height: 900, max: false };
  }
}

let win = null;
function create() {
  const was = smoke ? { width: 960, height: 640 } : lastWindow();
  win = new BrowserWindow({
    width: was.width,
    height: was.height,
    minWidth: 480,
    minHeight: 560,
    backgroundColor: '#22312f',
    title: '3D Sand',
    icon: process.platform === 'linux' ? path.join(__dirname, '..', 'build', 'icon.png') : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  if (was.max) win.maximize();
  win.on('close', () => {
    try {
      fs.writeFileSync(keep(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() }));
    } catch {
      /* the size is only a convenience */
    }
  });
  win.on('closed', () => {
    win = null;
  });
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type === 'keyDown' && k.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
  // links open in the browser, and this window never leaves the sand
  const out = url => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
  };
  win.webContents.setWindowOpenHandler(({ url }) => {
    out(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://sand/')) {
      e.preventDefault();
      out(url);
    }
  });
  win.loadURL('app://sand/index.html' + (smoke ? '?test&cells=40000&dpr=1' + (process.env.SAND_SMOKE === 'full' ? '&phone' : '') : ''));
  return win;
}

if (!app.requestSingleInstanceLock()) app.quit(); // opening it twice brings the first window forward
else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', async req => {
      const u = new URL(req.url);
      const p = decodeURIComponent(u.pathname);
      const file = path.normalize(path.join(WEB, p === '/' ? 'index.html' : p));
      if (u.host !== 'sand' || !file.startsWith(WEB + path.sep) || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
      const r = await net.fetch(pathToFileURL(file).toString());
      const h = new Headers(r.headers);
      h.set('Content-Security-Policy', CSP);
      h.set('Cache-Control', 'no-store');
      return new Response(r.body, { status: r.status, headers: h });
    });
    session.defaultSession.setPermissionRequestHandler((w, what, yes) => yes(what === 'fullscreen'));
    const up = updates({ window: () => win, quiet: !!smoke });
    create();
    if (smoke) smoke({ app, win, up });
    else up.check();
    app.on('activate', () => {
      if (!win) create();
    });
  });
  app.on('window-all-closed', () => app.quit());
}
