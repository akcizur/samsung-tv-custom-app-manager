import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseSdbDevices, validateAppId, validateHost } from './validation.js';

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
  if (/[\r\n\0]/.test(text)) throw new Error('Neplatný argument příkazu.');
  return `"${text.replaceAll('"', '""')}"`;
}

async function runTizen(tizenPath, args, timeout = 120_000) {
  if (!tizenPath) throw new Error('Tizen CLI nebylo nalezeno. Nainstaluj Tizen Studio a TV Extension.');
  if (/\.bat$|\.cmd$/i.test(tizenPath)) {
    const command = `"${tizenPath}" ${args.map(quoteCmd).join(' ')}`;
    return run('cmd.exe', ['/d', '/s', '/c', command], timeout);
  }
  return run(tizenPath, args, timeout);
}

export class SdbManager {
  constructor() { this.tools = { sdb: null, tizen: null }; }
  async refreshTools() { this.tools = await locateTools(); return this.tools; }

  async connect(host) {
    if (!validateHost(host)) throw new Error('Neplatná IP adresa TV.');
    if (!this.tools.sdb) await this.refreshTools();
    const result = await run(this.tools.sdb, ['connect', `${host}:26101`], 20_000);
    const devices = await this.devices();
    return { ...result, devices };
  }

  async devices() {
    if (!this.tools.sdb) await this.refreshTools();
    const result = await run(this.tools.sdb, ['devices', '-l'], 15_000);
    return parseSdbDevices(result.stdout);
  }

  async install({ serial, filePath }) {
    if (!serial) throw new Error('Vyber připojené zařízení.');
    if (!filePath || path.extname(filePath).toLowerCase() !== '.wgt') throw new Error('Vyber platný soubor .wgt.');
    await fs.access(filePath);
    if (!this.tools.tizen) await this.refreshTools();
    const result = await runTizen(this.tools.tizen, ['install', '-s', serial, '--name', path.basename(filePath), '--', path.dirname(filePath)]);
    return result;
  }

  async runApp({ serial, appId }) {
    if (!serial) throw new Error('Vyber připojené zařízení.');
    if (!validateAppId(appId)) throw new Error('Neplatné Application ID.');
    if (!this.tools.tizen) await this.refreshTools();
    return runTizen(this.tools.tizen, ['run', '-s', serial, '-p', appId]);
  }

  async uninstall({ serial, appId }) {
    if (!serial) throw new Error('Vyber připojené zařízení.');
    if (!validateAppId(appId)) throw new Error('Neplatné Application ID.');
    if (!this.tools.tizen) await this.refreshTools();
    return runTizen(this.tools.tizen, ['uninstall', '-s', serial, '-p', appId]);
  }

  async listApps({ serial }) {
    if (!serial) throw new Error('Vyber připojené zařízení.');
    if (!this.tools.sdb) await this.refreshTools();
    return run(this.tools.sdb, ['-s', serial, 'shell', '0', 'applist'], 25_000);
  }
}
