import { app, BrowserWindow, clipboard, dialog, ipcMain, safeStorage } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SamsungRemoteClient } from './lib/remote-client.js';
import { SdbManager } from './lib/sdb.js';
import { DeviceStore } from './lib/device-store.js';
import { REMOTE_KEYS, validateTvHost } from './lib/validation.js';
import { discoverSamsungTvs, probeSamsungTv, getLocalIPv4Addresses, getLocalIPv4ForTarget } from './lib/network-discovery.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const hasSingleInstanceLock = app.requestSingleInstanceLock();
let mainWindow;
const remote = new SamsungRemoteClient();
const sdb = new SdbManager();
let store;
let activeHost = '';
let connectionAttemptId = 0;

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
}

function sendStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send('tv:status', payload);
  }
}

remote.on('status', sendStatus);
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
    dialog.showErrorBox('Samsung TV Manager – chyba při spuštění', 'Nepodařilo se načíst zabezpečený komunikační modul aplikace.\n\n' + (error?.message ?? error));
  });
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('Samsung TV Manager renderer stopped:', details);
    sendStatus({ state: 'error', message: 'Uživatelské rozhraní se neočekávaně ukončilo. Restartuj aplikaci.' });
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  const allowedDocument = pathToFileURL(path.join(__dirname, 'ui', 'index.html')).href;
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== allowedDocument) event.preventDefault();
  });
  mainWindow.loadFile(path.join(__dirname, 'ui', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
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
  if (!validateTvHost(host)) throw new Error('Neplatná lokální IPv4 adresa televizoru.');
  if (activeHost === host || remote.host === host) {
    connectionAttemptId += 1;
    remote.disconnect();
  }
  return store.remove(host);
});
ipcMain.handle('tv:connect', async (_event, host) => {
  if (!validateTvHost(host)) throw new Error('Zadej lokální IPv4 adresu televizoru.');
  const attemptId = ++connectionAttemptId;
  let token = '';
  try {
    token = await store.getToken(host);
  } catch (error) {
    // Damaged local storage must not prevent a new manually approved TV session.
    sendStatus({ state: 'warning', message: error.message });
  }
  if (attemptId !== connectionAttemptId) throw new Error('Připojování bylo zrušeno.');

  activeHost = '';
  const connection = await remote.connect({ host, token });
  if (attemptId !== connectionAttemptId) throw new Error('Připojování bylo zrušeno.');
  if (!remote.isConnected(host)) {
    throw new Error('Televizor ukončil spojení dříve, než se dokončilo připojení.');
  }

  let saved = false;
  try {
    const device = connection.payload?.data?.device ?? {};
    await store.save({
      host,
      token: connection.token,
      name: device.name ?? 'Samsung TV',
      model: device.modelName ?? ''
    });
    saved = true;
  } catch (error) {
    // The active session remains usable even if Windows secure storage is unavailable.
    sendStatus({ state: 'warning', message: error.message });
  }

  if (attemptId !== connectionAttemptId) throw new Error('Připojování bylo zrušeno.');
  if (!remote.isConnected(host)) {
    if (activeHost === host) activeHost = '';
    throw new Error('Televizor se během ukládání párování odpojil. Zkus připojení znovu.');
  }

  activeHost = host;
  const paired = Boolean(connection.token || token);
  sendStatus({ state: 'connected', host, paired, saved });
  return { host, port: connection.port, paired, saved };
});
ipcMain.handle('tv:disconnect', () => {
  connectionAttemptId += 1;
  remote.disconnect();
  activeHost = '';
  return true;
});
ipcMain.handle('tv:key', (_event, key) => {
  if (!Object.values(REMOTE_KEYS).includes(key)) throw new Error('Nepovolený povel ovladače.');
  remote.sendKey(key);
  return true;
});
ipcMain.handle('tv:discover', async () => discoverSamsungTvs());
ipcMain.handle('network:info', (_event, targetHost = '') => ({
  addresses: getLocalIPv4Addresses(),
  bestAddress: getLocalIPv4ForTarget(targetHost)
}));
ipcMain.handle('tv:probe', async (_event, host) => {
  if (!validateTvHost(host)) throw new Error('Zadej lokální IPv4 adresu televizoru.');
  const info = await probeSamsungTv(host);
  try {
    await store.save({ host, name: info.name, model: info.model });
  } catch (error) {
    sendStatus({ state: 'warning', message: error.message });
  }
  return { reachable: true, ip: info.host, ...info };
});
ipcMain.handle('sdb:tools', () => sdb.refreshTools());
ipcMain.handle('sdb:connect', (_event, host) => sdb.connect(host));
ipcMain.handle('sdb:devices', () => sdb.devices());
ipcMain.handle('dialog:wgt', async () => {
  if (!mainWindow || mainWindow.isDestroyed()) throw new Error('Okno aplikace už není dostupné.');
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
  if (!hasSingleInstanceLock) return;
  store = new DeviceStore({ app, safeStorage });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
}).catch((error) => {
  console.error('Samsung TV Manager failed to initialize:', error);
  dialog.showErrorBox('Samsung TV Manager – chyba při spuštění', error?.stack ?? error?.message ?? String(error));
  app.quit();
});

app.on('before-quit', () => { connectionAttemptId += 1; remote.disconnect(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
