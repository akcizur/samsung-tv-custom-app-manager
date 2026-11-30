import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function getFreePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const { port } = probe.address();
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  return port;
}

async function waitForHealth(baseUrl, child) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Manager exited early with code ${child.exitCode}.`);
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return response.json();
    } catch { /* server is still starting */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Manager did not become ready within 10 seconds.');
}

const dataDir = await mkdtemp(path.join(tmpdir(), 'samsung-tv-manager-test-'));
const port = await getFreePort();
const baseUrl = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(port), MANAGER_DATA_DIR: dataDir, NO_BROWSER: '1' },
  stdio: 'ignore',
  windowsHide: true
});

try {
  const health = await waitForHealth(baseUrl, child);
  assert.equal(health.ok, true, 'health endpoint should respond');
  assert.equal(health.port, port, 'health endpoint should report the chosen port');

  const packages = await fetch(`${baseUrl}/api/packages`);
  assert.equal(packages.status, 200, 'package library should be readable');
  assert.deepEqual((await packages.json()).packages, [], 'isolated package library should start empty');

  const workspaces = await fetch(`${baseUrl}/api/workspaces`);
  assert.equal(workspaces.status, 200, 'workspace list should be readable');
  assert.deepEqual((await workspaces.json()).workspaces, [], 'isolated workspace list should start empty');

  const invalidIpv4 = await fetch(`${baseUrl}/api/config`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tvIp: '999.999.999.999' })
  });
  assert.equal(invalidIpv4.status, 400, 'out-of-range IPv4 octets must be rejected');

  const malformedIpv4 = await fetch(`${baseUrl}/api/config`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tvIp: '192.168.1' })
  });
  assert.equal(malformedIpv4.status, 400, 'incomplete dotted IPv4 literals must be rejected');

  const validHostname = await fetch(`${baseUrl}/api/config`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tvIp: 'samsung-tv.local' })
  });
  assert.equal(validHostname.status, 200, 'valid mDNS hostnames should be accepted');

  const validIpv4 = await fetch(`${baseUrl}/api/config`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tvIp: '192.168.1.25' })
  });
  assert.equal(validIpv4.status, 200, 'valid IPv4 addresses should be accepted');

  const badOrigin = await fetch(`${baseUrl}/api/health`, { headers: { origin: 'https://example.invalid' } });
  assert.equal(badOrigin.status, 403, 'foreign browser origins must be rejected');

  const traversal = await fetch(`${baseUrl}/..%2fserver.js`);
  assert.ok([403, 404].includes(traversal.status), 'filesystem traversal must not expose server files');

  const invalidFilename = await fetch(`${baseUrl}/api/packages/upload`, {
    method: 'POST', headers: { 'x-filename': 'payload.txt' }, body: Buffer.from('not a WGT')
  });
  assert.equal(invalidFilename.status, 400, 'non-WGT upload filenames must be rejected');

  const invalidWgt = await fetch(`${baseUrl}/api/packages/upload`, {
    method: 'POST', headers: { 'x-filename': 'payload.wgt' }, body: Buffer.from('not a ZIP archive')
  });
  assert.equal(invalidWgt.status, 400, 'non-ZIP WGT payloads must be rejected');

  const badAppId = await fetch(`${baseUrl}/api/run`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ appId: 'not an app id' })
  });
  assert.equal(badAppId.status, 400, 'invalid application IDs must be rejected');

  const createWorkspace = await fetch(`${baseUrl}/api/workspaces`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Test TV App' })
  });
  assert.equal(createWorkspace.status, 201, 'a workspace should be created from the built-in template');
  const workspacePayload = await createWorkspace.json();
  assert.equal(workspacePayload.workspace.folder, 'test-tv-app');
  const workspaceConfig = await readFile(path.join(dataDir, 'workspaces', 'test-tv-app', 'config.xml'), 'utf8');
  assert.ok(workspaceConfig.includes(workspacePayload.workspace.appId), 'generated config should contain its app ID');
  assert.ok(!workspaceConfig.includes('__APP_ID__'), 'template placeholders should all be replaced');

  const buildWithoutCertificate = await fetch(`${baseUrl}/api/build`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ folder: 'test-tv-app' })
  });
  assert.equal(buildWithoutCertificate.status, 400, 'build should require an explicit signing profile');

  console.log('Smoke tests passed: health, library APIs, IPv4/hostname validation, CORS, traversal, WGT validation, app ID validation and workspace generation.');
} finally {
  if (child.exitCode === null) {
    child.kill('SIGTERM');
    await new Promise(resolve => {
      const timer = setTimeout(resolve, 2_000);
      child.once('exit', () => { clearTimeout(timer); resolve(); });
    });
  }
  await rm(dataDir, { recursive: true, force: true });
}
