import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const [projectRootArg, smokeTestArg] = process.argv.slice(2);
if (!projectRootArg || !smokeTestArg) {
  console.error('Usage: node apply-v0.2.1.mjs <extracted-project-root> <smoke-test-file>');
  process.exit(2);
}

const root = path.resolve(projectRootArg);
const smokeTestSource = path.resolve(smokeTestArg);

async function replaceOnce(relativePath, before, after) {
  const fullPath = path.join(root, relativePath);
  const current = await readFile(fullPath, 'utf8');
  if (current.includes(after)) return;
  if (!current.includes(before)) {
    throw new Error(`Expected v0.2.0 source marker not found in ${relativePath}; refusing partial patch.`);
  }
  await writeFile(fullPath, current.replace(before, after), 'utf8');
}

const ipValidationBefore = `function validIpOrHost(value) {
  if (!value) return true;
  if (net.isIP(value)) return true;
  return /^(?=.{1,253}$)[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?$/.test(value);
}`;

const ipValidationAfter = `function validIpOrHost(value) {
  if (!value) return true;
  if (net.isIP(value)) return true;
  // Numeric dotted values are IPv4 literals, not DNS hostnames. Reject them
  // when net.isIP() cannot validate all four octets and their ranges.
  if (/^[0-9.]+$/.test(value) || value.includes(':') || value.length > 253) return false;
  const labels = value.replace(/\\.$/, '').split('.');
  if (!labels.length || labels.some(label => label.length > 63)) return false;
  return labels.every(label => /^[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?$/.test(label));
}`;

await replaceOnce(
  'server/server.js',
  "const DATA = path.join(ROOT, 'data');",
  "const DATA = path.resolve(process.env.MANAGER_DATA_DIR || path.join(ROOT, 'data'));"
);
await replaceOnce('server/server.js', ipValidationBefore, ipValidationAfter);

const packagePath = path.join(root, 'package.json');
const pkg = JSON.parse(await readFile(packagePath, 'utf8'));
pkg.version = '0.2.1';
pkg.scripts.check = 'node --check server/server.js && node --check public/app.js && node --check public/icons.js && node --check scripts/smoke-test.mjs';
pkg.scripts.test = 'node scripts/smoke-test.mjs';
await writeFile(packagePath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

await replaceOnce('public/index.html', 'BUILD 0.2.0 · TIZEN 5', 'BUILD 0.2.1 · TIZEN 5');
await replaceOnce('public/index.html', '<b>0.2.0</b>', '<b>0.2.1</b>');
await replaceOnce('.github/ISSUE_TEMPLATE/bug_report.yml', 'placeholder: "0.2.0"', 'placeholder: "0.2.1"');

const changelogPath = path.join(root, 'CHANGELOG.md');
const changelog = await readFile(changelogPath, 'utf8');
if (!changelog.includes('## 0.2.1')) {
  const releaseNotes = `## 0.2.1 — Validation and smoke tests

- Reject malformed numeric IPv4 addresses instead of silently treating them as hostnames.
- Validate hostname labels and IPv6 input more strictly.
- Allow the manager data directory to be overridden for isolated testing.
- Add an automated HTTP smoke-test suite for health, local APIs, validation, traversal and cross-origin protection.
- Run smoke tests in CI in addition to JavaScript syntax checks.

`;
  await writeFile(changelogPath, changelog.replace('# Changelog\n\n', '# Changelog\n\n' + releaseNotes), 'utf8');
}

const docsPath = path.join(root, 'docs/DEVELOPMENT.md');
const docs = await readFile(docsPath, 'utf8');
await writeFile(docsPath, docs
  .replace('npm run check\nnpm start', 'npm run check\nnpm test\nnpm start')
  .replace(
    'The CI workflow runs JavaScript syntax checks on every push and pull request.',
    "The CI workflow runs JavaScript syntax checks and an isolated API smoke-test suite on every push and pull request. The smoke tests use a temporary data directory and do not touch the user's normal manager data."
  ), 'utf8');

const readmePath = path.join(root, 'README.md');
const readme = await readFile(readmePath, 'utf8');
if (!readme.includes('## GitHub Pages — one-time activation')) {
  const section = `## GitHub Pages — one-time activation

The public website is built from site/ by the Pages workflow. The repository administrator must enable the Pages deployment source once:

1. Open Settings → Pages.
2. Under Build and deployment → Source, select GitHub Actions.
3. Run Deploy GitHub Pages on branch main.

This setup step is required by GitHub; the default Actions token cannot enable Pages on behalf of the repository administrator.

`;
  await writeFile(readmePath, readme.replace('## Quick start (Windows)\n\n', section + '## Quick start (Windows)\n\n'), 'utf8');
}
const updatedReadme = await readFile(readmePath, 'utf8');
await writeFile(readmePath, updatedReadme.replace('npm run check\n```', 'npm run check\nnpm test\n```'), 'utf8');

const sourceCiPath = path.join(root, '.github/workflows/ci.yml');
const sourceCi = await readFile(sourceCiPath, 'utf8');
if (!sourceCi.includes('run: npm test')) {
  await writeFile(sourceCiPath, sourceCi.replace(
    '      - name: Check JavaScript syntax\n        run: npm run check',
    '      - name: Check JavaScript syntax\n        run: npm run check\n      - name: Run local API smoke tests\n        run: npm test'
  ), 'utf8');
}

await mkdir(path.join(root, 'scripts'), { recursive: true });
await copyFile(smokeTestSource, path.join(root, 'scripts/smoke-test.mjs'));
console.log('Applied v0.2.1 source update and installed smoke-test suite.');
