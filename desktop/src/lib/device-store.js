import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { validateTvHost } from './validation.js';

export class DeviceStore {
  constructor({ app, safeStorage }) {
    this.filePath = path.join(app.getPath('userData'), 'devices.json');
    this.safeStorage = safeStorage;
    this.cache = null;
    this.readPromise = null;
    this.writeQueue = Promise.resolve();
    this.mutationQueue = Promise.resolve();
  }

  async read() {
    if (this.cache) return this.cache;
    if (this.readPromise) return this.readPromise;

    this.readPromise = (async () => {
      let raw;
      try {
        raw = await fs.readFile(this.filePath, 'utf8');
      } catch (error) {
        if (error?.code === 'ENOENT') {
          this.cache = { devices: {} };
          return this.cache;
        }
        throw new Error('Nelze načíst uložená zařízení. Soubor nebyl změněn: ' + error.message);
      }

      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        // Never silently replace a damaged file with an empty store.
        throw new Error('Soubor uložených televizorů je poškozený. Původní data zůstala zachována: ' + error.message);
      }

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
        || !parsed.devices || typeof parsed.devices !== 'object' || Array.isArray(parsed.devices)) {
        throw new Error('Soubor uložených televizorů má neplatnou strukturu. Původní data zůstala zachována.');
      }

      this.cache = { devices: parsed.devices };
      return this.cache;
    })();

    try {
      return await this.readPromise;
    } finally {
      this.readPromise = null;
    }
  }

  async write(data) {
    const serialized = JSON.stringify(data, null, 2);
    const writeTask = this.writeQueue.then(async () => {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      const temporary = this.filePath + '.' + process.pid + '.' + randomUUID() + '.tmp';
      try {
        await fs.writeFile(temporary, serialized, { mode: 0o600 });
        await fs.rename(temporary, this.filePath);
      } catch (error) {
        await fs.rm(temporary, { force: true }).catch(() => {});
        throw error;
      }
    });
    this.writeQueue = writeTask.catch(() => {});
    await writeTask;
    this.cache = data;
  }

  async list() {
    const data = await this.read();
    return Object.values(data.devices)
      .filter((device) => device && typeof device === 'object' && validateTvHost(device.host))
      .map(({ tokenEncrypted, ...publicDevice }) => ({
        ...publicDevice,
        paired: Boolean(tokenEncrypted)
      }));
  }

  async getToken(host) {
    if (!validateTvHost(host)) return '';
    const data = await this.read();
    const encrypted = data.devices[host]?.tokenEncrypted;
    if (!encrypted || !this.safeStorage?.isEncryptionAvailable?.()) return '';
    try { return this.safeStorage.decryptString(Buffer.from(encrypted, 'base64')); } catch { return ''; }
  }

  async mutateDevices(mutator) {
    const task = this.mutationQueue.then(async () => {
      const current = await this.read();
      const next = { devices: { ...current.devices } };
      const result = await mutator(next);
      await this.write(next);
      return result;
    });
    this.mutationQueue = task.catch(() => {});
    return task;
  }

  async save({ host, token = '', name = '', model = '' }) {
    if (!validateTvHost(host)) throw new Error('Neplatná lokální IPv4 adresa televizoru.');
    return this.mutateDevices((data) => {
      const previous = data.devices[host] ?? {};
      let tokenEncrypted = previous.tokenEncrypted ?? '';
      if (token) {
        if (!this.safeStorage?.isEncryptionAvailable?.()) {
          throw new Error('Windows secure storage není dostupné. Token nebyl uložen.');
        }
        tokenEncrypted = this.safeStorage.encryptString(token).toString('base64');
      }
      data.devices[host] = {
        host,
        name: name || previous.name || 'Samsung TV',
        model: model || previous.model || '',
        tokenEncrypted,
        updatedAt: new Date().toISOString()
      };
      return { host, name: data.devices[host].name, model: data.devices[host].model, paired: Boolean(tokenEncrypted) };
    });
  }

  async remove(host) {
    if (!validateTvHost(host)) throw new Error('Neplatná lokální IPv4 adresa televizoru.');
    return this.mutateDevices((data) => {
      delete data.devices[host];
      return true;
    });
  }
}
