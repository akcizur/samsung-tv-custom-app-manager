import { EventEmitter } from 'node:events';
import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
import { createRemoteCommand, validateHost } from './validation.js';

const require = createRequire(import.meta.url);
let DefaultWebSocket;
try { DefaultWebSocket = require('ws'); } catch { DefaultWebSocket = globalThis.WebSocket; }

const PAIR_TIMEOUT_MS = 60_000;

export class SamsungRemoteClient extends EventEmitter {
  constructor({ WebSocketImpl = DefaultWebSocket, timeoutMs = PAIR_TIMEOUT_MS } = {}) {
    super();
    this.WebSocketImpl = WebSocketImpl;
    this.timeoutMs = timeoutMs;
    this.socket = null;
    this.connected = false;
    this.host = null;
    this._connectTimer = null;
  }

  async connect({ host, token = '' }) {
    const ip = String(host ?? '').trim();
    if (!validateHost(ip)) throw new Error('Zadej platnou IP adresu nebo název zařízení.');
    this.disconnect();
    this.host = ip;

    const name = Buffer.from('Samsung TV Manager').toString('base64');
    const url = new URL(`wss://${ip}:8002/api/v2/channels/samsung.remote.control`);
    url.searchParams.set('name', name);
    if (token) url.searchParams.set('token', String(token));

    return new Promise((resolve, reject) => {
      let settled = false;
      const settle = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(this._connectTimer);
        this._connectTimer = null;
        if (error) reject(error);
        else resolve(value);
      };

      try {
        // Samsung TVs commonly use a self-signed local certificate on port 8002.
        this.socket = new this.WebSocketImpl(url.toString(), { rejectUnauthorized: false, handshakeTimeout: 15_000 });
      } catch (error) {
        settle(error);
        return;
      }

      this._connectTimer = setTimeout(() => {
        settle(new Error('TV nepotvrdila spojení. Zkontroluj, zda je zapnutá, a potvrď párování na obrazovce televizoru.'));
        this.disconnect();
      }, this.timeoutMs);

      this.socket.on('open', () => this.emit('status', { state: 'waiting-for-tv', host: ip }));
      this.socket.on('message', (raw) => {
        let payload;
        try { payload = JSON.parse(raw.toString()); } catch { return; }
        this.emit('message', payload);
        const eventName = payload?.event;
        if (eventName === 'ms.channel.connect') {
          this.connected = true;
          const receivedToken = payload?.data?.token ?? payload?.data?.clients?.find((client) => client?.attributes?.token)?.attributes?.token ?? '';
          this.emit('connected', { host: ip, token: receivedToken, payload });
          settle(null, { host: ip, token: receivedToken, payload });
        } else if (eventName === 'ms.channel.unauthorized') {
          const error = new Error('Televizor odmítl autorizaci. Odeber uložené párování a spáruj zařízení znovu.');
          this.emit('error-state', error);
          settle(error);
        }
      });
      this.socket.on('error', (error) => {
        this.emit('error-state', error);
        settle(new Error(`Spojení s TV selhalo: ${error.message}`));
      });
      this.socket.on('close', (code, reason) => {
        const wasConnected = this.connected;
        this.connected = false;
        this.emit('status', { state: 'disconnected', code, reason: reason?.toString?.() ?? '' });
        if (!settled) settle(new Error('TV ukončila spojení před potvrzením párování.'));
        if (wasConnected) this.emit('disconnected');
      });
    });
  }

  sendKey(key) {
    if (!this.socket || this.socket.readyState !== this.WebSocketImpl.OPEN || !this.connected) {
      throw new Error('Nejdřív připoj televizor.');
    }
    this.socket.send(JSON.stringify(createRemoteCommand(key)));
  }

  disconnect() {
    clearTimeout(this._connectTimer);
    this._connectTimer = null;
    const old = this.socket;
    this.socket = null;
    this.connected = false;
    if (old && old.readyState < this.WebSocketImpl.CLOSING) old.close(1000, 'User disconnected');
  }
}
