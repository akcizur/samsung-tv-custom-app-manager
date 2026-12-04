import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export class DeviceStore {
  constructor({ app, safeStorage }) {
    this.filePath = path.join(app.getPath('userData'), 'devices.json');
    this.safeStorage = safeStorage;
    this.cache = null;
    this.readPromise = null;
    this.writeQueue = Promise.resolve();
  }

  async read() {
    if (this.cache) return this.cache;
    if (this.readPromise) return this.readPromise;

    this.readPromise = (async () => {
      try {
        const parsed = JSON.parse(await fs.readFile(this.filePath, 'utf8'));
        const devices = parsed?.devices;
        this.cache = devices && typeof devices === 'object' && !Array.isArray(devices)
          ? { devices }
          : { devices: {} };
      } catch {
        this.cache = { devices: {} };
      }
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
    return Object.values(data.devices).map(({ tokenEncrypted, ...publicDevice }) => ({
      ...publicDevice,
      paired: Boolean(tokenEncrypted)
    }));
  }

  async getToken(host) {
    const data = await this.read();
    const encrypted = data.devices[host]?.tokenEncrypted;
    if (!encrypted || !this.safeStorage?.isEncryptionAvailable?.()) return '';
    try { return this.safeStorage.decryptString(Buffer.from(encrypted, 'base64')); } catch { return ''; }
  }

  async save({ host, token = '', name = '', model = '' }) {
    if (!host) throw new Error('Chybí adresa televizoru.');
    const data = await this.read();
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
    await this.write(data);
    return { host, name: data.devices[host].name, model: data.devices[host].model, paired: Boolean(tokenEncrypted) };
  }

  async remove(host) {
    const data = await this.read();
    delete data.devices[host];
    await this.write(data);
    return true;
  }
}
