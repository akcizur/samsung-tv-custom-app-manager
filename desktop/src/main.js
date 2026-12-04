import { app, BrowserWindow, clipboard, dialog, ipcMain, safeStorage } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import https from 'node:https';
import { SamsungRemoteClient } from './lib/remote-client.js';
import { SdbManager } from './lib/sdb.js';
import { DeviceStore } from './lib/device-store.js';
import { REMOTE_KEYS, validateHost } from './lib/validation.js';
import { discoverSamsungTvs, getLocalIPv4Addresses, getLocalIPv4ForTarget } from './lib/network-discovery.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let mainWindow;
const remote = new SamsungRemoteClient();
const sdb = new SdbManager();
let store;
let activeHost = '';
let pendingDeviceSave = Promise.resolve();

function sendStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('tv:status', payload);
}

remote.on('status', sendStatus);
remote.on('connected', ({ host, token, payload }) => {
  activeHost = host;
  pendingDeviceSave = (async () => {
    try {
      const data = payload?.data ?? {};
      await store.save({ host, token, name: data?.device?.name ?? 'Samsung TV', model: data?.device?.modelName ?? '' });
    } catch (error) {
      sendStatus({ state: 'warning', message: error.message });
    }
  })();
  sendStatus({ state: 'connected', host, paired: true });
});
remote.on('disconnected', ({ host } = {}) => {
  if (!host || activeHost === host) {
    activeHost = '';
    sendStatus({ state: 'disconnected', host });
  }
});
remote.on('error-state', (error) => sendStatus({ state: 'error', message: error.message }));

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 1050,
    minHeight: 720,
    backgroundColor: '#0b0c0e',
    title: 'Samsung TV Manager',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  mainWindow.webContents.on('preload-error', (_event, preloadPath, error) => {
    console.error('Samsung TV Manager preload failed:', preloadPath, error);
    dialog.showErrorBox('Samsung TV Manager – chyba při spuštění', `Nepodařilo se načíst zabezpečený komunikační modul aplikace.\n\n${error?.message ?? error}`);
  });
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('Samsung TV Manager renderer stopped:', details);
    sendStatus({ state: 'error', message: 'Uživatelské rozhraní se neočekávaně ukončilo. Restartuj aplikaci.' });
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });
  mainWindow.loadFile(path.join(__dirname, 'ui', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}

function requestJson(host, port, secure) {
  return new Promise((resolve, reject) => {
    const transport = secure ? https : http;
    const req = transport.get({
      hostname: host,
      port,
      path: '/api/v2/',
      timeout: 3500,
      rejectUnauthorized: false,
      headers: { Accept: 'application/json' }
    }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => {
        try { resolve(JSON.parse(body)); } catch { reject(new Error(`TV vrátila neplatnou odpověď (${response.statusCode}).`)); }
      });
    });
    req.on('timeout', () => req.destroy(new Error('Vypršel časový limit připojení.')));
    req.on('error', reject);
  });
}

ipcMain.handle('clipboard:write-text', (_event, text) => {
  const value = String(text ?? '');
  if (!value || value.length > 64 || /[\r\n\0]/.test(value)) {
    throw new Error('Neplatný text pro schránku.');
  }
  clipboard.writeText(value);
  return true;
});
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('devices:list', () => store.list());
ipcMain.handle('devices:remove', async (_event, host) => {
  if (activeHost === host) remote.disconnect();
  return store.remove(host);
});
ipcMain.handle('tv:connect', async (_event, host) => {
  const token = await store.getToken(host);
  const connection = await remote.connect({ host, token });
  await pendingDeviceSave;
  return connection;
});
ipcMain.handle('tv:disconnect', () => { remote.disconnect(); activeHost = ''; return true; });
ipcMain.handle('tv:key', (_event, key) => {
  if (!Object.values(REMOTE_KEYS).includes(key)) throw new Error('Nepovolený povel ovladače.');
  remote.sendKey(key);
  return true;
});
ipcMain.handle('tv:discover', async () => discoverSamsungTvs());
ipcMain.handle('network:info', (_event, targetHost = '') => ({ addresses: getLocalIPv4Addresses(), bestAddress: getLocalIPv4ForTarget(targetHost) }));
ipcMain.handle('tv:probe', async (_event, host) => {
  if (!validateHost(host)) throw new Error('Zadej platnou IP adresu nebo název zařízení.');
  try {
    const response = await requestJson(host, 8001, false);
    const device = response?.device ?? response;
    const info = {
      reachable: true,
      name: device?.name ?? 'Samsung TV',
      model: device?.modelName ?? device?.model ?? '',
      id: device?.id ?? '',
      ip: host
    };
    await store.save({ host, name: info.name, model: info.model });
    return info;
  } catch (firstError) {
    try {
      const response = await requestJson(host, 8002, true);
      const device = response?.device ?? response;
      const info = { reachable: true, name: device?.name ?? 'Samsung TV', model: device?.modelName ?? '', id: device?.id ?? '', ip: host };
      await store.save({ host, name: info.name, model: info.model });
      return info;
    } catch {
      throw new Error(`TV na ${host} neodpovídá na diagnostiku. Zkontroluj stejnou Wi-Fi/LAN a IP adresu. (${firstError.message})`);
    }
  }
});
ipcMain.handle('sdb:tools', () => sdb.refreshTools());
ipcMain.handle('sdb:connect', (_event, host) => sdb.connect(host));
ipcMain.handle('sdb:devices', () => sdb.devices());
ipcMain.handle('dialog:wgt', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Vybrat Tizen WGT balíček',
    properties: ['openFile'],
    filters: [{ name: 'Tizen Widget', extensions: ['wgt'] }]
  });
  return result.canceled ? null : result.filePaths[0];
});
ipcMain.handle('sdb:install', (_event, payload) => sdb.install(payload));
ipcMain.handle('sdb:run', (_event, payload) => sdb.runApp(payload));
ipcMain.handle('sdb:uninstall', (_event, payload) => sdb.uninstall(payload));
ipcMain.handle('sdb:apps', (_event, payload) => sdb.listApps(payload));

app.whenReady().then(() => {
  store = new DeviceStore({ app, safeStorage });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
}).catch((error) => {
  console.error('Samsung TV Manager failed to initialize:', error);
  dialog.showErrorBox('Samsung TV Manager – chyba při spuštění', error?.stack ?? error?.message ?? String(error));
  app.quit();
});

app.on('before-quit', () => remote.disconnect());
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
