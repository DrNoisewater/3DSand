// Updates: looks at this repo's GitHub releases when the app opens, fetches a newer one in the background,
// and installs it when the player presses Restart, or when the app is next closed.
const { app, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');

module.exports = ({ window, quiet }) => {
  // status: idle, checking, latest, downloading, ready, offline, or dev when it runs from source
  let state = { version: app.getVersion(), status: app.isPackaged ? 'idle' : 'dev', next: null, percent: 0 };
  const set = s => {
    state = { ...state, ...s };
    const w = window();
    if (w && !w.isDestroyed()) w.webContents.send('update:state', state);
  };
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = !quiet;
  autoUpdater.allowPrerelease = false;
  autoUpdater.logger = null;
  autoUpdater.on('update-available', i => set({ status: 'downloading', next: i.version, percent: 0 }));
  autoUpdater.on('download-progress', p => set({ status: 'downloading', percent: Math.round(p.percent || 0) }));
  autoUpdater.on('update-downloaded', i => set({ status: 'ready', next: i.version, percent: 100 }));
  autoUpdater.on('update-not-available', () => set({ status: 'latest', next: null }));
  autoUpdater.on('error', e => {
    if (quiet) console.error(e);
    if (state.status !== 'ready') set({ status: 'offline' }); // no internet is no reason to stop playing
  });
  const check = async () => {
    if (!app.isPackaged || ['checking', 'downloading', 'ready'].includes(state.status)) return state;
    set({ status: 'checking' });
    try {
      await autoUpdater.checkForUpdates();
    } catch {
      /* the error event above has it */
    }
    return state;
  };
  ipcMain.handle('update:get', () => state);
  ipcMain.handle('update:check', check);
  ipcMain.handle('update:install', () => {
    if (state.status === 'ready') setImmediate(() => autoUpdater.quitAndInstall(true, true));
  });
  return {
    check,
    get state() {
      return state;
    },
    updater: autoUpdater,
  };
};
