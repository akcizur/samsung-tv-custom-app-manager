import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DeviceStore } from '../src/lib/device-store.js';

async function createStore(safeStorage) {
  const directory = await mkdtemp(path.join(tmpdir(), 'samsung-tv-manager-'));
  const app = { getPath: () => directory };
  return {
    directory,
    store: new DeviceStore({ app, safeStorage })
  };
}

function mockSafeStorage() {
  return {
    isEncryptionAvailable: () => true,
    encryptString: (value) => Buffer.from('encrypted:' + value),
    decryptString: (value) => {
      const decoded = value.toString();
      if (!decoded.startsWith('encrypted:')) throw new Error('Invalid encrypted payload');
      return decoded.slice('encrypted:'.length);
    }
  };
}

test('concurrent first-run saves do not overwrite each other', async (t) => {
  const { directory, store } = await createStore(mockSafeStorage());
  t.after(() => rm(directory, { recursive: true, force: true }));

  await Promise.all(Array.from({ length: 12 }, (_, index) => store.save({
    host: '192.168.1.' + (20 + index),
    token: 'token-' + index,
    name: 'Samsung TV ' + index
  })));

  const devices = await store.list();
  assert.equal(devices.length, 12);
  assert.equal(devices.every((device) => device.paired), true);
  assert.equal(await store.getToken('192.168.1.20'), 'token-0');
  assert.equal(await store.getToken('192.168.1.31'), 'token-11');

  const raw = await readFile(path.join(directory, 'devices.json'), 'utf8');
  assert.equal(raw.includes('token-0'), false);
  assert.equal(raw.includes('token-11'), false);
});

test('device list never exposes encrypted token material', async (t) => {
  const { directory, store } = await createStore(mockSafeStorage());
  t.after(() => rm(directory, { recursive: true, force: true }));

  await store.save({ host: '192.168.1.25', token: 'secret-token', name: 'Samsung TV' });
  const [device] = await store.list();
  assert.equal(device.host, '192.168.1.25');
  assert.equal(device.paired, true);
  assert.equal(Object.hasOwn(device, 'tokenEncrypted'), false);
  assert.equal(Object.hasOwn(device, 'token'), false);
});

test('pairing token is not saved when Windows secure storage is unavailable', async (t) => {
  const { directory, store } = await createStore({
    isEncryptionAvailable: () => false
  });
  t.after(() => rm(directory, { recursive: true, force: true }));

  await assert.rejects(
    () => store.save({ host: '192.168.1.25', token: 'secret-token' }),
    /secure storage není dostupné/i
  );
  assert.deepEqual(await store.list(), []);
});

test('corrupted device storage is preserved and never replaced with an empty database', async (t) => {
  const { directory, store } = await createStore(mockSafeStorage());
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = path.join(directory, 'devices.json');
  const corrupted = '{"devices": broken';
  await (await import('node:fs/promises')).writeFile(file, corrupted, 'utf8');
  await assert.rejects(() => store.list(), /poškozený/i);
  assert.equal(await readFile(file, 'utf8'), corrupted);
});

test('failed device-store writes do not leak uncommitted changes into the cache', async (t) => {
  const { directory, store } = await createStore(mockSafeStorage());
  t.after(() => rm(directory, { recursive: true, force: true }));

  await store.save({ host: '192.168.1.25', name: 'Existing TV' });
  store.write = async () => { throw new Error('disk full'); };

  await assert.rejects(
    () => store.save({ host: '192.168.1.26', name: 'Uncommitted TV' }),
    /disk full/
  );
  const devices = await store.list();
  assert.equal(devices.length, 1);
  assert.equal(devices[0].host, '192.168.1.25');
  assert.equal(devices.some((device) => device.host === '192.168.1.26'), false);
});
