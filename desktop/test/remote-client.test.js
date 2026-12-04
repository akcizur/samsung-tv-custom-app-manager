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
  close() {
    this.readyState = FakeSocket.CLOSED;
    this.emit('close', 1000, Buffer.from('closed'));
  }
  receive(value) { this.emit('message', Buffer.from(JSON.stringify(value))); }
}

class FallbackSocket extends EventEmitter {
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static instances = [];
  constructor(url, options) {
    super();
    this.url = url;
    this.options = options;
    this.readyState = 0;
    FallbackSocket.instances.push(this);
    queueMicrotask(() => {
      if (url.startsWith('wss://')) {
        this.readyState = FallbackSocket.CLOSED;
        this.emit('error', new Error('TLS handshake failed'));
        this.emit('close', 1006, Buffer.from('TLS handshake failed'));
      } else {
        this.readyState = FallbackSocket.OPEN;
        this.emit('open');
      }
    });
  }
  send(value) { this.lastMessage = value; }
  close() {
    this.readyState = FallbackSocket.CLOSED;
    this.emit('close', 1000, Buffer.from('closed'));
  }
  receive(value) { this.emit('message', Buffer.from(JSON.stringify(value))); }
}

class SecureOpenSocket extends EventEmitter {
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  static instances = [];
  constructor(url, options) {
    super();
    this.url = url;
    this.options = options;
    this.readyState = 0;
    SecureOpenSocket.instances.push(this);
    queueMicrotask(() => { this.readyState = SecureOpenSocket.OPEN; this.emit('open'); });
  }
  close() {
    this.readyState = SecureOpenSocket.CLOSED;
    this.emit('close', 1000, Buffer.from('closed'));
  }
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
  assert.equal(result.port, 8002);
  assert.equal(client.isConnected('192.168.1.25'), true);
  client.sendKey('KEY_ENTER');
  assert.equal(JSON.parse(FakeSocket.instance.lastMessage).params.DataOfCmd, 'KEY_ENTER');
  client.disconnect();
  assert.equal(client.isConnected('192.168.1.25'), false);
  assert.equal(client.host, null);
});

test('rejects invalid host before creating a socket', async () => {
  const client = new SamsungRemoteClient({ WebSocketImpl: FakeSocket });
  await assert.rejects(() => client.connect({ host: '999.999.999.999' }), /lokální IPv4/);
});

test('falls back to the legacy ws endpoint when the secure endpoint cannot open', async () => {
  FallbackSocket.instances = [];
  const client = new SamsungRemoteClient({ WebSocketImpl: FallbackSocket, timeoutMs: 200, handshakeTimeoutMs: 30 });
  const pending = client.connect({ host: '192.168.1.25' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(FallbackSocket.instances.length, 2);
  assert.match(FallbackSocket.instances[0].url, /^wss:\/\/192\.168\.1\.25:8002/);
  assert.match(FallbackSocket.instances[1].url, /^ws:\/\/192\.168\.1\.25:8001/);
  FallbackSocket.instances[1].receive({ event: 'ms.channel.connect', data: { token: 'legacy-token' } });
  const result = await pending;
  assert.equal(result.port, 8001);
  assert.equal(result.token, 'legacy-token');
  client.disconnect();
});

test('does not switch endpoints after the TV has opened the secure pairing session', async () => {
  SecureOpenSocket.instances = [];
  const client = new SamsungRemoteClient({ WebSocketImpl: SecureOpenSocket, timeoutMs: 20, handshakeTimeoutMs: 10 });
  await assert.rejects(() => client.connect({ host: '192.168.1.25' }), /TV nepotvrdila spojení/);
  assert.equal(SecureOpenSocket.instances.length, 1);
  assert.match(SecureOpenSocket.instances[0].url, /^wss:\/\/192\.168\.1\.25:8002/);
  client.disconnect();
});

test('disconnect cancels a pending pairing and clears the target host', async () => {
  const client = new SamsungRemoteClient({ WebSocketImpl: FakeSocket, timeoutMs: 200 });
  const pending = client.connect({ host: '192.168.1.25' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(client.host, '192.168.1.25');
  client.disconnect();
  await assert.rejects(pending, /přerušeno/i);
  assert.equal(client.host, null);
  assert.equal(client.isConnected(), false);
});
