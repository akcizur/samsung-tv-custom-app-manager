// Electron 45 sandboxed preloads execute as plain scripts, not ESM modules.
// Keep this file self-contained: sandboxed require() can load only Electron.
const { contextBridge, ipcRenderer } = require('electron');

const api = Object.freeze({
  getVersion: () => ipcRenderer.invoke('app:version'),\n  copyText: (text) => ipcRenderer.invoke('clipboard:write-text', text),
  getDevices: () => ipcRenderer.invoke('devices:list'),
  removeDevice: (host) => ipcRenderer.invoke('devices:remove', host),
  connectTv: (host) => ipcRenderer.invoke('tv:connect', host),
  disconnectTv: () => ipcRenderer.invoke('tv:disconnect'),
  sendKey: (key) => ipcRenderer.invoke('tv:key', key),
  probeTv: (host) => ipcRenderer.invoke('tv:probe', host),
  discoverTvs: () => ipcRenderer.invoke('tv:discover'),
  getNetworkInfo: (targetHost = '') => ipcRenderer.invoke('network:info', targetHost),
  onTvStatus: (callback) => {
    if (typeof callback !== 'function') throw new TypeError('Callback must be a function.');
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('tv:status', listener);
    return () => ipcRenderer.removeListener('tv:status', listener);
  },
  locateTools: () => ipcRenderer.invoke('sdb:tools'),
  connectSdb: (host) => ipcRenderer.invoke('sdb:connect', host),
  getSdbDevices: () => ipcRenderer.invoke('sdb:devices'),
  selectWgt: () => ipcRenderer.invoke('dialog:wgt'),
  installWgt: (payload) => ipcRenderer.invoke('sdb:install', payload),
  runApp: (payload) => ipcRenderer.invoke('sdb:run', payload),
  uninstallApp: (payload) => ipcRenderer.invoke('sdb:uninstall', payload),
  listApps: (payload) => ipcRenderer.invoke('sdb:apps', payload)
});

contextBridge.exposeInMainWorld('tvManager', api);
