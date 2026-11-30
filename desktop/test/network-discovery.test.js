import test from 'node:test';
import assert from 'node:assert/strict';
import { getLocalIPv4Addresses, getLocalNetworkCandidates } from '../src/lib/network-discovery.js';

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
