import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const desktopDir = path.join(root, 'desktop');
const archivePath = path.join(desktopDir, 'source-v0.4.1.tar.gz');
const partCount = 6;
const expectedBase64Length = 32936;
const expectedArchiveSize = 24701;
const expectedSha256 = '60265234ed6e46e68b795cc3e2199bc47e4317cd146fab8e38a3bf4375e94d60';

const encoded = Array.from({ length: partCount }, (_, index) => {
  const partPath = path.join(desktopDir, `source-v0.4.1.tar.gz.b64.part${index + 1}`);
  return readFileSync(partPath, 'utf8').trim();
}).join('');

if (encoded.length !== expectedBase64Length || encoded.length % 4 !== 0) {
  throw new Error(`Invalid Base64 length: expected ${expectedBase64Length}, got ${encoded.length}`);
}
if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
  throw new Error('Archive parts contain invalid Base64 characters.');
}

const archive = Buffer.from(encoded, 'base64');
if (archive.length !== expectedArchiveSize) {
  throw new Error(`Invalid archive size: expected ${expectedArchiveSize}, got ${archive.length}`);
}
const sha256 = createHash('sha256').update(archive).digest('hex');
if (sha256 !== expectedSha256) {
  throw new Error(`Source archive SHA-256 mismatch: ${sha256}`);
}

const tarPayload = gunzipSync(archive);
for (const requiredPath of [
  'package.json',
  'src/main.js',
  'src/preload.js',
  'src/lib/network-discovery.js',
  'src/ui/renderer.js',
  'test/preload.test.js',
  'test/network-discovery.test.js'
]) {
  if (!tarPayload.includes(Buffer.from(requiredPath))) {
    throw new Error(`Source archive is missing required content: ${requiredPath}`);
  }
}
writeFileSync(archivePath, archive);
process.stdout.write(`Verified v0.4.1 source: ${archive.length} bytes, SHA-256 ${sha256}\n`);
