import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseSdbDevices, validateAppId, validateSdbSerial, validateTvHost } from './validation.js';

const execFileAsync = promisify(execFile);
const MAX_BUFFER = 2 * 1024 * 1024;

async function run(executable, args, timeout = 30_000) {
  if (!executable) throw new Error('Nástroj nebyl nalezen. Nainstaluj Tizen Studio nebo nastav cestu v PATH.');
  try {
    const { stdout, stderr } = await execFileAsync(executable, args.map(String), {
      windowsHide: true,
      timeout,
      maxBuffer: MAX_BUFFER,
      encoding: 'utf8'
    });
    return { stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (error) {
    const details = [error.stdout, error.stderr, error.message].filter(Boolean).join('\n').trim();
    throw new Error(details || 'Příkaz se nepodařilo spustit.');
  }
}

async function findExecutable(names, candidates) {
  for (const candidate of candidates) {
    try { await fs.access(candidate); return candidate; } catch { /* continue */ }
  }
  for (const name of names) {
    try {
      const { stdout } = await execFileAsync('where.exe', [name], { windowsHide: true, timeout: 5000 });
      const match = stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
      if (match) return match;
    } catch { /* continue */ }
  }
  return null;
}

export async function locateTools() {
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const home = process.env.USERPROFILE || '';
  const tizenRoots = [
    process.env.TIZEN_STUDIO,
    path.join(programFiles, 'Tizen Studio'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Tizen Studio'),
    'C:\\tizen-studio',
    path.join(home, 'tizen-studio'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Tizen Studio')
  ].filter(Boolean);
  const sdb = await findExecutable(['sdb.exe', 'sdb'], [
    process.env.SDB_PATH,
    ...tizenRoots.map((root) => path.join(root, 'tools', 'sdb.exe'))
  ].filter(Boolean));
  const tizen = await findExecutable(['tizen.bat', 'tizen.exe', 'tizen'], [
    process.env.TIZEN_PATH,
    ...tizenRoots.flatMap((root) => [
      path.join(root, 'tools', 'ide', 'bin', 'tizen.bat'),
      path.join(root, 'tools', 'tizen.bat')
    ])
  ].filter(Boolean));
  return { sdb, tizen };
}

function quoteCmd(value) {
  const text = String(value);
  if (/[\r\n\0"%!]/.test(text)) throw new Error('Argument příkazu obsahuje nepodporované znaky.');
  return '"' + text + '"';
}

export function createTizenBatchCommand(tizenPath, args) {
  const executable = String(tizenPath ?? '');
  if (!executable || /[\r\n\0"%!"]/.test(executable)) {
    throw new Error('Neplatná cesta k Tizen CLI.');
  }
  const command = '"' + executable + '" ' + args.map(quoteCmd).join(' ');
  // cmd.exe /s /c removes one outer quote pair. Keep a second pair around
  // the complete command so the executable and every argument stay quoted.
  return '"' + command + '"';
}

async function runTizen(tizenPath, args, timeout = 120_000) {
  if (!tizenPath) throw new Error('Tizen CLI nebylo nalezeno. Nainstaluj Tizen Studio a TV Extension.');
  if (/\.bat$|\.cmd$/i.test(tizenPath)) {
    return run('cmd.exe', ['/d', '/s', '/c', createTizenBatchCommand(tizenPath, args)], timeout);
  }
  return run(tizenPath, args, timeout);
}

const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export class SdbManager {
  constructor({
    commandRunner = run,
    toolLocator = locateTools,
    sleep = pause,
    connectTimeoutMs = 12_000,
    pollIntervalMs = 400
  } = {}) {
    this.tools = { sdb: null, tizen: null };
    this.commandRunner = commandRunner;
    this.toolLocator = toolLocator;
    this.sleep = sleep;
    this.connectTimeoutMs = connectTimeoutMs;
    this.pollIntervalMs = pollIntervalMs;
  }

  async refreshTools() {
    this.tools = await this.toolLocator();
    return this.tools;
  }

  async connect(host) {
    const targetHost = String(host ?? '').trim();
    if (!validateTvHost(targetHost)) throw new Error('Zadej lokální IPv4 adresu televizoru.');
    if (!this.tools.sdb) await this.refreshTools();
    if (!this.tools.sdb) throw new Error('SDB nebylo nalezeno. Nainstaluj Tizen Studio a TV Extension.');

    const serial = targetHost + ':26101';
    let lastDevices = [];
    let lastDeviceError = null;

    // Reuse an existing connection. Some SDB builds return a non-zero exit code
    // for "already connected", even when the device is healthy.
    try {
      lastDevices = await this.devices();
      const existing = lastDevices.find((entry) => entry.serial === serial);
      if (existing?.state === 'device') {
        return { stdout: 'Already connected to ' + serial, stderr: '', devices: lastDevices, serial, alreadyConnected: true };
      }
    } catch (error) {
      lastDeviceError = error;
    }

    let commandResult = { stdout: '', stderr: '' };
    let commandError = null;
    try {
      commandResult = await this.commandRunner(this.tools.sdb, ['connect', serial], 20_000);
    } catch (error) {
      // Do not fail immediately: an existing transport or a delayed response
      // can make "connect" fail while the device is already becoming available.
      commandError = error;
    }

    const deadline = Date.now() + this.connectTimeoutMs;
    do {
      try {
        lastDevices = await this.devices();
        lastDeviceError = null;
      } catch (error) {
        lastDeviceError = error;
      }
      const device = lastDevices.find((entry) => entry.serial === serial);
      if (device?.state === 'device') {
        return { ...commandResult, devices: lastDevices, serial, alreadyConnected: false };
      }
      if (Date.now() >= deadline) break;
      await this.sleep(this.pollIntervalMs);
    } while (true);

    const device = lastDevices.find((entry) => entry.serial === serial);
    if (device?.state === 'unauthorized') {
      throw new Error('Televizor odmítl SDB autorizaci. Zkontroluj Developer Mode, IP tohoto počítače a potvrď případný požadavek na TV.');
    }
    if (device?.state === 'offline') {
      throw new Error('Televizor se v SDB hlásí jako offline. Restartuj TV po nastavení Developer Mode a zkus připojení znovu.');
    }
    if (lastDeviceError && !device) {
      throw new Error('SDB se sice spustilo, ale stav zařízení se nepodařilo ověřit: ' + lastDeviceError.message);
    }
    if (commandError) {
      throw new Error('SDB connect selhalo: ' + commandError.message);
    }
    throw new Error('SDB příkaz byl odeslán, ale televizor ' + serial + ' se nepotvrdil jako online zařízení. Ověř Developer Mode, IP počítače a restart televizoru.');
  }

  async devices() {
    if (!this.tools.sdb) await this.refreshTools();
    const result = await this.commandRunner(this.tools.sdb, ['devices', '-l'], 15_000);
    return parseSdbDevices(result.stdout);
  }

  async assertDeviceReady(serial) {
    if (!validateSdbSerial(serial)) throw new Error('Vyber platné SDB zařízení.');
    const devices = await this.devices();
    const device = devices.find((entry) => entry.serial === serial);
    if (!device) throw new Error('Vybrané zařízení už není v seznamu SDB. Obnov seznam nebo připoj televizor znovu.');
    if (device.state !== 'device') {
      const state = device.state === 'unauthorized'
        ? 'Televizor zatím nepotvrdil SDB autorizaci.'
        : device.state === 'offline'
          ? 'Televizor je v SDB offline. Restartuj jej po nastavení Developer Mode.'
          : 'SDB hlásí stav "' + device.state + '".';
      throw new Error(state);
    }
    return device;
  }

  async install({ serial, filePath }) {
    if (!validateSdbSerial(serial)) throw new Error('Vyber platné SDB zařízení (TV IP:26101).');
    if (!filePath || path.extname(filePath).toLowerCase() !== '.wgt') throw new Error('Vyber platný soubor .wgt.');
    await fs.access(filePath);
    await this.assertDeviceReady(serial);
    if (!this.tools.tizen) await this.refreshTools();
    return runTizen(this.tools.tizen, ['install', '-s', serial, '--name', path.basename(filePath), '--', path.dirname(filePath)]);
  }

  async runApp({ serial, appId }) {
    if (!validateSdbSerial(serial)) throw new Error('Vyber platné SDB zařízení (TV IP:26101).');
    if (!validateAppId(appId)) throw new Error('Neplatné Application ID.');
    await this.assertDeviceReady(serial);
    if (!this.tools.tizen) await this.refreshTools();
    return runTizen(this.tools.tizen, ['run', '-s', serial, '-p', appId]);
  }

  async uninstall({ serial, appId }) {
    if (!validateSdbSerial(serial)) throw new Error('Vyber platné SDB zařízení (TV IP:26101).');
    if (!validateAppId(appId)) throw new Error('Neplatné Application ID.');
    await this.assertDeviceReady(serial);
    if (!this.tools.tizen) await this.refreshTools();
    return runTizen(this.tools.tizen, ['uninstall', '-s', serial, '-p', appId]);
  }

  async listApps({ serial }) {
    if (!validateSdbSerial(serial)) throw new Error('Vyber platné SDB zařízení (TV IP:26101).');
    await this.assertDeviceReady(serial);
    if (!this.tools.sdb) await this.refreshTools();
    return this.commandRunner(this.tools.sdb, ['-s', serial, 'shell', '0', 'applist'], 25_000);
  }
}
