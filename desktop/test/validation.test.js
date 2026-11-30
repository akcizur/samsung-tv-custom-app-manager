import test from 'node:test';
import assert from 'node:assert/strict';
import { createRemoteCommand, parseSdbDevices, REMOTE_KEYS, validateAppId, validateHost } from '../src/lib/validation.js';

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
