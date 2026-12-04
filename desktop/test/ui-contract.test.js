import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (relative) => readFile(path.join(here, '..', relative), 'utf8');

test('every renderer ID selector exists in the shipped HTML', async () => {
  const [renderer, html] = await Promise.all([read('src/ui/renderer.js'), read('src/ui/index.html')]);
  const selectors = new Set([...renderer.matchAll(/\$\('#([A-Za-z][A-Za-z0-9_-]*)'\)/g)].map((match) => match[1]));
  const ids = new Set([...html.matchAll(/\bid="([A-Za-z][A-Za-z0-9_-]*)"/g)].map((match) => match[1]));
  const missing = [...selectors].filter((id) => !ids.has(id)).sort();
  assert.deepEqual(missing, [], `Renderer references missing DOM IDs: ${missing.join(', ')}`);
  assert.match(html, /id="discoverButton" class="pill-button primary/);
  assert.match(html, /id="guideStepNetwork"/);
  assert.match(html, /id="guideStepFind"/);
  assert.match(html, /id="guideStepPair"/);
  assert.match(html, /<details class="manual-connection">/);
  assert.match(html, /id="remoteSurface" hidden/);
  assert.match(html, /id="savedDevicesPanel" hidden/);
  assert.match(html, /id="developerToolsPanel"/);
  assert.match(renderer, /filter\(\(device\) => device\.paired\)/);
  assert.doesNotMatch(renderer, /autoConnect/);
  assert.match(renderer, /if \(\$\('#developerToolsPanel'\)\.open\) await autoSdbConnect\(host\)/);
  const connectFlow = renderer.slice(renderer.indexOf('async function connectTv'), renderer.indexOf('async function remoteKey'));
  assert.ok(connectFlow.includes("if ($('#developerToolsPanel').open) await autoSdbConnect(host)"));
  assert.ok(renderer.includes('if (status.host && connectingHost && status.host !== connectingHost) return;'));
});

test('every renderer bridge method is exposed by the sandboxed preload', async () => {
  const [renderer, preload] = await Promise.all([read('src/ui/renderer.js'), read('src/preload.js')]);
  const used = new Set([...renderer.matchAll(/window\.tvManager\.([A-Za-z][A-Za-z0-9_]*)/g)].map((match) => match[1]));
  const exposed = new Set([...preload.matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*)\s*:/gm)].map((match) => match[1]));
  const missing = [...used].filter((method) => !exposed.has(method)).sort();
  assert.deepEqual(missing, [], `Renderer calls methods missing from preload: ${missing.join(', ')}`);
});

test('TV subnet selection is passed through the preload bridge', async () => {
  const [main, preload, renderer] = await Promise.all([
    read('src/main.js'), read('src/preload.js'), read('src/ui/renderer.js')
  ]);
  assert.match(main, /getLocalIPv4ForTarget\(targetHost\)/);
  assert.match(preload, /getNetworkInfo:\s*\(targetHost = ''\)\s*=>\s*ipcRenderer\.invoke\(['"]network:info['"],\s*targetHost\)/);
  assert.match(renderer, /getNetworkInfo\(targetHost\)/);
  assert.match(renderer, /updateNetworkInfo\(device\.host\)/);
});


test('SDB package operations stay disabled until a device reports the online state', async () => {
  const [renderer, html, main] = await Promise.all([
    read('src/ui/renderer.js'), read('src/ui/index.html'), read('src/main.js')
  ]);
  assert.match(renderer, /option\.disabled = device\.state !== 'device'/);
  assert.match(renderer, /const online = devices\.filter\(\(device\) => device\.state === 'device'\)/);
  assert.match(renderer, /updateSdbActionAvailability\(\)/);
  assert.match(html, /id="sdbDevice"/);
  assert.ok(main.includes('const attemptId = ++connectionAttemptId'));
  assert.ok(main.includes('attemptId !== connectionAttemptId'));
  assert.ok(main.includes('probeSamsungTv(host)'));
  assert.ok(renderer.includes('online.some((device) => device.serial === targetSerial)'));
  assert.ok(renderer.includes('if (attemptId !== connectionUiGeneration) {'));
  assert.ok(renderer.includes('if (attemptId === connectionUiGeneration) {'));
  assert.ok(renderer.includes('if (attemptId !== connectionUiGeneration) return false;'));
});

test('pairing cancellation invalidates both renderer and main-process attempts', async () => {
  const [renderer, main] = await Promise.all([read('src/ui/renderer.js'), read('src/main.js')]);
  assert.ok(renderer.includes('connectionUiGeneration += 1'));
  assert.ok(renderer.includes('if (attemptId !== connectionUiGeneration) {'));
  assert.ok(renderer.includes('cancelledHost = connectingHost'));
  assert.ok(main.includes('connectionAttemptId += 1'));
  assert.ok(main.includes('const attemptId = ++connectionAttemptId'));
  assert.ok(main.includes('attemptId !== connectionAttemptId'));
});
