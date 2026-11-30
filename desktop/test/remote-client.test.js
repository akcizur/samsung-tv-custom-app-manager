import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { SamsungRemoteClient } from '../src/lib/remote-client.js';

class FakeSocket extends EventEmitter {
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  constructor(url, options) {
    super();
    this.url = url;
    this.options = options;
    this.readyState = 0;
    FakeSocket.instance = this;
    queueMicrotask(() => { this.readyState = FakeSocket.OPEN; this.emit('open'); });
  }
  send(value) { this.lastMessage = value; }
  close() { this.readyState = FakeSocket.CLOSED; this.emit('close', 1000, Buffer.from('closed')); }
  receive(value) { this.emit('message', Buffer.from(JSON.stringify(value))); }
}

test('connects after Samsung pairing event and sends the expected remote key', async () => {
  const client = new SamsungRemoteClient({ WebSocketImpl: FakeSocket, timeoutMs: 200 });
  const pending = client.connect({ host: '192.168.1.25' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(FakeSocket.instance.url, /wss:\/\/192\.168\.1\.25:8002/);
  assert.equal(FakeSocket.instance.options.rejectUnauthorized, false);
  FakeSocket.instance.receive({ event: 'ms.channel.connect', data: { token: 'test-token' } });
  const result = await pending;
  assert.equal(result.token, 'test-token');
  client.sendKey('KEY_ENTER');
  assert.equal(JSON.parse(FakeSocket.instance.lastMessage).params.DataOfCmd, 'KEY_ENTER');
  client.disconnect();
});

test('rejects invalid host before creating a socket', async () => {
  const client = new SamsungRemoteClient({ WebSocketImpl: FakeSocket });
  await assert.rejects(() => client.connect({ host: '999.999.999.999' }), /platnou IP/);
});
