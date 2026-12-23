// The only things the page can ask the app for.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('sandApp', {
  update: () => ipcRenderer.invoke('update:get'),
  check: () => ipcRenderer.invoke('update:check'),
  install: () => ipcRenderer.invoke('update:install'),
  onUpdate: f => {
    ipcRenderer.on('update:state', (e, s) => f(s));
  },
});
