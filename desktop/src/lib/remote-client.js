import { EventEmitter } from 'node:events';
import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
import { createRemoteCommand, validateTvHost } from './validation.js';

const require = createRequire(import.meta.url);
let DefaultWebSocket;
try { DefaultWebSocket = require('ws'); } catch { DefaultWebSocket = globalThis.WebSocket; }

const PAIR_TIMEOUT_MS = 60_000;
const HANDSHAKE_TIMEOUT_MS = 8_000;
const ENDPOINTS = Object.freeze([
  { protocol: 'wss:', port: 8002, secure: true },
  { protocol: 'ws:', port: 8001, secure: false }
]);

export class SamsungRemoteClient extends EventEmitter {
  constructor({
    WebSocketImpl = DefaultWebSocket,
    timeoutMs = PAIR_TIMEOUT_MS,
    handshakeTimeoutMs = HANDSHAKE_TIMEOUT_MS
  } = {}) {
    super();
    this.WebSocketImpl = WebSocketImpl;
    this.timeoutMs = timeoutMs;
    this.handshakeTimeoutMs = handshakeTimeoutMs;
    this.socket = null;
    this.connected = false;
    this.host = null;
    this._connectTimer = null;
    this._handshakeTimer = null;
    this._pendingReject = null;
  }

  async connect({ host, token = '' }) {
    const ip = String(host ?? '').trim();
    if (!validateTvHost(ip)) throw new Error('Zadej lokální IPv4 adresu televizoru (10.x, 172.16–31.x, 192.168.x nebo 169.254.x).');

    this.disconnect();
    this.host = ip;

    return new Promise((resolve, reject) => {
      let settled = false;
      let activeSocket = null;

      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(this._connectTimer);
        clearTimeout(this._handshakeTimer);
        this._connectTimer = null;
        this._handshakeTimer = null;
        this._pendingReject = null;

        if (error) {
          this.connected = false;
          if (this.socket === activeSocket) this.socket = null;
          if (this.host === ip) this.host = null;
          if (activeSocket && activeSocket.readyState < (this.WebSocketImpl.CLOSING ?? 2)) {
            try { activeSocket.close(1000, 'Connection failed'); } catch { /* socket already closed */ }
          }
          reject(error);
        } else {
          resolve(value);
        }
      };

      this._pendingReject = (error) => finish(error);

      const openEndpoint = (endpointIndex, previousError = null) => {
        if (settled) return;
        const endpoint = ENDPOINTS[endpointIndex];
        const url = new URL(endpoint.protocol + '//' + ip + ':' + endpoint.port + '/api/v2/channels/samsung.remote.control');
        url.searchParams.set('name', Buffer.from('Samsung TV Manager').toString('base64'));
        if (token) url.searchParams.set('token', String(token));

        let opened = false;
        let socket;

        try {
          socket = new this.WebSocketImpl(url.toString(), {
            rejectUnauthorized: false,
            handshakeTimeout: this.handshakeTimeoutMs
          });
        } catch (error) {
          if (endpointIndex + 1 < ENDPOINTS.length) {
            openEndpoint(endpointIndex + 1, error);
          } else {
            finish(new Error('Nepodařilo se otevřít Samsung Remote API. ' + (previousError?.message || error.message)));
          }
          return;
        }

        activeSocket = socket;
        this.socket = socket;

        const isCurrent = () => !settled && this.socket === socket;
        const fail = (error) => {
          if (!isCurrent()) return;

          if (!opened && endpointIndex + 1 < ENDPOINTS.length) {
            clearTimeout(this._handshakeTimer);
            this._handshakeTimer = null;
            this.socket = null;
            if (socket.readyState < (this.WebSocketImpl.CLOSING ?? 2)) {
              try { socket.close(); } catch { /* socket already closing */ }
            }
            openEndpoint(endpointIndex + 1, error);
            return;
          }

          this.emit('error-state', error);
          finish(error);
        };

        this._handshakeTimer = setTimeout(() => {
          fail(new Error('Samsung TV neotevřela Remote API na portu ' + endpoint.port + '.'));
        }, this.handshakeTimeoutMs + 1_000);

        socket.on('open', () => {
          if (!isCurrent()) return;
          opened = true;
          clearTimeout(this._handshakeTimer);
          this._handshakeTimer = null;
          this._connectTimer = setTimeout(() => {
            finish(new Error('TV nepotvrdila spojení. Zkontroluj, zda je zapnutá, a potvrď párování na obrazovce televizoru.'));
          }, this.timeoutMs);
          this.emit('status', { state: 'waiting-for-tv', host: ip, port: endpoint.port });
        });

        socket.on('message', (raw) => {
          if (!isCurrent()) return;
          let payload;
          try { payload = JSON.parse(raw?.toString?.() ?? String(raw)); } catch { return; }
          this.emit('message', payload);
          const eventName = payload?.event;

          if (eventName === 'ms.channel.connect') {
            this.connected = true;
            const receivedToken = payload?.data?.token
              ?? payload?.data?.clients?.find((client) => client?.attributes?.token)?.attributes?.token
              ?? '';
            const result = { host: ip, token: receivedToken, payload, port: endpoint.port };
            this.emit('connected', result);
            finish(null, result);
          } else if (eventName === 'ms.channel.unauthorized') {
            const error = new Error('Televizor odmítl autorizaci. Odeber uložené párování a spáruj zařízení znovu.');
            this.emit('error-state', error);
            finish(error);
          }
        });

        socket.on('error', (error) => {
          if (!isCurrent()) return;
          fail(new Error('Spojení s TV na portu ' + endpoint.port + ' selhalo: ' + error.message));
        });

        socket.on('close', (code, reason) => {
          if (this.socket !== socket) return;
          const wasConnected = this.connected;
          if (wasConnected) {
            this.connected = false;
            this.socket = null;
            this.host = null;
            this.emit('status', { state: 'disconnected', host: ip, port: endpoint.port, code, reason: reason?.toString?.() ?? '' });
            this.emit('disconnected', { host: ip, port: endpoint.port });
            return;
          }
          if (!settled) {
            fail(new Error('TV ukončila spojení před potvrzením párování na portu ' + endpoint.port + '.'));
          }
        });
      };

      openEndpoint(0);
    });
  }

  isConnected(host = this.host) {
    return Boolean(
      this.connected
      && this.host === host
      && this.socket
      && this.socket.readyState === (this.WebSocketImpl.OPEN ?? 1)
    );
  }

  sendKey(key) {
    if (!this.socket || this.socket.readyState !== (this.WebSocketImpl.OPEN ?? 1) || !this.connected) {
      throw new Error('Nejdřív připoj televizor.');
    }
    this.socket.send(JSON.stringify(createRemoteCommand(key)));
  }

  disconnect() {
    clearTimeout(this._connectTimer);
    clearTimeout(this._handshakeTimer);
    this._connectTimer = null;
    this._handshakeTimer = null;

    const old = this.socket;
    const oldHost = this.host;
    const wasConnected = this.connected;
    const rejectPending = this._pendingReject;

    this.socket = null;
    this.connected = false;
    this.host = null;
    this._pendingReject = null;

    if (rejectPending) rejectPending(new Error('Připojování k televizoru bylo přerušeno.'));
    if (old && old.readyState < (this.WebSocketImpl.CLOSING ?? 2)) {
      try { old.close(1000, 'User disconnected'); } catch { /* socket already closed */ }
    }
    if (wasConnected) this.emit('disconnected', { host: oldHost, intentional: true });
  }
}
