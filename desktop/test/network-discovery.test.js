import test from 'node:test';
import assert from 'node:assert/strict';
import { getLocalIPv4Addresses, getLocalIPv4ForTarget, getLocalNetworkCandidates } from '../src/lib/network-discovery.js';

const interfaces = {
  Ethernet: [
    { family: 'IPv4', address: '192.168.1.25', netmask: '255.255.255.0', internal: false },
    { family: 'IPv6', address: 'fe80::1', netmask: 'ffff:ffff:ffff:ffff::', internal: false }
  ],
  Loopback: [
    { family: 'IPv4', address: '127.0.0.1', netmask: '255.0.0.0', internal: true }
  ],
  VPN: [
    { family: 'IPv4', address: '10.20.30.40', netmask: '255.255.255.0', internal: false }
  ],
  LinkLocal: [
    { family: 'IPv4', address: '169.254.2.3', netmask: '255.255.0.0', internal: false }
  ]
};

test('returns only private, non-loopback local IPv4 interfaces', () => {
  assert.deepEqual(getLocalIPv4Addresses(interfaces).map((entry) => entry.address), [
    '192.168.1.25', '10.20.30.40'
  ]);
});

test('enumerates a /24 without including the computer itself or network/broadcast addresses', () => {
  const hosts = getLocalNetworkCandidates({ Ethernet: interfaces.Ethernet });
  assert.equal(hosts.length, 253);
  assert.equal(hosts[0], '192.168.1.1');
  assert.equal(hosts.at(-1), '192.168.1.254');
  assert.equal(hosts.includes('192.168.1.25'), false);
});

test('skips subnets larger than the configured scan limit', () => {
  const hosts = getLocalNetworkCandidates({ Wide: [
    { family: 'IPv4', address: '10.0.0.25', netmask: '255.255.0.0', internal: false }
  ] }, 512);
  assert.deepEqual(hosts, []);
});

test('prefers the PC address on the same subnet as the selected TV', async () => {
  const multiAdapter = {
    'Wi-Fi': [
      { family: 'IPv4', address: '192.168.1.40', netmask: '255.255.255.0', internal: false }
    ],
    'VirtualBox Host-Only': [
      { family: 'IPv4', address: '192.168.56.1', netmask: '255.255.255.0', internal: false }
    ]
  };
  assert.equal(getLocalIPv4ForTarget('192.168.1.25', multiAdapter).address, '192.168.1.40');
  assert.equal(getLocalIPv4ForTarget('192.168.56.9', multiAdapter).address, '192.168.56.1');
});

test('falls back to the first detected local address when the target is not IPv4 or does not share a subnet', async () => {
  const adapters = {
    WiFi: [{ family: 'IPv4', address: '192.168.1.40', netmask: '255.255.255.0', internal: false }],
    Ethernet: [{ family: 'IPv4', address: '10.0.0.40', netmask: '255.255.255.0', internal: false }]
  };
  assert.equal(getLocalIPv4ForTarget('samsung-tv.local', adapters).address, '192.168.1.40');
  assert.equal(getLocalIPv4ForTarget('172.16.0.8', adapters).address, '192.168.1.40');
});
