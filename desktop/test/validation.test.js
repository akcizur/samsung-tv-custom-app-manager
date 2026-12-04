import test from 'node:test';
import assert from 'node:assert/strict';
import { createRemoteCommand, parseSdbDevices, REMOTE_KEYS, validateAppId, validateHost, validateTvHost } from '../src/lib/validation.js';

test('validates IPv4, hostnames and rejects malformed numeric addresses', () => {
  assert.equal(validateHost('192.168.1.25'), true);
  assert.equal(validateHost('samsung-tv.local'), true);
  assert.equal(validateHost('tv-01.home.lan'), true);
  assert.equal(validateHost('999.999.999.999'), false);
  assert.equal(validateHost('192.168.1'), false);
  assert.equal(validateHost('bad host'), false);
  assert.equal(validateHost('http://192.168.1.25'), false);
});

test('builds only allowlisted Samsung remote commands', () => {
  const command = createRemoteCommand(REMOTE_KEYS.ok);
  assert.equal(command.method, 'ms.remote.control');
  assert.equal(command.params.DataOfCmd, 'KEY_ENTER');
  assert.equal(command.params.TypeOfRemote, 'SendRemoteKey');
  assert.throws(() => createRemoteCommand('KEY_SHELL'));
});

test('parses SDB device output', () => {
  const devices = parseSdbDevices('List of devices attached\n192.168.1.25:26101 device UE50RU7092\nTotal devices: 1');
  assert.deepEqual(devices, [{ serial: '192.168.1.25:26101', state: 'device', description: 'UE50RU7092' }]);
});

test('validates Tizen application identifiers', () => {
  assert.equal(validateAppId('author.appname'), true);
  assert.equal(validateAppId('author'), false);
  assert.equal(validateAppId('author.app/name'), false);
});

test('TV endpoint validation allows only local IPv4 ranges', () => {
  for (const host of ['10.0.0.12', '172.16.0.12', '172.31.255.10', '192.168.1.25', '169.254.1.5']) {
    assert.equal(validateTvHost(host), true, host);
  }
  for (const host of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '192.167.1.25', 'samsung-tv.local', 'localhost']) {
    assert.equal(validateTvHost(host), false, host);
  }
});
