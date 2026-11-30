import fs from 'node:fs/promises';
import path from 'node:path';

export class DeviceStore {
  constructor({ app, safeStorage }) {
    this.filePath = path.join(app.getPath('userData'), 'devices.json');
    this.safeStorage = safeStorage;
    this.cache = null;
  }

  async read() {
    if (this.cache) return this.cache;
    try {
      const parsed = JSON.parse(await fs.readFile(this.filePath, 'utf8'));
      this.cache = parsed && typeof parsed === 'object' && parsed.devices ? parsed : { devices: {} };
    } catch {
      this.cache = { devices: {} };
    }
    return this.cache;
  }

  async write(data) {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const temporary = `${this.filePath}.tmp`;
    await fs.writeFile(temporary, JSON.stringify(data, null, 2), { mode: 0o600 });
    await fs.rename(temporary, this.filePath);
    this.cache = data;
  }

  async list() {
    const data = await this.read();
    return Object.values(data.devices).map(({ tokenEncrypted, ...publicDevice }) => ({ ...publicDevice, paired: Boolean(tokenEncrypted) }));
  }

  async getToken(host) {
    const data = await this.read();
    const encrypted = data.devices[host]?.tokenEncrypted;
    if (!encrypted || !this.safeStorage?.isEncryptionAvailable?.()) return '';
    try { return this.safeStorage.decryptString(Buffer.from(encrypted, 'base64')); } catch { return ''; }
  }

  async save({ host, token = '', name = '', model = '' }) {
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
