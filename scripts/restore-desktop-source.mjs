import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const desktopDir = path.join(root, 'desktop');
const archivePath = path.join(desktopDir, 'source-v0.4.0.tar.gz');
const expectedPartCount = 5;
const expectedBase64Length = 26444;
const expectedArchiveSize = 19831;
const expectedSha256 = 'ae394aa6b3a9a7e1265f9629178e5c7f233d7e5819e2855ba7b1de802bdbd8fc';

const parts = Array.from({ length: expectedPartCount }, (_, index) => {
  const partPath = path.join(desktopDir, `source-v0.4.0.tar.gz.b64.part${index + 1}`);
  return readFileSync(partPath, 'utf8').trim();
});

const encoded = parts.join('');
if (encoded.length !== expectedBase64Length || encoded.length % 4 !== 0) {
  throw new Error(`Invalid archive Base64 length: expected ${expectedBase64Length}, got ${encoded.length}`);
}
if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
  throw new Error('Archive parts contain invalid Base64 characters.');
}

const archive = Buffer.from(encoded, 'base64');
if (archive.length !== expectedArchiveSize) {
  throw new Error(`Invalid archive byte length: expected ${expectedArchiveSize}, got ${archive.length}`);
}

const sha256 = createHash('sha256').update(archive).digest('hex');
if (sha256 !== expectedSha256) {
  throw new Error(`Desktop source archive SHA-256 mismatch: ${sha256}`);
}

const tarPayload = gunzipSync(archive);
for (const requiredPath of ['test/remote-client.test.js', 'test/validation.test.js', 'src/main.js', 'package.json']) {
  if (!tarPayload.includes(Buffer.from(requiredPath))) {
    throw new Error(`Desktop source archive is missing required content: ${requiredPath}`);
  }
}

writeFileSync(archivePath, archive);
process.stdout.write(`Verified desktop source archive: ${archive.length} bytes, SHA-256 ${sha256}\n`);
