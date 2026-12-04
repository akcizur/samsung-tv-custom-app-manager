import dgram from 'node:dgram';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import { validateTvHost } from './validation.js';

const PRIVATE_RANGES = [
  { base: 0x0a000000, mask: 0xff000000 },
  { base: 0xac100000, mask: 0xfff00000 },
  { base: 0xc0a80000, mask: 0xffff0000 }
];

function ipv4ToInt(value) {
  const parts = String(value).split('.');
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return null;
  return parts.reduce((acc, part) => ((acc << 8) | Number(part)) >>> 0, 0);
}

function intToIpv4(value) {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join('.');
}

function isPrivateIPv4(value) {
  const ip = ipv4ToInt(value);
  return ip !== null && PRIVATE_RANGES.some(({ base, mask }) => ((ip & mask) >>> 0) === base);
}

export function getLocalIPv4Addresses(networkInterfaces = os.networkInterfaces()) {
  const addresses = [];
  for (const [interfaceName, entries] of Object.entries(networkInterfaces)) {
    for (const entry of entries ?? []) {
      if ((entry.family === 'IPv4' || entry.family === 4) && !entry.internal && isPrivateIPv4(entry.address)) {
        addresses.push({ interfaceName, address: entry.address, netmask: entry.netmask });
      }
    }
  }
  return addresses;
}

export function getLocalIPv4ForTarget(targetHost, networkInterfaces = os.networkInterfaces()) {
  const addresses = getLocalIPv4Addresses(networkInterfaces);
  const target = ipv4ToInt(targetHost);
  if (target !== null) {
    const matches = addresses.filter((entry) => {
      const address = ipv4ToInt(entry.address);
      const mask = ipv4ToInt(entry.netmask);
      return address !== null && mask !== null && ((address & mask) >>> 0) === ((target & mask) >>> 0);
    });
    if (matches.length) return matches[0];
  }
  return addresses[0] ?? null;
}

export function getLocalNetworkCandidates(networkInterfaces = os.networkInterfaces(), maxHosts = 512) {
  const candidates = new Set();
  for (const entry of getLocalIPv4Addresses(networkInterfaces)) {
    const address = ipv4ToInt(entry.address);
    const mask = ipv4ToInt(entry.netmask);
    if (address === null || mask === null) continue;
    const network = (address & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const hostCount = broadcast - network - 1;
    if (hostCount < 1 || hostCount > maxHosts) continue;
    for (let host = network + 1; host < broadcast; host += 1) {
      const ip = intToIpv4(host >>> 0);
      if (ip !== entry.address) candidates.add(ip);
    }
  }
  return [...candidates];
}

function ssdpSearch(timeoutMs = 2200) {
  return new Promise((resolve) => {
    const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    const addresses = new Set();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try { socket.close(); } catch { /* socket may already be closed */ }
      resolve([...addresses]);
    };
    const timer = setTimeout(finish, timeoutMs);
    socket.on('error', finish);
    socket.on('message', (message) => {
      const response = message.toString('utf8');
      const location = response.match(/^location:\s*https?:\/\/([^/:\s]+)(?::\d+)?/im)?.[1];
      if (location && isPrivateIPv4(location)) addresses.add(location);
    });
    socket.bind(0, () => {
      const request = [
        'M-SEARCH * HTTP/1.1',
        'HOST: 239.255.255.250:1900',
        'MAN: "ssdp:discover"',
        'MX: 2',
        'ST: ssdp:all',
        '', ''
      ].join('\r\n');
      socket.send(Buffer.from(request), 1900, '239.255.255.250', (error) => {
        if (error) finish();
      });
    });
    socket.once('close', () => clearTimeout(timer));
  });
}

function requestDevice(host, port, secure, timeoutMs) {
  return new Promise((resolve, reject) => {
    const transport = secure ? https : http;
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    const request = transport.get({
      hostname: host,
      port,
      path: '/api/v2/',
      timeout: timeoutMs,
      rejectUnauthorized: false,
      headers: { Accept: 'application/json' }
    }, (response) => {
      if (response.statusCode < 200 || response.statusCode >= 300) {
        response.resume();
        fail(new Error('TV diagnostics returned HTTP ' + response.statusCode + '.'));
        return;
      }
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        body += chunk;
        if (body.length > 256 * 1024) {
          request.destroy();
          fail(new Error('TV response is too large.'));
        }
      });
      response.on('end', () => {
        if (settled) return;
        try {
          const parsed = JSON.parse(body);
          const device = parsed?.device ?? parsed;
          if (!device || typeof device !== 'object' || Array.isArray(device)) {
            return fail(new Error('TV returned an invalid device response.'));
          }
          const model = String(device.modelName ?? device.model ?? '').trim();
          const name = String(device.name ?? '').trim();
          const type = String(device.type ?? '').toLowerCase();
          const identified = type.includes('samsung')
            || /^\[TV\]/i.test(name)
            || name.toLowerCase().includes('samsung')
            || /^UE\d{2}/i.test(model);
          if (!identified) return fail(new Error('The endpoint did not identify itself as a Samsung TV.'));
          settled = true;
          resolve({
            host,
            name: name || 'Samsung TV',
            model,
            id: String(device.id ?? ''),
            type: String(device.type ?? ''),
            port
          });
        } catch (error) {
          fail(new Error('TV returned invalid JSON: ' + error.message));
        }
      });
    });
    request.on('timeout', () => request.destroy(new Error('TV probe timed out.')));
    request.on('error', fail);
  });
}

export async function probeSamsungTv(host, timeoutMs = 1400) {
  if (!validateTvHost(host)) throw new Error('Zadej lokální IPv4 adresu televizoru.');
  const errors = [];
  for (const endpoint of [{ port: 8001, secure: false }, { port: 8002, secure: true }]) {
    try {
      return await requestDevice(host, endpoint.port, endpoint.secure, timeoutMs);
    } catch (error) {
      errors.push('port ' + endpoint.port + ': ' + error.message);
    }
  }
  throw new Error('Samsung TV na ' + host + ' neodpovídá. ' + errors.join(' | '));
}

async function probeCandidate(host, timeoutMs) {
  try { return await probeSamsungTv(host, timeoutMs); }
  catch { return null; }
}

export async function discoverSamsungTvs({
  timeoutMs = 1400,
  concurrency = 48,
  maxHosts = 512,
  ssdpTimeoutMs = 2200
} = {}) {
  const [ssdpAddresses, networkHosts] = await Promise.all([
    ssdpSearch(ssdpTimeoutMs),
    Promise.resolve(getLocalNetworkCandidates(os.networkInterfaces(), maxHosts))
  ]);
  const candidates = [...new Set([...ssdpAddresses, ...networkHosts])].filter((host) => isPrivateIPv4(host));
  const found = new Map();
  let cursor = 0;

  const workers = Array.from({ length: Math.min(concurrency, candidates.length) }, async () => {
    while (cursor < candidates.length) {
      const host = candidates[cursor++];
      const device = await probeCandidate(host, timeoutMs);
      if (device) found.set(device.host, device);
    }
  });
  await Promise.all(workers);
  return [...found.values()].sort((a, b) => a.host.localeCompare(b.host, undefined, { numeric: true }));
}
