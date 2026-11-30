const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let language = 'cs';
let activeHost = '';
let selectedWgt = '';
let busy = false;
let discoveredDevices = [];
let autoSdbAttemptedHost = '';

if (!window.tvManager) {
  document.body.innerHTML = '<main style="max-width:760px;margin:12vh auto;padding:32px;color:#eee;font:16px/1.6 system-ui"><h1>Samsung TV Manager se nepodařilo spustit</h1><p>Chybí zabezpečený komunikační modul aplikace. Zavři aplikaci a nainstaluj aktuální verzi. Pokud problém přetrvá, odešli diagnostický log.</p></main>';
  throw new Error('Electron preload bridge is unavailable.');
}

const translations = {
  cs: {
    brandEyebrow: 'DEVICE CONTROL / TIZEN', discover: 'Najít TV automaticky', autoReady: 'AUTOMATICKÉ HLEDÁNÍ PŘIPRAVENO', searching: 'HLEDÁM V SÍTI…', notFound: 'Samsung TV nebyla v lokální síti nalezena.', foundOne: 'Televizor nalezen. Spouštím připojení…', foundMany: 'Nalezeno více televizorů. Vyber správný televizor.', offline: 'Odpojeno', deviceHeading: 'ZAŘÍZENÍ', connectTitle: 'Připojit televizor', ipLabel: 'IP adresa televizoru', check: 'Ověřit', notChecked: 'Zatím neověřeno', pairConnect: 'Spárovat / připojit', disconnect: 'Odpojit', pairHelp: 'Při prvním připojení potvrď povolení ovládání na obrazovce televizoru.', savedDevices: 'ULOŽENÁ ZAŘÍZENÍ', knownTvs: 'Známé televizory', noDevices: 'Zatím žádná uložená TV.', remoteLabel: 'REMOTE API / 8002', remoteTitle: 'Dálkový ovladač', ok: 'OK', volume: 'HLASITOST', channels: 'KANÁLY', remoteHint: 'Povely fungují po spárování v lokální síti. Některé klávesy závisí na firmware TV.', developerHeading: 'VÝVOJÁŘSKÉ NÁSTROJE', developerTitle: 'Správa aplikací', sdkStatus: 'SDK STATUS', toolchain: 'Tizen toolchain', detect: 'Detekovat', sdbConnect: 'SDB connect', deviceSerial: 'Připojené zařízení', developerModeHint: 'Developer Mode musí být povolený v Apps na TV. Do pole Developer IP zadej IP adresu tohoto počítače.', packageManager: 'WGT PACKAGE MANAGER', installWgt: 'Instalace balíčku', chooseWgt: 'Vyber .wgt soubor…', browse: 'Vybrat', install: 'Instalovat do TV', appIdLabel: 'Application ID', launch: 'Spustit', uninstall: 'Odinstalovat', listApps: 'Výpis aplikací', firstSetup: 'PRVNÍ NASTAVENÍ', developerSetup: 'Aktivace Developer Mode', setupStep1: 'TV → Apps → rychle zadej 12345.', setupStep2: 'Zapni Developer Mode a zadej IPv4 tohoto PC.', setupStep3: 'Restartuj TV a povol připojení při prvním SDB požadavku.', setupStep4: 'V aplikaci spusť SDB connect na IP televizoru.', limitsHint: 'Aplikace nepovoluje root přístup ani přímou změnu uzavřených servisních nastavení.', footerSecurity: 'Párovací token je ukládán pomocí Windows secure storage.', savedConnect: 'Připojit', forget: 'Odebrat', online: 'Připojeno', waiting: 'Čeká na potvrzení na TV…', notConnected: 'Neaktivní', checking: 'Kontroluji…', paired: 'Spárováno', noSdb: 'Není nalezeno', connectedDevices: 'zařízení', ready: 'Připraveno', installDone: 'Instalace dokončena.', runDone: 'Povel odeslán.', uninstallDone: 'Odinstalace dokončena.', appsDone: 'Výpis aplikací načten.'
  },
  en: {
    brandEyebrow: 'DEVICE CONTROL / TIZEN', discover: 'Find TV automatically', autoReady: 'AUTO DISCOVERY READY', searching: 'SCANNING LOCAL NETWORK…', notFound: 'No Samsung TV found on the local network.', foundOne: 'TV found. Starting connection…', foundMany: 'Multiple TVs found. Select the correct TV.', offline: 'Disconnected', deviceHeading: 'DEVICE', connectTitle: 'Connect TV', ipLabel: 'TV IP address', check: 'Probe', notChecked: 'Not checked yet', pairConnect: 'Pair / connect', disconnect: 'Disconnect', pairHelp: 'On first connection, confirm the remote-control permission on the TV screen.', savedDevices: 'SAVED DEVICES', knownTvs: 'Known TVs', noDevices: 'No saved TV yet.', remoteLabel: 'REMOTE API / 8002', remoteTitle: 'Remote control', ok: 'OK', volume: 'VOLUME', channels: 'CHANNELS', remoteHint: 'Commands work after pairing on the local network. Some keys depend on TV firmware.', developerHeading: 'DEVELOPER TOOLS', developerTitle: 'App management', sdkStatus: 'SDK STATUS', toolchain: 'Tizen toolchain', detect: 'Detect', sdbConnect: 'SDB connect', deviceSerial: 'Connected device', developerModeHint: 'Developer Mode must be enabled in Apps on the TV. Enter this computer’s IP in the Developer IP field on TV.', packageManager: 'WGT PACKAGE MANAGER', installWgt: 'Install package', chooseWgt: 'Choose a .wgt file…', browse: 'Browse', install: 'Install to TV', appIdLabel: 'Application ID', launch: 'Launch', uninstall: 'Uninstall', listApps: 'List apps', firstSetup: 'FIRST-TIME SETUP', developerSetup: 'Enable Developer Mode', setupStep1: 'TV → Apps → quickly enter 12345.', setupStep2: 'Enable Developer Mode and enter this PC’s IPv4 address.', setupStep3: 'Restart the TV and allow the first SDB connection request.', setupStep4: 'Click SDB connect in the app using the TV IP.', limitsHint: 'The app does not provide root access or direct changes to closed service settings.', footerSecurity: 'The pairing token is stored with Windows secure storage.', savedConnect: 'Connect', forget: 'Remove', online: 'Connected', waiting: 'Waiting for TV confirmation…', notConnected: 'Inactive', checking: 'Checking…', paired: 'Paired', noSdb: 'Not found', connectedDevices: 'devices', ready: 'Ready', installDone: 'Installation completed.', runDone: 'Command sent.', uninstallDone: 'Uninstall completed.', appsDone: 'App list loaded.'
  }
};

function t(key) { return translations[language][key] ?? key; }
function setTextLanguage() {
  document.documentElement.lang = language;
  $$('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach((element) => { element.placeholder = t(element.dataset.i18nPlaceholder); });
  $('#languageToggle').textContent = language === 'cs' ? 'EN' : 'CZ';
}
function notify(message, error = false) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.toggle('error', error);
  toast.classList.add('visible');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove('visible'), 3200);
}
function setBusy(value) {
  busy = value;
  ['#probeButton', '#connectButton', '#discoverButton', '#sdbConnect', '#installWgt', '#runApp', '#uninstallApp', '#listApps'].forEach((selector) => { $(selector).disabled = value; });
  $('#disconnectButton').disabled = value || !activeHost;
}
function setRemoteEnabled(value) {
  $$('[data-key]').forEach((button) => { button.disabled = !value; });
  $('#disconnectButton').disabled = !value;
}
function setConnectionStatus(state, message = '') {
  const pill = $('#connectionStatus');
  const dot = pill.querySelector('.status-dot');
  dot.classList.toggle('online', state === 'connected');
  dot.classList.toggle('error', state === 'error');
  pill.querySelector('span:last-child').textContent = state === 'connected' ? t('online') : state === 'waiting-for-tv' ? t('waiting') : state === 'error' ? 'Error' : t('offline');
  $('#remoteState').textContent = state === 'connected' ? 'CONNECTED' : state === 'waiting-for-tv' ? 'PAIRING' : 'NOT CONNECTED';
  if (message) notify(message, state === 'error');
}

async function loadDevices() {
  const devices = await window.tvManager.getDevices();
  const root = $('#savedDevices');
  root.replaceChildren();
  if (!devices.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = t('noDevices');
    root.append(empty);
    return;
  }
  for (const device of devices) {
    const row = document.createElement('div');
    row.className = 'saved-device';
    const info = document.createElement('div');
    info.className = 'saved-device-info';
    const name = document.createElement('div');
    name.className = 'saved-device-name';
    name.textContent = device.name || 'Samsung TV';
    const sub = document.createElement('div');
    sub.className = 'saved-device-sub';
    sub.textContent = `${device.host}${device.model ? ` · ${device.model}` : ''} · ${device.paired ? t('paired') : t('notConnected')}`;
    info.append(name, sub);
    const actions = document.createElement('div');
    actions.className = 'saved-device-actions';
    const connect = document.createElement('button');
    connect.className = 'pill-button secondary';
    connect.textContent = t('savedConnect');
    connect.addEventListener('click', () => { $('#tvIp').value = device.host; $('#sdbIp').value = device.host; connectTv(); });
    const remove = document.createElement('button');
    remove.className = 'pill-button subtle';
    remove.textContent = t('forget');
    remove.addEventListener('click', async () => { await window.tvManager.removeDevice(device.host); await loadDevices(); notify('Zařízení odebráno.'); });
    actions.append(connect, remove);
    row.append(info, actions);
    root.append(row);
  }
}

async function probeTv() {
  const host = $('#tvIp').value.trim();
  if (!host) return notify('Zadej IP adresu televizoru.', true);
  setBusy(true);
  $('#deviceMeta').textContent = t('checking');
  try {
    const info = await window.tvManager.probeTv(host);
    $('#deviceMeta').textContent = `${info.name}${info.model ? ` · ${info.model}` : ''} · ${info.ip}`;
    $('#sdbIp').value = host;
    await updateNetworkInfo(host);
    notify('TV odpovídá na síťové diagnostice.');
  } catch (error) {
    $('#deviceMeta').textContent = error.message;
    notify(error.message, true);
  } finally { setBusy(false); }
}

async function discoverTv({ autoConnect = false } = {}) {
  setBusy(true);
  $('#discoveryStatus').textContent = t('searching');
  $('#deviceMeta').textContent = t('searching');
  try {
    discoveredDevices = await window.tvManager.discoverTvs();
    const select = $('#discoveredTvs');
    select.replaceChildren();
    for (const device of discoveredDevices) {
      const option = document.createElement('option');
      option.value = device.host;
      option.textContent = `${device.name}${device.model ? ` · ${device.model}` : ''} · ${device.host}`;
      select.append(option);
    }

    if (!discoveredDevices.length) {
      select.hidden = true;
      $('#discoveryStatus').textContent = '0 TV';
      $('#deviceMeta').textContent = t('notFound');
      notify(t('notFound'), true);
      return;
    }

    select.hidden = discoveredDevices.length < 2;
    const first = discoveredDevices[0];
    $('#tvIp').value = first.host;
    $('#sdbIp').value = first.host;
    $('#deviceMeta').textContent = `${first.name}${first.model ? ` · ${first.model}` : ''} · ${first.host}`;
    await updateNetworkInfo(first.host);
    $('#discoveryStatus').textContent = `${discoveredDevices.length} TV`;

    if (discoveredDevices.length > 1) {
      $('#deviceMeta').textContent = t('foundMany');
      notify(t('foundMany'));
    } else if (autoConnect) {
      notify(t('foundOne'));
    } else {
      notify('Televizor nalezen.');
    }
  } catch (error) {
    $('#discoveryStatus').textContent = 'ERROR';
    $('#deviceMeta').textContent = error.message;
    notify(error.message, true);
  } finally {
    setBusy(false);
  }

  if (autoConnect && discoveredDevices.length === 1) await connectTv();
}

async function updateNetworkInfo(targetHost = '') {
  try {
    const info = await window.tvManager.getNetworkInfo(targetHost);
    const selected = info.bestAddress ?? info.addresses?.[0] ?? null;
    const addressEl = $('#pcAddress');
    if (!addressEl) return;
    if (selected?.address) {
      addressEl.textContent = `IP tohoto počítače pro Developer Mode: ${selected.address}${selected.interfaceName ? ` · ${selected.interfaceName}` : ''}`;
      addressEl.dataset.ip = selected.address;
      addressEl.dataset.interface = selected.interfaceName ?? '';
      addressEl.title = (info.addresses ?? []).map((entry) => `${entry.address} (${entry.interfaceName})`).join('\n');
    } else {
      addressEl.textContent = 'IP počítače se nepodařilo zjistit.';
      delete addressEl.dataset.ip;
      delete addressEl.dataset.interface;
    }
  } catch (error) {
    const addressEl = $('#pcAddress');
    if (addressEl) addressEl.textContent = error.message;
  }
}

async function autoSdbConnect(host) {
  if (!host || autoSdbAttemptedHost === host) return;
  autoSdbAttemptedHost = host;
  try {
    const tools = await window.tvManager.locateTools();
    if (!tools.sdb) return;
    const result = await window.tvManager.connectSdb(host);
    $('#appOutput').textContent = [result.stdout, result.stderr].filter(Boolean).join('\n') || 'SDB connected.';
    await refreshSdbDevices();
  } catch (error) {
    // Remote control remains usable when Developer Mode is not enabled on the TV.
    $('#appOutput').textContent = `Automatické SDB připojení: ${error.message}\n\nPro správu aplikací zapni Developer Mode v Apps na televizoru a nastav IP tohoto PC: ${$('#pcAddress')?.dataset?.ip || 'nezjištěna'}.`;
  }
}

async function connectTv() {
  const host = $('#tvIp').value.trim();
  if (!host) return notify('Zadej IP adresu televizoru.', true);
  setBusy(true);
  $('#sdbIp').value = host;
  await updateNetworkInfo(host);
  setRemoteEnabled(false);
  setConnectionStatus('waiting-for-tv');
  try {
    await window.tvManager.connectTv(host);
    activeHost = host;
    setRemoteEnabled(true);
    setConnectionStatus('connected');
    await loadDevices();
    await autoSdbConnect(host);
  } catch (error) {
    setConnectionStatus('error', error.message);
    notify(error.message, true);
  } finally { setBusy(false); }
}

async function remoteKey(key) {
  try { await window.tvManager.sendKey(key); }
  catch (error) { notify(error.message, true); }
}

async function detectTools() {
  $('#sdbPath').textContent = t('checking');
  $('#tizenPath').textContent = t('checking');
  try {
    const tools = await window.tvManager.locateTools();
    $('#sdbPath').textContent = tools.sdb || t('noSdb');
    $('#tizenPath').textContent = tools.tizen || t('noSdb');
    $('#sdbDot').classList.toggle('online', Boolean(tools.sdb));
    $('#sdbDot').classList.toggle('error', !tools.sdb);
    $('#tizenDot').classList.toggle('online', Boolean(tools.tizen));
    $('#tizenDot').classList.toggle('error', !tools.tizen);
    notify(tools.sdb && tools.tizen ? 'SDB i Tizen CLI nalezeny.' : 'Některé nástroje chybí. Zkontroluj instalaci Tizen Studio.');
  } catch (error) { notify(error.message, true); }
}

async function refreshSdbDevices() {
  try {
    const devices = await window.tvManager.getSdbDevices();
    const select = $('#sdbDevice');
    const previous = select.value;
    select.replaceChildren();
    for (const device of devices) {
      const option = document.createElement('option');
      option.value = device.serial;
      option.textContent = `${device.serial} · ${device.state}${device.description ? ` · ${device.description}` : ''}`;
      select.append(option);
    }
    if (devices.some((device) => device.serial === previous)) select.value = previous;
    if (devices.length) notify(`${devices.length} ${t('connectedDevices')}.`);
    else notify('SDB zatím nevidí žádné zařízení.');
  } catch (error) { notify(error.message, true); }
}

async function sdbConnect() {
  const host = $('#sdbIp').value.trim() || $('#tvIp').value.trim();
  if (!host) return notify('Zadej IP televizoru.', true);
  setBusy(true);
  $('#appOutput').textContent = `sdb connect ${host}:26101\n`;
  try {
    const result = await window.tvManager.connectSdb(host);
    $('#appOutput').textContent += [result.stdout, result.stderr].filter(Boolean).join('\n');
    await refreshSdbDevices();
  } catch (error) { $('#appOutput').textContent += error.message; notify(error.message, true); }
  finally { setBusy(false); }
}

async function chooseWgt() {
  const path = await window.tvManager.selectWgt();
  if (path) { selectedWgt = path; $('#wgtPath').value = path; }
}
function selectedSerial() { return $('#sdbDevice').value; }
function showCommandResult(result, message) {
  $('#appOutput').textContent = [result.stdout, result.stderr].filter(Boolean).join('\n') || message;
  notify(message);
}
async function installWgt() {
  if (!selectedWgt) return notify('Vyber .wgt balíček.', true);
  if (!selectedSerial()) return notify('Nejdřív připoj SDB zařízení.', true);
  setBusy(true);
  try { const result = await window.tvManager.installWgt({ serial: selectedSerial(), filePath: selectedWgt }); showCommandResult(result, t('installDone')); }
  catch (error) { $('#appOutput').textContent = error.message; notify(error.message, true); }
  finally { setBusy(false); }
}
async function runApp() {
  const appId = $('#appId').value.trim();
  setBusy(true);
  try { const result = await window.tvManager.runApp({ serial: selectedSerial(), appId }); showCommandResult(result, t('runDone')); }
  catch (error) { $('#appOutput').textContent = error.message; notify(error.message, true); }
  finally { setBusy(false); }
}
async function uninstallApp() {
  const appId = $('#appId').value.trim();
  setBusy(true);
  try { const result = await window.tvManager.uninstallApp({ serial: selectedSerial(), appId }); showCommandResult(result, t('uninstallDone')); }
  catch (error) { $('#appOutput').textContent = error.message; notify(error.message, true); }
  finally { setBusy(false); }
}
async function listApps() {
  setBusy(true);
  try { const result = await window.tvManager.listApps({ serial: selectedSerial() }); showCommandResult(result, t('appsDone')); }
  catch (error) { $('#appOutput').textContent = error.message; notify(error.message, true); }
  finally { setBusy(false); }
}

$('#languageToggle').addEventListener('click', () => { language = language === 'cs' ? 'en' : 'cs'; setTextLanguage(); loadDevices(); });
$('#probeButton').addEventListener('click', probeTv);
$('#discoverButton').addEventListener('click', () => discoverTv());
$('#discoveredTvs').addEventListener('change', () => {
  const device = discoveredDevices.find((item) => item.host === $('#discoveredTvs').value);
  if (!device) return;
  $('#tvIp').value = device.host;
  $('#sdbIp').value = device.host;
  $('#deviceMeta').textContent = `${device.name}${device.model ? ` · ${device.model}` : ''} · ${device.host}`;
  updateNetworkInfo(device.host);
});
$('#connectButton').addEventListener('click', connectTv);
$('#disconnectButton').addEventListener('click', async () => { await window.tvManager.disconnectTv(); activeHost = ''; setRemoteEnabled(false); setConnectionStatus('disconnected'); });
$('#refreshDevices').addEventListener('click', loadDevices);
$('#checkTools').addEventListener('click', detectTools);
$('#sdbConnect').addEventListener('click', sdbConnect);
$('#refreshSdb').addEventListener('click', refreshSdbDevices);
$('#chooseWgt').addEventListener('click', chooseWgt);
$('#installWgt').addEventListener('click', installWgt);
$('#runApp').addEventListener('click', runApp);
$('#uninstallApp').addEventListener('click', uninstallApp);
$('#listApps').addEventListener('click', listApps);
$('#tvIp').addEventListener('change', () => { $('#sdbIp').value = $('#tvIp').value; updateNetworkInfo($('#tvIp').value.trim()); });
$$('[data-key]').forEach((button) => button.addEventListener('click', () => remoteKey(button.dataset.key)));
window.tvManager.onTvStatus((status) => {
  if (status.state === 'connected') {
    activeHost = status.host;
    setRemoteEnabled(true);
    setConnectionStatus('connected');
    loadDevices();
  } else if (status.state === 'waiting-for-tv') setConnectionStatus('waiting-for-tv');
  else if (status.state === 'error') setConnectionStatus('error', status.message);
  else if (status.state === 'disconnected') { activeHost = ''; setRemoteEnabled(false); setConnectionStatus('disconnected'); }
  else if (status.state === 'warning') notify(status.message, true);
});

setTextLanguage();
setRemoteEnabled(false);
async function autoInitialize() {
  try {
    const version = await window.tvManager.getVersion();
    $('#appVersion').textContent = `v${version}`;
    await loadDevices();
    await updateNetworkInfo();
    await detectTools();

    const devices = await window.tvManager.getDevices();
    const saved = [...devices].sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))[0];
    if (saved?.host) {
      $('#tvIp').value = saved.host;
      $('#sdbIp').value = saved.host;
      try {
        const info = await window.tvManager.probeTv(saved.host);
        $('#deviceMeta').textContent = `${info.name}${info.model ? ` · ${info.model}` : ''} · ${info.ip}`;
        await connectTv();
        return;
      } catch {
        // A saved TV may have changed IP or be offline; discover it again below.
      }
    }
    await discoverTv({ autoConnect: true });
  } catch (error) {
    notify(`Automatické nastavení selhalo: ${error.message}`, true);
  }
}

autoInitialize();
