import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('sandboxed preload is a plain CommonJS script supported by Electron 45', async () => {
  const preload = await readFile(path.join(root, 'src/preload.js'), 'utf8');
  const main = await readFile(path.join(root, 'src/main.js'), 'utf8');
  assert.match(preload, /require\(['"]electron['"]\)/);
  assert.doesNotMatch(preload, /^\s*import\s/m);
  assert.match(main, /sandbox:\s*true/);
  assert.match(main, /preload:\s*path\.join\(__dirname, ['"]preload\.js['"]\)/);
});

test('preload exposes the automatic discovery and network diagnostics bridge', async () => {
  const preload = await readFile(path.join(root, 'src/preload.js'), 'utf8');
  assert.match(preload, /discoverTvs:\s*\(\)\s*=>\s*ipcRenderer\.invoke\(['"]tv:discover['"]\)/);
  assert.match(preload, /getNetworkInfo:\s*\(targetHost = ''\)\s*=>\s*ipcRenderer\.invoke\(['"]network:info['"],\s*targetHost\)/);
});


test('preload executes with the sandbox Electron require and exposes only the intended bridge', async () => {
  const preload = await readFile(path.join(root, 'src/preload.js'), 'utf8');
  let exposedName = '';
  let exposedApi;
  const listeners = new Map();
  const ipcRenderer = {
    invoke: (channel, ...args) => Promise.resolve({ channel, args }),
    on: (channel, callback) => listeners.set(channel, callback),
    removeListener: (channel) => listeners.delete(channel)
  };
  vm.runInNewContext(preload, {
    require: (name) => { assert.equal(name, 'electron'); return { contextBridge: { exposeInMainWorld: (name, api) => { exposedName = name; exposedApi = api; } }, ipcRenderer }; }
  });
  assert.equal(exposedName, 'tvManager');
  assert.equal(typeof exposedApi.discoverTvs, 'function');
  assert.equal(typeof exposedApi.copyText, 'function');
  assert.deepEqual(await exposedApi.copyText('192.168.1.40'), { channel: 'clipboard:write-text', args: ['192.168.1.40'] });
  assert.equal(typeof exposedApi.connectTv, 'function');
  assert.equal(typeof exposedApi.installWgt, 'function');
  assert.deepEqual(await exposedApi.getVersion(), { channel: 'app:version', args: [] });
  const removeListener = exposedApi.onTvStatus(() => {});
  assert.equal(listeners.has('tv:status'), true);
  removeListener();
  assert.equal(listeners.has('tv:status'), false);
});
