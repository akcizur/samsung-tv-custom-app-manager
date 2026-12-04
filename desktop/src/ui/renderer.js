const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let language = 'cs';
let activeHost = '';
let selectedWgt = '';
let busy = false;
let discoveredDevices = [];
let sdbConnectedHost = '';
let connectingHost = '';
let cancelledHost = '';
let connectionUiGeneration = 0;
let guideState = 'idle';

if (!window.tvManager) {
  document.body.innerHTML = '<main style="max-width:760px;margin:12vh auto;padding:32px;color:#eee;font:16px/1.6 system-ui"><h1>Samsung TV Manager se nepodařilo spustit</h1><p>Chybí zabezpečený komunikační modul aplikace. Zavři aplikaci a nainstaluj aktuální verzi. Pokud problém přetrvá, odešli diagnostický log.</p></main>';
  throw new Error('Electron preload bridge is unavailable.');
}

const translations = {
  cs: {
    brandEyebrow: 'DEVICE CONTROL / TIZEN', discover: 'Najít televizor v síti', autoReady: 'PŘIPRAVENO K VYHLEDÁNÍ', searching: 'HLEDÁM V SÍTI…', notFound: 'Samsung TV nebyla v lokální síti nalezena.', foundOne: 'Televizor nalezen. Pokračuj tlačítkem Připojit a spárovat.', foundMany: 'Nalezeno více televizorů. Vyber správný televizor.', offline: 'Odpojeno', deviceHeading: 'ZAŘÍZENÍ', connectTitle: 'Připojit televizor', ipLabel: 'IP adresa televizoru', check: 'Ověřit', notChecked: 'Zatím neověřeno', pairConnect: 'Připojit a spárovat', disconnect: 'Odpojit', cancelPairing: 'Zrušit párování', pairHelp: 'Pokud TV zobrazí dotaz na povolení ovládání, potvrď jej dálkovým ovladačem televizoru.', savedDevices: 'ULOŽENÁ ZAŘÍZENÍ', knownTvs: 'Známé televizory', noDevices: 'Zatím žádná uložená TV.', remoteLabel: 'REMOTE API / 8002', remoteTitle: 'Dálkový ovladač', ok: 'OK', volume: 'HLASITOST', channels: 'KANÁLY', remoteHint: 'Povely fungují po spárování v lokální síti. Některé klávesy závisí na firmware TV.', developerHeading: 'ROZŠÍŘENÉ FUNKCE', developerTitle: 'Vlastní aplikace', sdkStatus: 'SDK STATUS', toolchain: 'Tizen toolchain', detect: 'Detekovat', sdbConnect: 'SDB connect', deviceSerial: 'Připojené zařízení', developerModeHint: 'Developer Mode musí být povolený v Apps na TV. Do pole Developer IP zadej IP adresu tohoto počítače.', packageManager: 'WGT PACKAGE MANAGER', installWgt: 'Instalace balíčku', chooseWgt: 'Vyber .wgt soubor…', browse: 'Vybrat', install: 'Instalovat do TV', appIdLabel: 'Application ID', launch: 'Spustit', uninstall: 'Odinstalovat', listApps: 'Výpis aplikací', firstSetup: 'PRVNÍ NASTAVENÍ', developerSetup: 'Aktivace Developer Mode', setupStep1: 'TV → Apps → rychle zadej 12345.', setupStep2: 'Zapni Developer Mode a zadej IPv4 tohoto PC.', setupStep3: 'Restartuj TV a povol připojení při prvním SDB požadavku.', setupStep4: 'V aplikaci spusť SDB connect na IP televizoru.', limitsHint: 'Aplikace nepovoluje root přístup ani přímou změnu uzavřených servisních nastavení.', footerSecurity: 'Párovací token je ukládán pomocí Windows secure storage.', savedConnect: 'Připojit', forget: 'Odebrat', online: 'Připojeno', waiting: 'Čeká na potvrzení na TV…', notConnected: 'Neaktivní', checking: 'Kontroluji…', paired: 'Spárováno', noSdb: 'Není nalezeno', connectedDevices: 'zařízení', ready: 'Připraveno', installDone: 'Instalace dokončena.', runDone: 'Povel odeslán.', uninstallDone: 'Odinstalace dokončena.', appsDone: 'Výpis aplikací načten.', guideEyebrow: 'JEDNODUCHÉ PŘIPOJENÍ', guideHeading: 'Propoj počítač s televizorem', guideIntro: 'Připoj TV a počítač ke stejné domácí Wi-Fi nebo routeru. Vyhledání a párování provedeme společně.', stepNetworkTitle: 'Stejná domácí síť', stepNetworkText: 'TV i počítač musí být připojené ke stejnému routeru.', stepFindTitle: 'Najít televizor', stepFindText: 'Vyhledáme dostupné Samsung TV v lokální síti.', stepPairTitle: 'Potvrdit párování', stepPairText: 'Na TV případně potvrď dotaz na povolení ovládání.', guideInitialHelp: 'Zapni televizor a nech ji připojenou ke stejné síti jako počítač.', manualIpSummary: 'Televizor se nenašel? Zadat IP ručně', manualIpHelp: 'IP adresu najdeš v nastavení sítě televizoru. Po zadání můžeš pokračovat přímo k párování.', developerAccordionTitle: 'Chci instalovat vlastní aplikace', developerAccordionText: 'Pro instalaci .wgt balíčků je potřeba ještě jednou zapnout Developer Mode.', copyIp: 'Kopírovat IP', copyIpDone: 'IP adresa byla zkopírována.', pcIpUnavailable: 'IP tohoto počítače zatím není k dispozici.', sdbOptionalHint: 'Ovládání TV nevyžaduje Tizen Studio. Pro instalaci vlastních aplikací je ale potřeba Developer Mode a SDB.', sdbConnected: 'Vývojářské spojení SDB je aktivní. TV je připravena pro instalaci aplikací.', sdbNeedsDeveloperMode: 'Ovládání TV funguje. Pro instalaci aplikací ještě zapni Developer Mode a restartuj televizor.', guideNow: 'Teď', guideNext: 'Další', guideDone: 'Hotovo', guideRetry: 'Zkontrolovat', guideSearching: 'Hledám Samsung TV v místní síti. Může to chvíli trvat.', guideChoose: 'Našel jsem více televizorů. Vyber tu, kterou chceš připojit.', guideFound: 'Televizor je připravený. Pokračuj párováním.', guidePairing: 'Podívej se na obrazovku TV. Pokud se zobrazí žádost o povolení, potvrď ji tlačítkem Povolit / Allow.', guideConnected: 'Hotovo. Televizor je připojený a ovládání je aktivní.', guideNotFound: 'Televizor se nenašel. Ověř, že je zapnutý a ve stejné domácí síti jako počítač. Zkus znovu hledat, případně zadej IP ručně. U oddělených Wi-Fi sítí může hledání blokovat izolace klientů nebo firewall.', guideError: 'Připojení se nepodařilo. Zkontroluj síť a případné potvrzení na TV, pak to zkus znovu.', guideManualReady: 'IP adresa je zadaná. Pokračuj připojením a párováním.', guideDisconnected: 'Spojení s televizorem skončilo. Zkontroluj, zda je TV zapnutá, a znovu ji připoj.', developerModeHint: 'Na TV otevři Apps → App Settings, zadej 12345, zapni Developer Mode a vlož IP tohoto počítače.', setupStep1: 'Na TV otevři Apps → App Settings a zadej 12345.', setupStep2: 'Zapni Developer Mode, vlož IP tohoto počítače a potvrď OK.', setupStep3: 'Restartuj televizor a počkej, až znovu naběhne.', setupStep4: 'Když automatické spojení neproběhne, klikni na SDB connect.'
  },
  en: {
    brandEyebrow: 'DEVICE CONTROL / TIZEN', discover: 'Find TV automatically', autoReady: 'AUTO DISCOVERY READY', searching: 'SCANNING LOCAL NETWORK…', notFound: 'No Samsung TV found on the local network.', foundOne: 'TV found. Select Connect and pair to continue.', foundMany: 'Multiple TVs found. Select the correct TV.', offline: 'Disconnected', deviceHeading: 'DEVICE', connectTitle: 'Connect TV', ipLabel: 'TV IP address', check: 'Probe', notChecked: 'Not checked yet', pairConnect: 'Connect and pair', disconnect: 'Disconnect', cancelPairing: 'Cancel pairing', pairHelp: 'If the TV asks to allow remote control, approve it with the TV remote.', savedDevices: 'SAVED DEVICES', knownTvs: 'Known TVs', noDevices: 'No saved TV yet.', remoteLabel: 'REMOTE API / 8002', remoteTitle: 'Remote control', ok: 'OK', volume: 'VOLUME', channels: 'CHANNELS', remoteHint: 'Commands work after pairing on the local network. Some keys depend on TV firmware.', developerHeading: 'ADVANCED FEATURES', developerTitle: 'Custom apps', sdkStatus: 'SDK STATUS', toolchain: 'Tizen toolchain', detect: 'Detect', sdbConnect: 'SDB connect', deviceSerial: 'Connected device', developerModeHint: 'Developer Mode must be enabled in Apps on the TV. Enter this computer’s IP in the Developer IP field on TV.', packageManager: 'WGT PACKAGE MANAGER', installWgt: 'Install package', chooseWgt: 'Choose a .wgt file…', browse: 'Browse', install: 'Install to TV', appIdLabel: 'Application ID', launch: 'Launch', uninstall: 'Uninstall', listApps: 'List apps', firstSetup: 'FIRST-TIME SETUP', developerSetup: 'Enable Developer Mode', setupStep1: 'TV → Apps → quickly enter 12345.', setupStep2: 'Enable Developer Mode and enter this PC’s IPv4 address.', setupStep3: 'Restart the TV and allow the first SDB connection request.', setupStep4: 'Click SDB connect in the app using the TV IP.', limitsHint: 'The app does not provide root access or direct changes to closed service settings.', footerSecurity: 'The pairing token is stored with Windows secure storage.', savedConnect: 'Connect', forget: 'Remove', online: 'Connected', waiting: 'Waiting for TV confirmation…', notConnected: 'Inactive', checking: 'Checking…', paired: 'Paired', noSdb: 'Not found', connectedDevices: 'devices', ready: 'Ready', installDone: 'Installation completed.', runDone: 'Command sent.', uninstallDone: 'Uninstall completed.', appsDone: 'App list loaded.', guideEyebrow: 'EASY CONNECTION', guideHeading: 'Connect your computer to the TV', guideIntro: 'Connect the TV and computer to the same home Wi-Fi or router. We will guide you through discovery and pairing.', stepNetworkTitle: 'Same local network', stepNetworkText: 'The TV and computer must use the same router.', stepFindTitle: 'Find your TV', stepFindText: 'We will look for Samsung TVs on your local network.', stepPairTitle: 'Approve pairing', stepPairText: 'If the TV asks for permission, approve remote control.', guideInitialHelp: 'Turn on the TV and keep it connected to the same network as this computer.', manualIpSummary: 'TV not found? Enter its IP address', manualIpHelp: 'Find the IP address in the TV network settings. After entering it, continue directly to pairing.', developerAccordionTitle: 'I want to install my own apps', developerAccordionText: 'Installing .wgt packages requires one extra Developer Mode setup on the TV.', copyIp: 'Copy IP', copyIpDone: 'IP address copied.', pcIpUnavailable: 'This computer’s IP address is not available yet.', sdbOptionalHint: 'Remote control does not require Tizen Studio. Installing custom apps does require Developer Mode and SDB.', sdbConnected: 'Developer SDB connection is active. The TV is ready for app installation.', sdbNeedsDeveloperMode: 'TV remote control works. To install apps, enable Developer Mode and restart the TV.', guideNow: 'Now', guideNext: 'Next', guideDone: 'Done', guideRetry: 'Check', guideSearching: 'Searching for Samsung TVs on your local network. This may take a moment.', guideChoose: 'More than one TV was found. Select the one you want to connect.', guideFound: 'Your TV is ready. Continue to pairing.', guidePairing: 'Look at the TV screen. If a permission prompt appears, choose Allow.', guideConnected: 'All set. The TV is connected and remote control is active.', guideNotFound: 'No TV found. Make sure it is on and connected to the same home network as this computer. Search again or enter its IP manually. Guest Wi-Fi isolation or a firewall can block discovery.', guideError: 'Could not connect. Check the network and any permission prompt on the TV, then try again.', guideManualReady: 'The IP address is entered. Continue to connect and pair.', guideDisconnected: 'The TV connection has ended. Make sure the TV is on, then connect again.', developerModeHint: 'On the TV, open Apps → App Settings, enter 12345, enable Developer Mode and enter this computer’s IP address.', setupStep1: 'On the TV, open Apps → App Settings and enter 12345.', setupStep2: 'Turn Developer Mode on, enter this computer’s IP address and confirm OK.', setupStep3: 'Restart the TV and wait until it has fully started again.', setupStep4: 'If automatic connection does not work, click SDB connect.'
  }
};

function t(key) { return translations[language][key] ?? key; }
function setTextLanguage() {
  document.documentElement.lang = language;
  $$('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach((element) => { element.placeholder = t(element.dataset.i18nPlaceholder); });
  $('#languageToggle').textContent = language === 'cs' ? 'EN' : 'CZ';
  setConnectionGuide(guideState);
  updateConnectionButtons();
}
function notify(message, error = false) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.toggle('error', error);
  toast.classList.add('visible');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove('visible'), 3200);
}
function updateSdbActionAvailability() {
  const selected = $('#sdbDevice').selectedOptions?.[0];
  const ready = Boolean(selected && selected.value && !selected.disabled);
  ['#installWgt', '#runApp', '#uninstallApp', '#listApps'].forEach((selector) => {
    $(selector).disabled = busy || !ready;
  });
}

function updateConnectionButtons() {
  const connected = Boolean(activeHost);
  const pairing = Boolean(connectingHost) && !connected;
  const disconnectButton = $('#disconnectButton');
  disconnectButton.hidden = !connected && !pairing;
  disconnectButton.disabled = !connected && !pairing;
  disconnectButton.textContent = pairing ? t('cancelPairing') : t('disconnect');
  $('#connectButton').hidden = connected || pairing || busy || !$('#tvIp').value.trim();
  $('#connectButton').disabled = busy || !$('#tvIp').value.trim();
}
function setBusy(value) {
  busy = value;
  ['#probeButton', '#discoverButton', '#sdbConnect'].forEach((selector) => { $(selector).disabled = value; });
  updateSdbActionAvailability();
  updateConnectionButtons();
}
function setRemoteEnabled(value) {
  document.querySelectorAll('[data-key]').forEach((button) => { button.disabled = !value; });
  $('#remoteSurface').hidden = !value;
  updateConnectionButtons();
}

function setConnectionGuide(state, message = '') {
  guideState = state;
  const states = {
    idle: ['current', 'pending', 'pending'],
    searching: ['complete', 'current', 'pending'],
    choose: ['complete', 'current', 'pending'],
    found: ['complete', 'complete', 'current'],
    pairing: ['complete', 'complete', 'current'],
    connected: ['complete', 'complete', 'complete'],
    notFound: ['current', 'error', 'pending'],
    error: ['complete', 'complete', 'error']
  };
  const labels = { current: t('guideNow'), pending: t('guideNext'), complete: t('guideDone'), error: t('guideRetry') };
  const steps = [
    ['#guideStepNetwork', '#guideNetworkState'],
    ['#guideStepFind', '#guideFindState'],
    ['#guideStepPair', '#guidePairState']
  ];
  (states[state] ?? states.idle).forEach((value, index) => {
    const [stepSelector, labelSelector] = steps[index];
    const step = $(stepSelector);
    step.classList.toggle('is-current', value === 'current');
    step.classList.toggle('is-complete', value === 'complete');
    step.classList.toggle('is-error', value === 'error');
    $(labelSelector).textContent = labels[value];
  });
  const feedback = $('#guideFeedback');
  feedback.textContent = message || t(state === 'connected' ? 'guideConnected' : state === 'pairing' ? 'guidePairing' : state === 'notFound' ? 'guideNotFound' : state === 'error' ? 'guideError' : state === 'searching' ? 'guideSearching' : state === 'choose' ? 'guideChoose' : state === 'found' ? 'guideFound' : 'guideInitialHelp');
  feedback.classList.toggle('is-error', state === 'error' || state === 'notFound');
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
  const panel = $('#savedDevicesPanel');
  const root = $('#savedDevices');
  root.replaceChildren();
  panel.hidden = devices.length === 0;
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
    connect.addEventListener('click', () => {
      $('#tvIp').value = device.host;
      $('#sdbIp').value = device.host;
      $('#foundDevicePanel').hidden = false;
      $('#connectButton').hidden = false;
      $('#deviceMeta').textContent = `${device.name || 'Samsung TV'}${device.model ? ` · ${device.model}` : ''} · ${device.host}`;
      setConnectionGuide('found', t('guideFound'));
      connectTv();
    });
    const remove = document.createElement('button');
    remove.className = 'pill-button subtle';
    remove.textContent = t('forget');
    remove.addEventListener('click', async () => {
      try {
        await window.tvManager.removeDevice(device.host);
        await loadDevices();
        notify('Zařízení odebráno.');
      } catch (error) {
        notify(error.message, true);
      }
    });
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
  setConnectionGuide('searching', t('guideSearching'));
  try {
    const info = await window.tvManager.probeTv(host);
    $('#foundDevicePanel').hidden = false;
    $('#discoveredTvs').hidden = true;
    $('#connectButton').hidden = false;
    $('#deviceMeta').textContent = `${info.name}${info.model ? ` · ${info.model}` : ''} · ${info.ip}`;
    $('#sdbIp').value = host;
    await updateNetworkInfo(host);
    setConnectionGuide('found', t('guideManualReady'));
    notify('TV odpovídá na síťové diagnostice.');
  } catch (error) {
    $('#deviceMeta').textContent = error.message;
    setConnectionGuide('notFound', error.message);
    notify(error.message, true);
  } finally { setBusy(false); }
}

async function discoverTv() {
  setBusy(true);
  $('#foundDevicePanel').hidden = true;
  $('#connectButton').hidden = true;
  $('#discoveryStatus').textContent = t('searching');
  $('#deviceMeta').textContent = t('searching');
  setConnectionGuide('searching', t('guideSearching'));
  try {
    discoveredDevices = await window.tvManager.discoverTvs();
    const select = $('#discoveredTvs');
    select.replaceChildren();

    if (discoveredDevices.length > 1) {
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = language === 'cs' ? 'Vyber televizor…' : 'Select a TV…';
      placeholder.disabled = true;
      placeholder.selected = true;
      select.append(placeholder);
    }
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
      $('#tvIp').value = '';
      $('#sdbIp').value = '';
      setConnectionGuide('notFound', t('guideNotFound'));
      notify(t('notFound'), true);
      return;
    }

    $('#foundDevicePanel').hidden = false;
    select.hidden = discoveredDevices.length < 2;
    $('#discoveryStatus').textContent = `${discoveredDevices.length} TV`;

    if (discoveredDevices.length > 1) {
      $('#tvIp').value = '';
      $('#sdbIp').value = '';
      $('#deviceMeta').textContent = t('foundMany');
      setConnectionGuide('choose', t('guideChoose'));
      notify(t('foundMany'));
      return;
    }

    const first = discoveredDevices[0];
    $('#tvIp').value = first.host;
    $('#sdbIp').value = first.host;
    $('#connectButton').hidden = false;
    $('#deviceMeta').textContent = `${first.name}${first.model ? ` · ${first.model}` : ''} · ${first.host}`;
    await updateNetworkInfo(first.host);
    setConnectionGuide('found', t('guideFound'));
    notify(t('foundOne'));
  } catch (error) {
    $('#discoveryStatus').textContent = 'ERROR';
    $('#deviceMeta').textContent = error.message;
    setConnectionGuide('notFound', error.message);
    notify(error.message, true);
  } finally {
    setBusy(false);
  }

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
      $('#copyPcIp').disabled = false;
    } else {
      addressEl.textContent = t('pcIpUnavailable');
      delete addressEl.dataset.ip;
      delete addressEl.dataset.interface;
      $('#copyPcIp').disabled = true;
    }
  } catch (error) {
    const addressEl = $('#pcAddress');
    if (addressEl) addressEl.textContent = error.message;
    $('#copyPcIp').disabled = true;
  }
}

async function copyPcIp() {
  const address = $('#pcAddress').dataset.ip;
  if (!address) return notify(t('pcIpUnavailable'), true);
  try {
    await window.tvManager.copyText(address);
    notify(t('copyIpDone'));
  } catch (error) {
    notify(error.message, true);
  }
}

async function autoSdbConnect(host) {
  if (!host) return;
  try {
    if (sdbConnectedHost === host) {
      const devices = await window.tvManager.getSdbDevices();
      if (devices.some((device) => device.serial === `${host}:26101` && device.state === 'device')) return;
      sdbConnectedHost = '';
    }
    const tools = await window.tvManager.locateTools();
    if (!tools.sdb) {
      $('#sdbConnectionStatus').textContent = t('sdbOptionalHint');
      return;
    }
    const result = await window.tvManager.connectSdb(host);
    sdbConnectedHost = host;
    $('#appOutput').textContent = [result.stdout, result.stderr].filter(Boolean).join('\n') || 'SDB connected.';
    $('#sdbConnectionStatus').textContent = t('sdbConnected');
    await refreshSdbDevices();
  } catch (error) {
    sdbConnectedHost = '';
    // Remote control remains usable when Developer Mode has not been enabled.
    $('#sdbConnectionStatus').textContent = t('sdbNeedsDeveloperMode');
    $('#appOutput').textContent = `Automatické SDB připojení: ${error.message}\n\nPro instalaci aplikací zapni Developer Mode na TV, zadej IP tohoto počítače a restartuj TV. IP počítače: ${$('#pcAddress')?.dataset?.ip || 'nezjištěna'}.`;
  }
}

async function connectTv() {
  const host = $('#tvIp').value.trim();
  if (!host) return notify('Nejprve vyhledej televizor nebo zadej jeho IP adresu.', true);
  const attemptId = ++connectionUiGeneration;
  if (cancelledHost === host) cancelledHost = '';
  activeHost = '';
  if (sdbConnectedHost && sdbConnectedHost !== host) sdbConnectedHost = '';
  connectingHost = host;
  setBusy(true);
  setRemoteEnabled(false);
  $('#sdbIp').value = host;
  $('#foundDevicePanel').hidden = false;
  await updateNetworkInfo(host);
  if (attemptId !== connectionUiGeneration) {
    if (cancelledHost === host) {
      cancelledHost = '';
      notify(t('cancelPairing'));
    }
    return false;
  }
  setConnectionGuide('pairing', t('guidePairing'));
  setConnectionStatus('waiting-for-tv');
  try {
    await window.tvManager.connectTv(host);
    if (attemptId !== connectionUiGeneration) {
      if (cancelledHost === host) {
        cancelledHost = '';
        notify(t('cancelPairing'));
      }
      return false;
    }
    connectingHost = '';
    activeHost = host;
    setRemoteEnabled(true);
    setConnectionGuide('connected', t('guideConnected'));
    setConnectionStatus('connected');
    await loadDevices().catch((error) => notify(error.message, true));
    if ($('#developerToolsPanel').open) await autoSdbConnect(host);
    return true;
  } catch (error) {
    if (attemptId !== connectionUiGeneration) {
      if (cancelledHost === host) {
        cancelledHost = '';
        notify(t('cancelPairing'));
      }
      return false;
    }
    connectingHost = '';
    setRemoteEnabled(false);
    if (cancelledHost === host) {
      cancelledHost = '';
      setConnectionGuide('found', t('guideFound'));
      setConnectionStatus('disconnected');
      notify(t('cancelPairing'));
      return false;
    }
    setConnectionGuide('error', `${t('guideError')} ${error.message}`);
    setConnectionStatus('error', error.message);
    return false;
  } finally {
    if (attemptId === connectionUiGeneration) {
      connectingHost = '';
      setBusy(false);
    }
  }
}

async function remoteKey(key) {
  try { await window.tvManager.sendKey(key); }
  catch (error) { notify(error.message, true); }
}

async function detectTools({ silent = false } = {}) {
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
    $('#sdbConnectionStatus').textContent = tools.sdb
      ? 'SDB je připravené. Po zapnutí Developer Mode se připojí k TV.'
      : t('sdbOptionalHint');
    if (!silent) notify(tools.sdb && tools.tizen ? 'SDB i Tizen CLI nalezeny.' : 'Ovládání TV funguje i bez Tizen Studio.');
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
      option.disabled = device.state !== 'device';
      option.textContent = `${device.serial} · ${device.state}${device.description ? ` · ${device.description}` : ''}`;
      select.append(option);
    }
    const online = devices.filter((device) => device.state === 'device');
    if (sdbConnectedHost) {
      const currentSdbDevice = devices.find((device) => device.serial === `${sdbConnectedHost}:26101`);
      if (!currentSdbDevice || currentSdbDevice.state !== 'device') sdbConnectedHost = '';
    }
    const targetHost = $('#sdbIp').value.trim() || $('#tvIp').value.trim();
    const targetSerial = targetHost ? `${targetHost}:26101` : '';
    select.value = online.some((device) => device.serial === targetSerial)
      ? targetSerial
      : online.some((device) => device.serial === previous)
        ? previous
        : online.length === 1
          ? online[0].serial
          : '';
    updateSdbActionAvailability();
    if (online.length) notify(`${online.length} ${t('connectedDevices')} online.`);
    else if (devices.length) notify('SDB zařízení byla nalezena, ale žádné není online. Zkontroluj autorizaci nebo restart TV.', true);
    else notify('SDB zatím nevidí žádné zařízení.', true);
  } catch (error) {
    sdbConnectedHost = '';
    $('#sdbDevice').replaceChildren();
    updateSdbActionAvailability();
    notify(error.message, true);
  }
}

async function sdbConnect() {
  const host = $('#sdbIp').value.trim() || $('#tvIp').value.trim();
  if (!host) return notify('Zadej IP televizoru.', true);
  setBusy(true);
  $('#appOutput').textContent = `sdb connect ${host}:26101\n`;
  try {
    const result = await window.tvManager.connectSdb(host);
    sdbConnectedHost = host;
    $('#appOutput').textContent += [result.stdout, result.stderr].filter(Boolean).join('\n');
    $('#sdbConnectionStatus').textContent = t('sdbConnected');
    await refreshSdbDevices();
  } catch (error) {
    $('#appOutput').textContent += error.message;
    $('#sdbConnectionStatus').textContent = t('sdbNeedsDeveloperMode');
    notify(error.message, true);
  }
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

$('#languageToggle').addEventListener('click', () => {
  language = language === 'cs' ? 'en' : 'cs';
  setTextLanguage();
  loadDevices().catch((error) => notify(error.message, true));
});
$('#probeButton').addEventListener('click', probeTv);
$('#discoverButton').addEventListener('click', () => discoverTv());
$('#discoveredTvs').addEventListener('change', () => {
  const device = discoveredDevices.find((item) => item.host === $('#discoveredTvs').value);
  if (!device) return;
  $('#tvIp').value = device.host;
  $('#sdbIp').value = device.host;
  $('#foundDevicePanel').hidden = false;
  $('#connectButton').hidden = false;
  $('#deviceMeta').textContent = `${device.name}${device.model ? ` · ${device.model}` : ''} · ${device.host}`;
  setConnectionGuide('found', t('guideFound'));
  updateNetworkInfo(device.host);
});
$('#connectButton').addEventListener('click', connectTv);
$('#disconnectButton').addEventListener('click', async () => {
  const wasConnecting = Boolean(connectingHost);
  if (wasConnecting) cancelledHost = connectingHost;
  connectionUiGeneration += 1;
  try {
    await window.tvManager.disconnectTv();
  } catch (error) {
    notify(error.message, true);
  }
  activeHost = '';
  connectingHost = '';
  setRemoteEnabled(false);
  setBusy(false);
  setConnectionStatus('disconnected');
  setConnectionGuide($('#tvIp').value.trim() ? 'found' : 'idle', wasConnecting ? t('guideFound') : t('guideDisconnected'));
});
$('#refreshDevices').addEventListener('click', () => loadDevices().catch((error) => notify(error.message, true)));
$('#checkTools').addEventListener('click', detectTools);
$('#developerToolsPanel').addEventListener('toggle', async () => {
  if (!$('#developerToolsPanel').open) return;
  await detectTools({ silent: true });
  if (activeHost) await autoSdbConnect(activeHost);
});
$('#sdbConnect').addEventListener('click', sdbConnect);
$('#refreshSdb').addEventListener('click', refreshSdbDevices);
$('#sdbDevice').addEventListener('change', updateSdbActionAvailability);
$('#chooseWgt').addEventListener('click', () => chooseWgt().catch((error) => notify(error.message, true)));
$('#installWgt').addEventListener('click', installWgt);
$('#runApp').addEventListener('click', runApp);
$('#uninstallApp').addEventListener('click', uninstallApp);
$('#listApps').addEventListener('click', listApps);
$('#tvIp').addEventListener('input', () => {
  const host = $('#tvIp').value.trim();
  $('#sdbIp').value = host;
  $('#connectButton').hidden = !host;
  if (host) {
    $('#foundDevicePanel').hidden = false;
    $('#deviceMeta').textContent = t('guideManualReady');
    $('#discoveredTvs').hidden = true;
    setConnectionGuide('found', t('guideManualReady'));
  }
});
$('#tvIp').addEventListener('change', () => updateNetworkInfo($('#tvIp').value.trim()));
$('#copyPcIp').addEventListener('click', copyPcIp);
$$('[data-key]').forEach((button) => button.addEventListener('click', () => remoteKey(button.dataset.key)));
window.tvManager.onTvStatus((status) => {
  if (status.state === 'connected') {
    if (connectingHost && status.host !== connectingHost) return;
    activeHost = status.host;
    setRemoteEnabled(true);
    setConnectionGuide('connected', t('guideConnected'));
    setConnectionStatus('connected');
    loadDevices().catch((error) => notify(error.message, true));
  } else if (status.state === 'waiting-for-tv') {
    setConnectionGuide('pairing', t('guidePairing'));
    setConnectionStatus('waiting-for-tv');
  } else if (status.state === 'error') {
    setConnectionGuide('error', `${t('guideError')} ${status.message || ''}`);
    setConnectionStatus('error', status.message);
  } else if (status.state === 'disconnected') {
    if (status.host && connectingHost && status.host !== connectingHost) return;
    if (status.host && activeHost && status.host !== activeHost && status.host !== connectingHost) return;
    connectionUiGeneration += 1;
    activeHost = '';
    if (!status.host || status.host === connectingHost) connectingHost = '';
    setRemoteEnabled(false);
    setBusy(false);
    setConnectionStatus('disconnected');
    setConnectionGuide($('#tvIp').value.trim() ? 'found' : 'idle', t('guideDisconnected'));
  }
  else if (status.state === 'warning') notify(status.message, true);
});

setTextLanguage();
setRemoteEnabled(false);
updateSdbActionAvailability();
async function autoInitialize() {
  try {
    const version = await window.tvManager.getVersion();
    $('#appVersion').textContent = `v${version}`;
    await updateNetworkInfo();

    let devices = [];
    try {
      await loadDevices();
      devices = await window.tvManager.getDevices();
    } catch (error) {
      // A damaged local store must not prevent manual discovery and a new session.
      notify(error.message, true);
    }

    const saved = [...devices]
      .filter((device) => device.paired)
      .sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))[0];

    if (saved?.host) {
      $('#tvIp').value = saved.host;
      $('#sdbIp').value = saved.host;
      try {
        const info = await window.tvManager.probeTv(saved.host);
        $('#foundDevicePanel').hidden = false;
        $('#connectButton').hidden = false;
        $('#deviceMeta').textContent = `${info.name}${info.model ? ` · ${info.model}` : ''} · ${info.ip}`;
        await updateNetworkInfo(saved.host);
        setConnectionGuide('found', t('guideFound'));
        if (await connectTv()) return;
      } catch {
        // The saved TV may be offline or have revoked pairing; continue with discovery.
      }
    }

    // Discovery is automatic, but first-time pairing always requires an explicit user click.
    await discoverTv();
  } catch (error) {
    notify(`Automatické nastavení selhalo: ${error.message}`, true);
  }
}

autoInitialize();
