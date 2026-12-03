import { spawn } from 'node:child_process';
import { access, cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = path.join(ROOT, '.vercel-build-source');
const APP_DIR = path.join(SOURCE_DIR, 'samsung-tv-custom-app-manager');
const SITE_DIR = path.join(APP_DIR, 'site');
const OUTPUT_DIR = path.join(ROOT, 'vercel-dist');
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
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(
        `${path.basename(executable)} exited with ${code ?? signal ?? 'an unknown error'}.`
      ));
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

async function countFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  let count = 0;

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    count += entry.isDirectory() ? await countFiles(entryPath) : 1;
  }

  return count;
}

async function main() {
  for (const requiredFile of [ARCHIVE, PATCH, SMOKE_TEST]) {
    if (!(await exists(requiredFile))) {
      throw new Error(`Required deployment input is missing: ${path.relative(ROOT, requiredFile)}`);
    }
  }

  await rm(SOURCE_DIR, { recursive: true, force: true });
  await rm(OUTPUT_DIR, { recursive: true, force: true });
  await mkdir(SOURCE_DIR, { recursive: true });

  try {
    console.log('Extracting the versioned public website source...');
    await run('tar', ['-xzf', ARCHIVE, '-C', SOURCE_DIR], ROOT);

    if (!(await exists(path.join(APP_DIR, 'package.json')))) {
      throw new Error('The extracted website source has an unexpected directory structure.');
    }

    console.log('Applying the same v0.2.1 update used by GitHub Pages...');
    await run(process.execPath, [PATCH, APP_DIR, SMOKE_TEST], ROOT);

    const indexFile = path.join(SITE_DIR, 'index.html');
    if (!(await exists(indexFile))) {
      throw new Error('The website build is incomplete: site/index.html was not found.');
    }

    console.log('Copying only the public static site into the Vercel output...');
    await mkdir(OUTPUT_DIR, { recursive: true });
    await cp(SITE_DIR, OUTPUT_DIR, { recursive: true });

    for (const forbiddenPath of ['server', 'data', 'node_modules', 'package.json']) {
      if (await exists(path.join(OUTPUT_DIR, forbiddenPath))) {
        throw new Error(`A private/runtime path was unexpectedly included in the public output: ${forbiddenPath}`);
      }
    }

    const fileCount = await countFiles(OUTPUT_DIR);
    if (fileCount < 1) {
      throw new Error('The Vercel output directory is empty.');
    }

    console.log(`Vercel static site ready: ${fileCount} files in ${path.relative(ROOT, OUTPUT_DIR)}.`);
    console.log('Only public website assets are deployed. TV access and SDB stay local.');
  } finally {
    await rm(SOURCE_DIR, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(`Vercel build failed: ${error.message}`);
  process.exitCode = 1;
});
