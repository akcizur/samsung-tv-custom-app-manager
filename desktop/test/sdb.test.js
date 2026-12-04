import test from 'node:test';
import assert from 'node:assert/strict';
import { createTizenBatchCommand, SdbManager } from '../src/lib/sdb.js';

function managerWith(commandRunner, options = {}) {
  return new SdbManager({
    commandRunner,
    toolLocator: async () => ({ sdb: 'sdb.exe', tizen: 'tizen.bat' }),
    sleep: async () => {},
    connectTimeoutMs: 250,
    pollIntervalMs: 1,
    ...options
  });
}

test('SDB connect waits until the TV is really online', async () => {
  let deviceReads = 0;
  const calls = [];
  const manager = managerWith(async (_executable, args) => {
    calls.push(args);
    if (args[0] === 'connect') return { stdout: 'connected to 192.168.1.25:26101', stderr: '' };
    deviceReads += 1;
    return {
      stdout: deviceReads === 1
        ? 'List of devices attached'
        : 'List of devices attached\n192.168.1.25:26101 device UE50RU7092',
      stderr: ''
    };
  });

  const result = await manager.connect('192.168.1.25');
  assert.equal(deviceReads, 2);
  assert.equal(result.serial, '192.168.1.25:26101');
  assert.equal(result.devices[0].state, 'device');
  assert.deepEqual(calls[1], ['connect', '192.168.1.25:26101']);
});

test('SDB connect reports an explicit authorization failure instead of claiming success', async () => {
  const manager = managerWith(async (_executable, args) => {
    if (args[0] === 'connect') return { stdout: 'connected', stderr: '' };
    return { stdout: 'List of devices attached\n192.168.1.25:26101 unauthorized', stderr: '' };
  }, { connectTimeoutMs: 0 });

  await assert.rejects(
    () => manager.connect('192.168.1.25'),
    /odmítl SDB autorizaci/i
  );
});

test('Tizen operations are blocked while the selected SDB device is offline', async () => {
  let tizenInvocations = 0;
  const manager = managerWith(async (_executable, args) => {
    if (args[0] === 'devices') {
      return { stdout: 'List of devices attached\n192.168.1.25:26101 offline', stderr: '' };
    }
    tizenInvocations += 1;
    return { stdout: 'unexpected', stderr: '' };
  });

  await assert.rejects(
    () => manager.runApp({ serial: '192.168.1.25:26101', appId: 'author.appname' }),
    /offline/i
  );
  assert.equal(tizenInvocations, 0);
});

test('SDB serial validation accepts only a TV IPv4 endpoint and rejects command-line syntax', async () => {
  const manager = managerWith(async () => ({ stdout: '', stderr: '' }));
  assert.equal((await import('../src/lib/validation.js')).validateSdbSerial('192.168.1.25:26101'), true);
  assert.equal((await import('../src/lib/validation.js')).validateSdbSerial('999.999.999.999:26101'), false);
  await assert.rejects(
    () => manager.listApps({ serial: '--help' }),
    /platné SDB zařízení/i
  );
  await assert.rejects(
    () => manager.listApps({ serial: '192.168.1.25:26101 --help' }),
    /platné SDB zařízení/i
  );
});

test('SDB reuses an existing online connection without issuing connect again', async () => {
  const calls = [];
  const manager = managerWith(async (_executable, args) => {
    calls.push(args);
    return { stdout: 'List of devices attached\n192.168.1.25:26101 device UE50RU7092', stderr: '' };
  });
  const result = await manager.connect('192.168.1.25');
  assert.equal(result.alreadyConnected, true);
  assert.equal(result.devices[0].state, 'device');
  assert.deepEqual(calls, [['devices', '-l']]);
});

test('SDB verifies device state even when connect command returns an already-connected error', async () => {
  let reads = 0;
  const manager = managerWith(async (_executable, args) => {
    if (args[0] === 'connect') throw new Error('device already connected');
    reads += 1;
    return {
      stdout: reads === 1
        ? 'List of devices attached'
        : 'List of devices attached\n192.168.1.25:26101 device UE50RU7092',
      stderr: ''
    };
  });
  const result = await manager.connect('192.168.1.25');
  assert.equal(result.serial, '192.168.1.25:26101');
  assert.equal(result.devices[0].state, 'device');
});

test('Tizen batch invocation preserves executable and package paths containing spaces', () => {
  const command = createTizenBatchCommand(
    'C:\\Program Files\\Tizen Studio\\tools\\ide\\bin\\tizen.bat',
    ['install', '-s', '192.168.1.25:26101', '--name', 'My TV app.wgt', '--', 'C:\\Users\\Tester\\TV Apps']
  );
  assert.equal(
    command,
    '""C:\\Program Files\\Tizen Studio\\tools\\ide\\bin\\tizen.bat" "install" "-s" "192.168.1.25:26101" "--name" "My TV app.wgt" "--" "C:\\Users\\Tester\\TV Apps""'
  );
  assert.throws(
    () => createTizenBatchCommand('C:\\Tizen\\100%\\tizen.bat', ['install']),
    /Neplatná cesta/
  );
});
