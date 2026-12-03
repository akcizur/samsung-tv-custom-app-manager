import { access, mkdir, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD_DIR = path.join(ROOT, '.build');
const APP_DIR = path.join(BUILD_DIR, 'samsung-tv-custom-app-manager');
const ARCHIVE = path.join(ROOT, 'releases', 'samsung-tv-custom-app-manager-v0.2.0.tar.gz');
const PATCH = path.join(ROOT, 'scripts', 'apply-v0.2.1.mjs');
const SMOKE_TEST = path.join(ROOT, 'releases', 'patches', 'smoke-test-v0.2.1.mjs');

function run(executable, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd,
      stdio: 'inherit',
      windowsHide: true
    });

    child.once('error', reject);
    child.once('exit', (code, signal) => {
      resolve(code ?? (signal ? 1 : 0));
    });
  });
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function runRequired(executable, args, cwd, label) {
  const code = await run(executable, args, cwd);
  if (code !== 0) {
    throw new Error(`${label} failed with exit code ${code}.`);
  }
}

async function prepareWebManager() {
  const requiredFiles = [
    'package.json',
    path.join('server', 'server.js'),
    path.join('public', 'app.js')
  ];
  const complete = (await Promise.all(
    requiredFiles.map(file => exists(path.join(APP_DIR, file)))
  )).every(Boolean);

  if (!complete) {
    if (!(await exists(ARCHIVE))) {
      throw new Error(`The source archive is missing: ${ARCHIVE}`);
    }

    console.log('Preparing the Web/SDB manager source in .build ...');
    await rm(APP_DIR, { recursive: true, force: true });
    await mkdir(BUILD_DIR, { recursive: true });

    try {
      await runRequired('tar', ['-xzf', ARCHIVE, '-C', BUILD_DIR], ROOT, 'Source extraction');
    } catch (error) {
      throw new Error(
        `Could not extract the Web/SDB manager. Make sure tar.exe is available in PATH. ${error.message}`
      );
    }
  }

  for (const file of requiredFiles) {
    if (!(await exists(path.join(APP_DIR, file)))) {
      throw new Error(`Extracted source is incomplete; missing ${file} in .build.`);
    }
  }

  await runRequired(
    process.execPath,
    [PATCH, APP_DIR, SMOKE_TEST],
    ROOT,
    'Applying the v0.2.1 source update'
  );
}

async function main() {
  const command = process.argv[2] || 'start';
  const allowedCommands = new Set(['start', 'check', 'test']);

  if (!allowedCommands.has(command)) {
    throw new Error('Usage: npm start | npm run check | npm test');
  }

  await prepareWebManager();

  if (command === 'check') {
    const files = [
      path.join('server', 'server.js'),
      path.join('public', 'app.js'),
      path.join('public', 'icons.js'),
      path.join('scripts', 'smoke-test.mjs')
    ];

    for (const file of files) {
      await runRequired(process.execPath, ['--check', file], APP_DIR, `Syntax check: ${file}`);
    }
    console.log('All Web/SDB manager JavaScript syntax checks passed.');
    return;
  }

  if (command === 'test') {
    await runRequired(
      process.execPath,
      [path.join('scripts', 'smoke-test.mjs')],
      APP_DIR,
      'Web/SDB manager smoke tests'
    );
    return;
  }

  console.log('Starting Samsung TV Web/SDB Manager at http://127.0.0.1:4177');
  const code = await run(process.execPath, [path.join('server', 'server.js')], APP_DIR);
  process.exitCode = code;
}

main().catch(error => {
  console.error(`\nSamsung TV Manager: ${error.message}`);
  process.exitCode = 1;
});
